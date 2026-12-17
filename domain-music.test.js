/** Domain soundtrack: calendar, ducking math, files. Playback is tools/verify-domain-music.js. */
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const music = require("./domain-music.js");

const ROOT = __dirname;
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "audio/domain-manifest.json"), "utf8"));

describe("domain calendar", () => {
  it("places 17 Dec 2026 on Year 2026, December 2, Elemental", () => {
    const cal = music.reckon({ year: 2026, month: 12, day: 17 });
    assert.equal(cal.year, 2026);
    assert.equal(cal.month, 7);
    assert.equal(cal.monthName, "December");
    assert.equal(cal.day, 2);
    assert.equal(cal.domain, "Elemental");
    assert.equal(cal.dayOfYear, 170);
    assert.equal(cal.bpm, 40);
    assert.equal(Math.round(cal.pulseHz * 1000) / 1000, Math.round((40 / 60) * 1000) / 1000);
  });

  it("opens Year 0 on Umactilis 1", () => {
    const cal = music.reckon({ year: 0, month: 7, day: 1 });
    assert.equal(cal.year, 0);
    assert.equal(cal.domain, "Custom");
    assert.equal(cal.monthName, "Umactilis");
    assert.equal(cal.day, 1);
  });

  it("parks June 30 and February 29 outside the months", () => {
    const reset = music.reckon({ year: 2027, month: 6, day: 30 });
    assert.equal(reset.kind, "reset");
    assert.equal(reset.month, null);
    assert.equal(reset.monthName, null);
    const last = music.reckon({ year: 2027, month: 6, day: 29 });
    assert.equal(last.kind, "month");
    assert.equal(last.month, 13);
    assert.equal(last.day, 28);
    const leap = music.reckon({ year: 2028, month: 2, day: 29 });
    assert.equal(leap.kind, "leap");
    assert.equal(leap.month, null);
    const before = music.reckon({ year: 2028, month: 2, day: 28 });
    const after = music.reckon({ year: 2028, month: 3, day: 1 });
    assert.equal(after.kind, "month");
    assert.equal(after.dayOfYear, before.dayOfYear + 1);
    assert.equal(after.month >= 1 && after.month <= 13, true);
  });
});

function FakeAudioContext() {
  function Param(value) {
    this.value = value;
    this.setValueAtTime = (next) => { this.value = next; };
    this.linearRampToValueAtTime = (next) => { this.value = next; };
    this.cancelScheduledValues = () => {};
    this.setTargetAtTime = (next) => { this.value = next; };
  }
  function Node() {
    this.gain = new Param(1);
    this.frequency = new Param(0);
    this.playbackRate = new Param(1);
    this.buffer = null;
    this.loop = false;
    this.connect = () => {};
    this.disconnect = () => {};
    this.start = () => {};
    this.stop = () => {};
  }
  this.currentTime = 0;
  this.state = "running";
  this.destination = {};
  this.createGain = () => new Node();
  this.createOscillator = () => new Node();
  this.createBufferSource = () => new Node();
  this.decodeAudioData = async () => ({ duration: 1 });
  this.resume = async () => {};
  this.close = async () => {};
}

