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
  it("places 17 Dec 2026 on Year 1994, December 2", () => {
    const cal = music.reckon({ year: 2026, month: 12, day: 17 });
    assert.equal(cal.year, 1994);
    assert.equal(cal.month, 7);
    assert.equal(cal.monthName, "December");
    assert.equal(cal.day, 2);
    assert.equal(cal.dayOfYear, 170);
    assert.equal(cal.bpm, 40);
    assert.equal(Math.round(cal.pulseHz * 1000) / 1000, Math.round((40 / 60) * 1000) / 1000);
  });

  it("opens year 1 on 1 July AD 33", () => {
    const cal = music.reckon({ year: 33, month: 7, day: 1 });
    assert.equal(cal.year, 1);
    assert.equal(cal.monthName, "Umactilis");
    assert.equal(cal.day, 1);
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
