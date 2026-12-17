"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Cal = require("../planesbound-calendar");
const Core = require("../wafer-ascent-core");
const { runWaferSession } = require("../tools/wafer-stress");

const TODAY = { year: 2026, month: 12, day: 17 };

function logText(state) {
  return state.log.join("\n");
}

describe("calendar metronome", () => {
  it("opens on Umactilis 1 of Year 0", () => {
    const d = Cal.toGameDate({ year: 0, month: 7, day: 1 });
    assert.equal(d.year, 0);
    assert.equal(d.monthName, "Umactilis");
    assert.equal(d.day, 1);
    assert.equal(d.domain, "Custom");
    assert.equal(d.kind, "month");
  });

  it("reads 17 Dec 2026 as Year 2026, December 2, Elemental", () => {
    const d = Cal.toGameDate(TODAY);
    assert.equal(d.year, 2026);
    assert.equal(d.monthName, "December");
    assert.equal(d.day, 2);
    assert.equal(d.domain, "Elemental");
    const back = Cal.toGregorian(2026, 7, 2);
    assert.deepEqual(back, { year: 2026, month: 12, day: 17 });
  });

  it("puts Year Day and Leap Day outside the months, with no domain", () => {
    const reset = Cal.toGameDate({ year: 2027, month: 6, day: 30 });
    assert.equal(reset.kind, "reset");
    assert.equal(reset.year, 2026);
    assert.equal(reset.domain, null);
    const leap = Cal.toGameDate({ year: 2028, month: 2, day: 29 });
    assert.equal(leap.kind, "leap");
    assert.equal(leap.year, 2027);
    assert.equal(leap.domain, null);
    const seam = Core.fresh({ date: { year: 2027, month: 6, day: 30 } });
    assert.equal(seam.liveId, null);
    assert.equal(seam.quietDay, true);
  });
});

describe("thirteen domains", () => {
  it("keeps thirteen unique laws, sounds, and months", () => {
    assert.equal(Core.DOMAINS.length, 13);
    const ids = new Set(Core.DOMAINS.map((d) => d.id));
    const sounds = new Set(Core.DOMAINS.map((d) => d.sound.id));
    const found = new Set(Core.DOMAINS.map((d) => d.found));
    const resonant = new Set(Core.DOMAINS.map((d) => d.resonant));
    const months = Core.DOMAINS.map((d) => d.month);
    assert.equal(ids.size, 13);
    assert.equal(sounds.size, 13);
    assert.equal(found.size, 13);
    assert.equal(resonant.size, 13);
    assert.deepEqual(months, Cal.MONTHS);
  });

  it("gives December an elemental voice and February the dragon heartbeat", () => {
    const custom = Core.DOMAINS[0];
    const december = Core.DOMAINS.find((d) => d.month === "December");
    const dragon = Core.DOMAINS.find((d) => d.month === "February");
    assert.equal(custom.name, "Custom");
    assert.notEqual(custom.sound.kind, "silence");
    assert.equal(december.name, "Elemental");
    assert.notEqual(december.sound.kind, "heartbeat");
    assert.equal(dragon.name, "Dragon");
    assert.equal(dragon.sound.kind, "heartbeat");
    assert.equal(dragon.sound.felt, true);
    assert.ok(Core.bedUnder(dragon.sound) < Core.bedUnder(Core.DOMAINS[1].sound));
    assert.equal(Core.hearsSlot(true, dragon.sound), false);
    assert.equal(Core.hearsSlot(false, dragon.sound), true);
  });

  it("audits player facing copy", () => {
    const problems = Core.auditCopy(Core.playerStrings());
    assert.deepEqual(problems, []);
    const blob = Core.playerStrings().join("\n");
    assert.match(blob, /Ten Towns/);
    assert.match(blob, /47600/);
    assert.match(blob, /eight arrow Star of Chaos/);
  });
});