describe("domain request order", () => {
  it("keeps the newer domain when an older load finishes later", async () => {
    let releaseFirst;
    const gate = new Promise((resolve) => { releaseFirst = resolve; });
    let fetches = 0;
    const engine = music.create({
      manifest,
      AudioContext: FakeAudioContext,
      fetch(url) {
        fetches += 1;
        const wait = String(url).includes("archfey") ? gate : Promise.resolve();
        return wait.then(() => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) }));
      },
    });
    const older = engine.setDomain("archfey");
    await Promise.resolve();
    const newer = engine.setDomain("dragon");
    releaseFirst();
    try {
      await older;
      await newer;
      assert.equal(engine.snapshot().domain, "dragon");
      assert.equal(fetches >= 2, true);
    } finally {
      engine.stop();
    }
  });

  it("retries a failed manifest load", async () => {
    let fail = true;
    const engine = music.create({
      AudioContext: FakeAudioContext,
      fetch(url) {
        if (String(url).endsWith("domain-manifest.json")) {
          if (fail) return Promise.resolve({ ok: false, status: 503 });
          return Promise.resolve({ ok: true, json: async () => manifest });
        }
        return Promise.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) });
      },
    });
    await assert.rejects(() => engine.setDomain("dragon"));
    fail = false;
    const snap = await engine.setDomain("dragon");
    assert.equal(snap.domain, "dragon");
    engine.stop();
  });

  it("does not rebuild the audio context when a fetch finishes after stop", async () => {
    let release;
    const gate = new Promise((resolve) => { release = resolve; });
    let contexts = 0;
    function CountingContext() {
      contexts += 1;
      FakeAudioContext.call(this);
    }
    const engine = music.create({
      manifest,
      AudioContext: CountingContext,
      fetch() {
        return gate.then(() => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) }));
      },
    });
    const pending = engine.setDomain("dragon");
    await Promise.resolve();
    engine.stop();
    const afterStop = contexts;
    release();
    await pending;
    assert.equal(engine.snapshot().domain, null);
    assert.equal(contexts, afterStop);
  });

  it("resumes a suspended context when the same domain is requested again", async () => {
    let state = "suspended";
    let resumes = 0;
    function Ctx() {
      FakeAudioContext.call(this);
      Object.defineProperty(this, "state", {
        get: () => state,
        set: (next) => { state = next; },
      });
      this.resume = async () => {
        resumes += 1;
        state = "running";
      };
    }
    const engine = music.create({
      manifest,
      AudioContext: Ctx,
      fetch: () => Promise.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) }),
    });
    try {
      await engine.setDomain("dragon");
      state = "suspended";
      await engine.setDomain("dragon");
      assert.equal(resumes, 2);
      assert.equal(engine.snapshot().domain, "dragon");
    } finally {
      engine.stop();
    }
  });

  it("lets a lower stinger play after a higher one fails to load", async () => {
    const engine = music.create({
      manifest,
      AudioContext: FakeAudioContext,
      fetch(url) {
        if (String(url).includes("ascend")) return Promise.resolve({ ok: false, status: 404 });
        return Promise.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) });
      },
    });
    try {
      await assert.rejects(() => engine.playStinger("ascend"));
      const snap = await engine.playStinger("shift");
      assert.equal(snap.stinger, true);
    } finally {
      engine.stop();
    }
  });
});

describe("ducking and priority", () => {
  it("stingers outrank dialogue, and mute wins", () => {
    assert.equal(music.duckGain({}), 1);
    assert.equal(music.duckGain({ dialogue: true }), 0.28);
    assert.equal(music.duckGain({ stinger: true }), 0.12);
    assert.equal(music.duckGain({ dialogue: true, stinger: true }), 0.12);
    assert.equal(music.duckGain({ muted: true, stinger: true }), 0);
    assert.equal(music.duckGain({ musicMuted: true }), 0);
  });
});

describe("place map", () => {
  it("sends the hub to Construct and a wyrm realm to Dragon", () => {
    assert.equal(music.domainForPlace("hub"), "construct");
    assert.equal(music.domainForPlace("memory-isle"), "undead");
    assert.equal(music.domainForPlace("duskmarrow"), "dragon");
    assert.equal(music.domainForPlace("cross"), "cross");
    assert.equal(Object.keys(music.LOCATION_DOMAIN).length >= 8, true);
  });
});

describe("soundtrack files", () => {
  it("has thirteen domains, the cross, and three stingers", () => {
    assert.equal(manifest.domains.length, 13);
    assert.equal(manifest.cross.id, "cross");
    assert.deepEqual(manifest.stingers.map((row) => row.id), ["shift", "discover", "ascend"]);
    assert.equal(manifest.aceRan, false);
    const ids = new Set(manifest.domains.map((row) => row.id));
    assert.equal(ids.size, 13);
    for (const row of manifest.domains) {
      assert.equal(typeof row.seed, "number");
      assert.equal(row.prompt.length > 40, true);
    }
  });

  it("keeps every loop small, valid, and checksummed", () => {
    const sums = fs.readFileSync(path.join(ROOT, "audio/loops/SHA256SUMS"), "utf8").trim().split("\n");
    let total = 0;
    assert.equal(sums.length, 17);
    for (const line of sums) {
      const [digest, rel] = line.split(/\s+/);
      const file = path.join(ROOT, rel);
      const bytes = fs.readFileSync(file);
      total += bytes.length;
      assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"), digest, rel);
      assert.equal(bytes.length < 40000, true, rel);
      const probe = execFileSync("ffprobe", [
        "-v", "error",
        "-show_entries", "format=duration,format_name",
        "-of", "json",
        file,
      ], { encoding: "utf8" });
      const info = JSON.parse(probe).format;
      assert.match(info.format_name, /ogg|vorbis/);
      const duration = Number(info.duration);
      if (rel.includes("/stingers/")) assert.equal(duration < 2.5, true, rel);
      else assert.equal(duration > 7 && duration < 9.5, true, rel);
    }
    assert.equal(total < 250000, true, `total ${total}`);
  });
});
