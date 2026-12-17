"use strict";

const fs = require("fs");
const path = require("path");
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Calendar = require("../mythos-calendar");
const Domains = require("../mythos-domains");
const Core = require("../mythos-core");

function localDate(year, monthIndex, day) {
  const date = new Date(0);
  date.setFullYear(year, monthIndex, day);
  date.setHours(12, 0, 0, 0);
  return date;
}

const TODAY = localDate(2026, 11, 17);

function fresh(opts) {
  return Core.fresh(Object.assign({ now: TODAY, seed: 1 }, opts));
}

describe("the calendar is the metronome", () => {
  it("reads 17 Dec 2026 as Year 2026, December 2, Elemental", () => {
    const r = Calendar.reckon(TODAY);
    assert.equal(r.year, 2026);
    assert.equal(r.day, 2);
    assert.equal(r.monthId, "vera");
    assert.equal(r.monthName, "December");
    assert.equal(r.domainName, "Elemental");
    assert.equal(r.phrase, "Year 2026, December 2, Elemental");
    assert.equal(r.era, 47600);
    assert.equal(r.domainId, "vera");
    assert.equal(Calendar.MONTHS[0].name, "Umactilis");
    assert.equal(Calendar.MONTHS[12].name, "June");
    assert.equal(Calendar.MONTHS[12].domainName, "Alien");
    assert.equal(Calendar.MONTHS.map((m) => m.name).indexOf("Zero"), -1);
  });

  it("opens on Umactilis 1 of Year 0", () => {
    const opening = localDate(0, 6, 1);
    const r = Calendar.reckon(opening);
    assert.equal(r.year, 0);
    assert.equal(r.monthId, "umactilis");
    assert.equal(r.day, 1);
    assert.equal(r.silent, false);
  });

  it("gives the day after the thirteenth month to quiet Year Day", () => {
    const open = localDate(2026, 6, 1);
    open.setDate(open.getDate() + 12 * 28);
    const june = Calendar.reckon(open);
    assert.equal(june.monthName, "June");
    assert.equal(june.monthIndex, 12);
    assert.equal(june.domainName, "Alien");
    assert.equal(june.silent, false);
    open.setDate(open.getDate() + 28);
    const r = Calendar.reckon(open);
    assert.equal(r.monthId, "yearday");
    assert.equal(r.monthName, null);
    assert.equal(r.silent, true);
    assert.equal(r.domainName, null);
    assert.equal(r.domainId, null);
    assert.equal(r.year, 2026);
    assert.equal(r.phrase, "Year Day, Year 2026");
    assert.match(Domains.secretFor("umactilis", r).line, /^Year Day/);
    const leap = Calendar.reckon(localDate(2028, 1, 29));
    assert.equal(leap.phrase, "Leap Day, Year 2027");
    assert.match(Domains.secretFor("vyrn", leap).line, /^Leap Day/);
    assert.match(Domains.secretFor("dreama", leap).line, /^Leap Day/);
  });
});