describe("domain laws", () => {
  const date = TODAY;

  it("silence opens only after stillness", () => {
    const s = Core.fresh({ seed: 1, date });
    Core.step(s, { type: "shift", form: "breath" });
    Core.step(s, { type: "discover" });
    assert.equal(s.ready, false);
    Core.step(s, { type: "rest" });
    Core.step(s, { type: "discover" });
    assert.equal(s.ready, true);
    assert.match(logText(s), /Peel, look, climb/);
  });

  it("flame sheds heat before the climb", () => {
    const s = Core.fresh({ seed: 2, date });
    Core.enter(s, "flame");
    Core.step(s, { type: "discover" });
    assert.equal(s.ready, false);
    Core.step(s, { type: "shift", form: "ember" });
    assert.equal(s.heat, 1);
    Core.step(s, { type: "discover" });
    assert.equal(s.heat, 0);
    assert.equal(s.ready, true);
  });

  it("the deep spends momentum on the way out", () => {
    const s = Core.fresh({ seed: 3, date });
    Core.enter(s, "deep");
    Core.step(s, { type: "shift", form: "lung" });
    assert.equal(s.momentum, 1);
    Core.step(s, { type: "discover" });
    Core.step(s, { type: "ascend" });
    assert.equal(s.momentum, 0);
    assert.equal(s.index, 3);
  });

  it("blue keeps the thread in the hand until the next gesture", () => {
    const s = Core.fresh({ seed: 4, date });
    Core.enter(s, "blue");
    Core.step(s, { type: "shift", form: "thread" });
    assert.notEqual(s.form, "thread");
    assert.equal(s.buffer, "thread");
    Core.step(s, { type: "discover" });
    assert.equal(s.form, "thread");
    assert.equal(s.ready, true);
  });

  it("the beast refuses the face it already wears", () => {
    const s = Core.fresh({ seed: 5, date });
    Core.enter(s, "beast");
    assert.equal(s.beastEcho, "antler");
    Core.step(s, { type: "shift", form: "antler" });
    assert.equal(s.form, "unskinned");
    assert.match(logText(s), /beast already wears/);
    Core.step(s, { type: "shift", form: "clay" });
    assert.equal(s.form, "clay");
    Core.step(s, { type: "discover" });
    assert.equal(s.ready, true);
  });

  it("the void spends a glint and does not mint one", () => {
    const s = Core.fresh({ seed: 6, date });
    Core.enter(s, "void");
    s.glint = 4;
    Core.step(s, { type: "shift", form: "rim" });
    Core.step(s, { type: "discover" });
    assert.equal(s.offered, true);
    assert.equal(s.glint, 3);
    assert.equal(s.ready, true);
    const pitied = Core.fresh({ seed: 6, date });
    Core.enter(pitied, "void");
    pitied.glint = 0;
    Core.step(pitied, { type: "discover" });
    Core.step(pitied, { type: "discover" });
    Core.step(pitied, { type: "discover" });
    assert.equal(pitied.glint, 0);
    assert.match(logText(pitied), /Pity/);
  });

  it("the dragon ignores a gesture between beats", () => {
    const s = Core.fresh({ seed: 7, date });
    Core.enter(s, "dragon");
    s.beat = 1;
    Core.step(s, { type: "discover" });
    assert.equal(s.ready, false);
    assert.match(logText(s), /Between beats/);
    s.beat = 0;
    Core.step(s, { type: "shift", form: "scale" });
    assert.equal(s.form, "scale");
    Core.step(s, { type: "rest" });
    Core.step(s, { type: "discover" });
    assert.equal(s.ready, true);
    assert.equal(s.director.wonder, 3);
  });

  it("freeze refuses a peel with no momentum and then preserves speed", () => {
    const s = Core.fresh({ seed: 8, date });
    Core.enter(s, "freeze");
    s.momentum = 0;
    Core.step(s, { type: "shift", form: "plate" });
    Core.step(s, { type: "discover" });
    assert.equal(s.ready, false);
    Core.step(s, { type: "shift", form: "filament" });
    assert.ok(s.momentum >= 1);
    Core.step(s, { type: "discover" });
    Core.step(s, { type: "ascend" });
    assert.ok(s.momentum >= 1);
    assert.equal(s.index, 8);
    const glassed = Core.fresh({ seed: 8, date });
    Core.enter(glassed, "freeze");
    Core.step(glassed, { type: "shift", form: "filament" });
    Core.step(glassed, { type: "discover" });
    assert.equal(glassed.ready, true);
    Core.step(glassed, { type: "rest" });
    assert.equal(glassed.momentum, 0);
    assert.equal(glassed.ready, false);
    Core.step(glassed, { type: "ascend" });
    assert.equal(glassed.index, 7);
    assert.match(logText(glassed), /freezes the peel/);
  });

  it("Ani's facet needs two peels", () => {
    const s = Core.fresh({ seed: 9, date });
    Core.enter(s, "facet");
    Core.step(s, { type: "shift", form: "facet" });
    Core.step(s, { type: "discover" });
    assert.equal(s.ready, false);
    assert.equal(s.luminous, false);
    Core.step(s, { type: "shift", form: "facet" });
    assert.equal(s.luminous, true);
    Core.step(s, { type: "discover" });
    assert.equal(s.ready, true);
    assert.match(logText(s), /Ani is already in the ore/);
  });

  it("a pilot body arrives on the next gesture", () => {
    const s = Core.fresh({ seed: 10, date });
    Core.enter(s, "pilots");
    Core.step(s, { type: "shift", form: "mote" });
    assert.notEqual(s.form, "mote");
    assert.equal(s.lag, "mote");
    Core.step(s, { type: "discover" });
    assert.equal(s.form, "mote");
    assert.equal(s.ready, true);
  });

  it("overgrowth raises the toll and pities a single miss", () => {
    const s = Core.fresh({ seed: 11, date });
    Core.enter(s, "overgrowth");
    Core.step(s, { type: "discover" });
    assert.equal(s.ready, false);
    assert.ok(s.pity >= 1);
    Core.step(s, { type: "discover" });
    assert.equal(s.ready, true);
    assert.match(logText(s), /Pity/);
    const fair = Core.fresh({ seed: 12, date });
    Core.enter(fair, "overgrowth");
    Core.step(fair, { type: "shift", form: "seed" });
    Core.step(fair, { type: "discover" });
    assert.equal(fair.director.toll, 1);
    assert.equal(fair.director.rubber, "tighten");
    Core.step(fair, { type: "ascend" });
    assert.equal(fair.index, 11);
    assert.equal(fair.braced, 1);
    Core.step(fair, { type: "shift", form: "rumor" });
    Core.step(fair, { type: "discover" });
    Core.step(fair, { type: "rest" });
    Core.step(fair, { type: "discover" });
    assert.equal(fair.ready, false);
    assert.equal(fair.braced, 0);
    assert.match(logText(fair), /braces against the gift/);
    Core.step(fair, { type: "discover" });
    assert.equal(fair.ready, true);
  });

  it("the fog's first look is the bright lure", () => {
    const s = Core.fresh({ seed: 13, date });
    Core.enter(s, "fog");
    Core.step(s, { type: "shift", form: "rumor" });
    Core.step(s, { type: "discover" });
    assert.equal(s.lieSeen, true);
    assert.equal(s.ready, false);
    Core.step(s, { type: "discover" });
    assert.equal(s.ready, false);
    Core.step(s, { type: "rest" });
    Core.step(s, { type: "discover" });
    assert.equal(s.ready, true);
    assert.match(logText(s), /faint gate/);
  });

  it("a crown mistake drops a single wheel", () => {
    const s = Core.fresh({ seed: 21, date });
    Core.enter(s, "crown");
    const lumen = s.lumen;
    Core.step(s, { type: "shift", form: "schism" });
    Core.step(s, { type: "discover" });
    assert.equal(s.index, 11);
    assert.equal(s.won, false);
    assert.ok(s.lumen >= 1);
    assert.ok(s.lumen <= lumen);
    assert.match(logText(s), /One wheel drops/);
  });

  it("a finished crown does not mint another glint", () => {
    const s = Core.playGuide({ seed: 14, date });
    assert.equal(s.won, true);
    assert.equal(s.done, true);
    assert.equal(s.index, 12);
    assert.ok(s.guideSteps < 90);
    const glint = s.glint;
    Core.step(s, { type: "discover" });
    Core.step(s, { type: "ascend" });
    assert.equal(s.glint, glint);
    assert.equal(s.index, 12);
  });
});