describe("thirteen domains, none of them a template", () => {
  it("has thirteen distinct bones", () => {
    assert.equal(Domains.ORDER.length, 13);
    const ids = new Set(Domains.DOMAINS.map((d) => d.id));
    const puzzles = new Set(Domains.DOMAINS.map((d) => d.puzzleId));
    const rules = new Set(Domains.DOMAINS.map((d) => d.ruleId));
    const sounds = new Set(Domains.DOMAINS.map((d) => d.soundSlot));
    const bgs = new Set(Domains.DOMAINS.map((d) => d.palette.bg));
    assert.equal(ids.size, 13);
    assert.equal(puzzles.size, 13);
    assert.equal(rules.size, 13);
    assert.equal(sounds.size, 13);
    assert.equal(bgs.size, 13);
    assert.equal(Domains.byId("umactilis").guide, null);
    assert.equal(Domains.byId("umactilis").soundSlot, "silence");
    assert.equal(Domains.byId("vyrn").soundSlot, "heartbeat");
    assert.equal(Domains.byId("voynich").canon, "Celestial");
    assert.equal(Domains.CELESTIAL_EMBLEM.rays, 8);
    assert.equal(Domains.CELESTIAL_EMBLEM.id, "star_of_chaos");
    assert.equal(Object.values(Domains.CANON).length, 13);
    const guides = Domains.DOMAINS.map((d) => (d.guide ? d.guide.name : "none"));
    assert.equal(new Set(guides).size, 13);
    for (const d of Domains.DOMAINS) {
      assert.ok(d.bones.length > 40, d.id);
      assert.ok(d.reveal.length > 20, d.id);
      assert.ok(d.ani.arrive && d.ani.ascend, d.id);
    }
  });

  it("changes Vera's seventh question on the December door", () => {
    const today = Domains.questionSet(Calendar.reckon(TODAY));
    const other = Domains.questionSet(Calendar.reckon(localDate(2026, 6, 1)));
    assert.equal(today.length, 7);
    assert.notEqual(today[6].prompt, other[6].prompt);
    assert.match(today[6].choices[0], /Year 2026, December 2, Elemental/);
    assert.equal(Domains.secretFor("vera", Calendar.reckon(TODAY)).id, "december-door");
    assert.equal(Domains.secretFor("solmaris", Calendar.reckon(TODAY)), null);
  });

  it("keeps banned marks out of the mythos sources", () => {
    const files = [
      "mythos-calendar.js",
      "mythos-domains.js",
      "mythos-core.js",
      "mythos-play.js",
      "mythos-scene.js",
      "mythos-audio.js",
      "mythos.css",
    ];
    const banned = [/2040/, /\bbible\b/i, /icewind/i, /ten\s*hearths/i, /hexagram/i];
    for (const file of files) {
      const text = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
      for (const re of banned) assert.doesNotMatch(text, re, file + " " + re);
    }
  });
});