describe("director, pity, oneshot", () => {
  it("eases and names a skin after two misses", () => {
    const s = Core.fresh({ seed: 15, date: TODAY });
    Core.enter(s, "flame");
    Core.step(s, { type: "discover" });
    Core.step(s, { type: "discover" });
    assert.equal(s.director.rubber, "ease");
    assert.equal(s.director.hint, "ember");
    Core.step(s, { type: "discover" });
    assert.equal(s.ready, true);
    assert.equal(s.director.hint, null);
    assert.match(logText(s), /Pity/);
    const leaked = Core.fresh({ seed: 15, date: TODAY });
    Core.enter(leaked, "flame");
    Core.step(leaked, { type: "discover" });
    Core.step(leaked, { type: "discover" });
    assert.equal(leaked.director.hint, "ember");
    Core.enter(leaked, "blue");
    assert.equal(leaked.director.hint, null);
  });

  it("a claimed killing blow matches a negative blow and cannot empty the wisp", () => {
    const huge = Core.fresh({ seed: 16, date: TODAY });
    const neg = Core.fresh({ seed: 16, date: TODAY });
    Core.step(huge, { type: "strike", lumen: 999 });
    Core.step(neg, { type: "strike", lumen: -40 });
    assert.equal(huge.lumen, neg.lumen);
    assert.ok(huge.lumen >= 1 && huge.lumen <= 4);
    const low = Core.fresh({ seed: 17, date: TODAY });
    Core.enter(low, "beast");
    low.lumen = 1;
    low.index = 4;
    Core.step(low, { type: "strike", lumen: 999 });
    assert.equal(low.lumen, 1);
    assert.equal(low.index, 3);
    assert.equal(low.oneshot, true);
    assert.match(logText(low), /wheel catches you/);
  });

  it("sends a light across a wheel that has gone quiet", () => {
    const s = Core.fresh({ seed: 18, date: TODAY });
    Core.enter(s, "flame");
    Core.step(s, { type: "rest" });
    Core.step(s, { type: "rest" });
    Core.step(s, { type: "rest" });
    assert.equal(s.glint, 1);
    assert.match(logText(s), /unasked/);
    Core.step(s, { type: "rest" });
    assert.equal(s.glint, 1);
  });

  it("a guided climb crosses wonder and rest and every wheel", () => {
    const s = Core.playGuide({ seed: 19, date: TODAY });
    assert.equal(s.won, true);
    assert.ok(s.director.wonder > 0);
    assert.ok(s.director.rest > 0);
    assert.equal(s.liveId, "dragon");
    assert.equal(s.calendar.year, 2026);
  });

  it("null, a string, and a bad skin do not throw", () => {
    const s = Core.fresh({ seed: 20, date: TODAY });
    assert.doesNotThrow(() => Core.step(s, null));
    assert.doesNotThrow(() => Core.step(s, "walk"));
    assert.doesNotThrow(() => Core.step(s, { type: "shift", form: "nope" }));
    assert.match(logText(s), /Blocked/);
  });
});

describe("wafer griefer properties", () => {
  it("400 fresh seeds do not crash, jump, or mint after the end", () => {
    const failures = [];
    for (let seed = 1; seed <= 400; seed += 1) {
      const row = runWaferSession(seed);
      if (row.failure) failures.push({ seed, ...row.failure, profile: row.profile });
    }
    assert.deepEqual(failures, []);
  });
});