describe("the browser can finish what the core already can", () => {
  it("the peeled membrane speaks the Umactilis truth", () => {
    const s = fresh();
    Core.step(s, { type: "shift", form: "quiet" });
    const spoken = Domains.membraneAction(s);
    assert.equal(spoken.type, "discover");
    assert.equal(spoken.truth, "i am a light that was inside a skin");
    Core.step(s, spoken);
    assert.equal(s.phase, "discovered");
  });

  it("the day gear reaches every day of a 28-day month", () => {
    let value = 0;
    const seen = new Set();
    for (let i = 0; i < 40; i += 1) {
      value = Domains.turnGear(1, value);
      seen.add(value);
    }
    assert.equal(seen.has(14), true);
    assert.equal(seen.has(28), true);
    assert.equal(Domains.turnGear(0, 13), 0);
    const late = Calendar.reckon(localDate(2026, 6, 28));
    const seq = Domains.solution("ixcore", { calendar: late }).seq;
    assert.equal(seq[1], 28);
    assert.equal(seen.has(seq[0]), true);
    assert.equal(seen.has(seq[1]), true);
    assert.equal(seen.has(seq[2]), true);
  });

  it("a buffered mythos action dies when the stage closes", () => {
    assert.equal(Core.bufferStillLive(true, 1, 1), true);
    assert.equal(Core.bufferStillLive(false, 1, 2), false);
    assert.equal(Core.bufferStillLive(true, 1, 2), false);
  });

  it("mythos audio keeps the slot across a mute and plays it again after", () => {
    let muted = true;
    let started = 0;
    const previous = global.AudioContext;
    global.PlanesboundAudio = { isMuted: () => muted };
    global.AudioContext = function AudioContext() {
      this.currentTime = 0;
      this.state = "running";
      this.createGain = () => ({
        gain: {
          value: 1,
          setTargetAtTime() {},
          cancelScheduledValues() {},
          setValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
      });
      this.createOscillator = () => ({
        type: "sine",
        frequency: { setValueAtTime() {}, value: 0 },
        connect() {},
        start() { started += 1; },
        stop() {},
      });
      this.createBuffer = () => ({ getChannelData: () => new Float32Array(8) });
      this.createBufferSource = () => ({ connect() {}, start() { started += 1; } });
      this.createBiquadFilter = () => ({ connect() {}, frequency: { value: 0 } });
      this.sampleRate = 8000;
    };
    const audio = require("../mythos-audio").createAudio();
    assert.equal(audio.startSlot("heartbeat"), "heartbeat");
    assert.equal(started, 0);
    muted = false;
    audio.followMute();
    assert.ok(started > 0);
    audio.stop();
    if (previous) global.AudioContext = previous;
    else delete global.AudioContext;
    delete global.PlanesboundAudio;
  });
});

describe("shift, discover, ascend", () => {
  it("is ready at once and keeps momentum through a peel", () => {
    const s = fresh();
    assert.equal(s.wonderReady, true);
    assert.equal(s.firstWonderMs, 0);
    assert.equal(Core.FIRST_WONDER_MS, 0);
    s.momentum = 3;
    Core.step(s, { type: "shift", form: "quiet" });
    assert.ok(s.momentum > 3);
    assert.equal(s.phase, "shifted");
    assert.equal(s.form, "quiet");
    assert.equal(s.flags.tutorial, true);
    const lines = s.log.length;
    Core.step(s, { type: "discover", truth: "i am a light that was inside a skin" });
    assert.equal(s.phase, "discovered");
    assert.ok(s.log.length >= lines);
    assert.equal(s.log.filter((l) => l.includes("already loose")).length, 1);
  });

  it("a guided run keeps all thirteen promises and the mote gradient", () => {
    const s = fresh({ seed: 7 });
    Core.playGuided(s);
    assert.equal(s.done, true);
    assert.equal(s.won, true);
    assert.equal(s.ascended.length, 13);
    assert.equal(s.resources.motes, 78);
    assert.equal(s.resources.light, 3);
    const motes = s.resources.motes;
    Core.step(s, { type: "shift" });
    Core.step(s, { type: "discover", motes: 999, light: -40 });
    assert.equal(s.resources.motes, motes);
    assert.equal(s.resources.light, 3);
  });

  it("a lie cannot put the light out, and a late beat counts once", () => {
    let s = fresh({ domainId: "vera" });
    Core.step(s, { type: "shift", form: "mirror" });
    s.resources.light = 1;
    Core.step(s, { type: "discover", answers: [1, 1, 1, 1, 1, 1, 1] });
    assert.equal(s.resources.light, 1);
    assert.equal(s.phase, "arrive");
    s = fresh({ domainId: "vyrn" });
    Core.step(s, { type: "shift", form: "scale" });
    Core.step(s, { type: "beat", late: true });
    assert.equal(s.progress, 1);
    assert.equal(s.flags.coyoteUsed, true);
    Core.step(s, { type: "beat", late: true });
    assert.equal(s.progress, 1);
    assert.ok(s.attempts >= 1);
  });

  it("the unlit sun teaches the hands, and the sea remembers", () => {
    const s = fresh({ domainId: "astralis" });
    Core.step(s, { type: "discover", tether: ["umactilis", "solmaris", "thraen", "voynich", "astralis"] });
    assert.equal(s.phase, "arrive");
    assert.match(s.log.join("\n"), /drift/i);
    s.ascended.push("solmaris");
    Core.step(s, { type: "discover", tether: ["umactilis", "solmaris", "thraen", "voynich", "astralis"] });
    assert.equal(s.phase, "discovered");
  });

  it("pity names the next hinge after two misses", () => {
    const s = fresh({ domainId: "solmaris" });
    Core.step(s, { type: "shift", form: "touch" });
    Core.step(s, { type: "discover", order: ["drumrest"] });
    Core.step(s, { type: "discover", order: ["drumrest"] });
    assert.ok(s.pity >= 2);
    assert.equal(s.hint, "coldharrow");
    assert.equal(s.director, "near");
  });

  it("refuses a road that is not one of the thirteen and a null hand", () => {
    const s = fresh();
    Core.step(s, null);
    Core.step(s, "nope");
    Core.step(s, []);
    Core.step(s, { type: "travel", domainId: "nowhere" });
    assert.equal(s.domainId, "umactilis");
    assert.equal(s.done, false);
    assert.ok(s.resources.motes >= 0);
    assert.ok(s.resources.light >= 1);
  });
});
