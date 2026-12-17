"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { loadCore } = require("../tools/load-morrowroot");
const Cal = require("../calendar-board");

const core = loadCore();
const LIVING = { year: 2026, month: 12, day: 17 };

function open(seed, now) {
  return core.freshModeState("calendar_board", { seed: seed == null ? 1 : seed, now: now || LIVING });
}

function playGuided(seed) {
  let state = open(seed);
  const verbs = [];
  let guard = 0;
  while (!state.done && guard < 240) {
    const action = Cal.guided(state);
    verbs.push(action.type + (action.shape ? ":" + action.shape : ""));
    const turn = state.meta.turn;
    state = core.step(state, action);
    if (!state.done && state.meta.turn === turn) {
      return { state, verbs, stuck: action };
    }
    guard += 1;
  }
  return { state, verbs, stuck: null };
}

describe("living calendar", () => {
  it("opens 17 Dec 2026 as Year 1994, December 2, on the dragon heartbeat", () => {
    const s = open(1);
    assert.equal(s.meta.cal.year, 1994);
    assert.equal(s.meta.cal.monthName, "December");
    assert.equal(s.meta.cal.beat, 2);
    assert.equal(s.meta.cal.audioSlot, "dragon-heart");
    assert.equal(s.meta.cal.era, 47600);
    assert.equal(s.meta.cal.powers, "wisp");
  });

  it("anchors game day 1 on 1 July AD 33 as Umactilis 1 of Year 1, in silence", () => {
    const d = Cal.reckon({ year: 33, month: 7, day: 1 });
    assert.equal(d.year, 1);
    assert.equal(d.monthName, "Umactilis");
    assert.equal(d.day, 1);
    const s = open(1, { year: 33, month: 7, day: 1 });
    assert.equal(s.meta.cal.silence, true);
    assert.equal(s.meta.cal.audioSlot, "silence");
    assert.equal(s.meta.cal.phase, "silence");
  });

  it("shift changes December's board power", () => {
    const s = open(2);
    core.step(s, { type: "shift" });
    assert.equal(s.meta.cal.powers, "downbeat");
    assert.equal(s.meta.cal.form, "pulse");
    assert.notEqual(s.meta.cal.powers, "wisp");
  });
});

describe("thirteen domains", () => {
  it("a guided party clears every domain and ends in silence", () => {
    const { state, stuck } = playGuided(3);
    assert.equal(stuck, null, JSON.stringify(stuck));
    assert.equal(state.done, true);
    assert.equal(state.won, true);
    assert.equal(state.meta.cal.cleared.filter(Boolean).length, 13);
    assert.equal(state.meta.cal.audioSlot, "silence");
    assert.equal(state.meta.cal.silence, true);
    assert.ok(state.meta.cal.sunk > 0, "an economy sink fired");
    assert.ok(state.meta.cal.granted >= 13, "every cleared month paid a gradient drop");
  });

  it("guided verb sequences are not one template repeated", () => {
    const seen = new Set();
    let state = open(4);
    let guard = 0;
    let last = -1;
    while (!state.done && guard < 240) {
      if (state.meta.cal.monthIndex !== last) {
        const seq = [];
        const month = state.meta.cal.monthIndex;
        let inner = 0;
        while (!state.done && state.meta.cal.monthIndex === month && inner < 40) {
          const action = Cal.guided(state);
          seq.push(action.type + (action.shape ? ":" + action.shape : ""));
          state = core.step(state, action);
          inner += 1;
        }
        seen.add(seq.join("|"));
        last = month;
      } else {
        break;
      }
      guard += 1;
    }
    assert.ok(seen.size >= 13, "expected 13 distinct rites, got " + seen.size + " " + [...seen].join(" || "));
  });

  it("loot gradient rises with the beat and drops when the year goes dim", () => {
    assert.equal(Cal.tierName(Cal.ratioTier(2, 0, false)), "common");
    assert.equal(Cal.tierName(Cal.ratioTier(14, 0, false)), "uncommon");
    assert.equal(Cal.tierName(Cal.ratioTier(24, 0, false)), "rare");
    assert.equal(Cal.tierName(Cal.ratioTier(24, 0, true)), "uncommon");
    assert.equal(Cal.tierName(Cal.ratioTier(4, 2, false)), "uncommon");
  });

  it("the cross stays silent until it is kept, and a finished board mints nothing further", () => {
    let state = open(5);
    let sawSilence = false;
    let guard = 0;
    while (!state.done && guard < 240) {
      if (state.meta.cal.monthIndex === 0 && state.meta.cal.phase === "silence") {
        sawSilence = true;
        assert.equal(state.meta.cal.audioSlot, "silence");
        const before = state.meta.cal.purse.rare + state.meta.cal.purse.common + state.meta.cal.purse.uncommon;
        core.step(state, { type: "listen" });
        const after = state.meta.cal.purse.rare + state.meta.cal.purse.common + state.meta.cal.purse.uncommon;
        assert.equal(after, before, "silence does not pay");
        assert.equal(state.meta.cal.d.silenceHeard, true);
      }
      if (!state.done) state = core.step(state, Cal.guided(state));
      guard += 1;
    }
    assert.equal(sawSilence, true);
    const shards = state.resources.lightshard;
    const purse = { ...state.meta.cal.purse };
    core.step(state, { type: "ascend" });
    assert.equal(state.resources.lightshard, shards);
    assert.deepEqual(state.meta.cal.purse, purse);
  });

  it("June's week eats a carried common drop", () => {
    const s = open(7);
    s.meta.cal.monthIndex = 12;
    s.meta.cal.monthName = "June";
    s.meta.cal.d = { sunkWeek: false, refused: false, seen: false };
    s.meta.cal.shifted = true;
    s.meta.cal.purse.common = 2;
    s.meta.cal.beat = 4;
    core.step(s, { type: "week" });
    assert.equal(s.meta.cal.purse.common, 1);
    assert.equal(s.meta.cal.d.sunkWeek, true);
    assert.ok(s.meta.cal.sunk >= 1);
  });

  it("keeps resources finite when griefed, and idle lean does not steal a beat", () => {
    const s = open(6);
    const beat = s.meta.cal.beat;
    Cal.noteIdle(s, 40000);
    assert.equal(s.meta.cal.leaning, true);
    assert.equal(s.meta.cal.beat, beat);
    const junk = [null, "clip", [], { type: "hunt" }, { type: "move", q: -3, r: 0 }, { playerDmg: 999 }, { type: "strike" }];
    for (const action of junk) {
      core.step(s, action);
      for (const v of Object.values(s.resources)) {
        if (typeof v === "number") assert.ok(Number.isFinite(v) && v >= 0);
      }
      assert.ok(s.resources.mana <= s.resources.manaMax);
      assert.ok(s.resources.stamina <= s.resources.staminaMax);
      assert.ok(s.resources.warmth <= 20);
    }
  });
});

function playUntilCleared(state, monthIndex) {
  let guard = 0;
  while (!state.meta.cal.cleared[monthIndex] && !state.done && guard < 60) {
    const action = Cal.guided(state);
    const turn = state.meta.turn;
    state = core.step(state, action);
    if (!state.done && state.meta.turn === turn && !state.meta.cal.cleared[monthIndex]) {
      return { state, stuck: action };
    }
    guard += 1;
  }
  return { state, stuck: null };
}

function enterMonth(seed, monthIndex, beat, food) {
  const s = open(seed);
  s.meta.cal.monthIndex = monthIndex;
  s.meta.cal.monthName = Cal.MONTHS[monthIndex];
  s.meta.cal.beat = beat;
  s.meta.cal.phase = monthIndex === 0 ? "silence" : "shift";
  s.meta.cal.silence = monthIndex === 0;
  s.meta.cal.audioSlot = monthIndex === 0 ? "silence" : Cal.SLOTS[monthIndex];
  s.meta.cal.shifted = false;
  s.meta.cal.form = "wisp";
  s.meta.cal.powers = "wisp";
  s.meta.cal.coyote = 0;
  s.meta.cal.momentum = 0;
  s.meta.cal.d = {
    0: { peels: 0, wound: false, silenceHeard: false, underlight: 0 },
    1: { lit: 0, heat: [0, 0, 0, 0], cool: -1, cracked: false },
    3: { dissolved: 0, names: 0, clog: false, needle: false, threaded: false },
    5: { losses: 0, known: false, fair: 0 },
    6: { pulsed: false, ribs: 0, gap: false, jaw: 0 },
    9: { sentence: false, crush: false, refusedHunt: false },
  }[monthIndex];
  if (food != null) s.resources.food = food;
  return s;
}

describe("grief that used to stall a month", () => {
  it("clears November when the month opens on an even beat", () => {
    const s = enterMonth(11, 5, 2, 4);
    const { state, stuck } = playUntilCleared(s, 5);
    assert.equal(stuck, null, JSON.stringify(stuck));
    assert.equal(state.meta.cal.cleared[5], true);
  });

  it("learns the Glasswater price with an empty pantry", () => {
    const s = enterMonth(12, 5, 1, 0);
    const { state, stuck } = playUntilCleared(s, 5);
    assert.equal(stuck, null, JSON.stringify(stuck));
    assert.equal(state.meta.cal.d.known || state.meta.cal.cleared[5], true);
  });

  it("vents a cracked July kiln after the ember is gone", () => {
    const s = enterMonth(13, 1, 3, 4);
    core.step(s, { type: "shift" });
    core.step(s, { type: "chamber" });
    s.resources.ember = 0;
    core.step(s, { type: "stoke" });
    assert.equal(s.meta.cal.d.cracked, true);
    const { state, stuck } = playUntilCleared(s, 1);
    assert.equal(stuck, null, JSON.stringify(stuck));
    assert.equal(state.meta.cal.cleared[1], true);
  });

  it("still finds the Needlesphere after an early reading", () => {
    const s = enterMonth(14, 3, 2, 4);
    core.step(s, { type: "shift" });
    core.step(s, { type: "read" });
    assert.equal(s.meta.cal.d.clog, false);
    const { state, stuck } = playUntilCleared(s, 3);
    assert.equal(stuck, null, JSON.stringify(stuck));
    assert.equal(state.meta.cal.cleared[3], true);
  });

  it("seats the tooth when December opens after the last downbeat", () => {
    const s = enterMonth(15, 6, 26, 4);
    const { state, stuck } = playUntilCleared(s, 6);
    assert.equal(stuck, null, JSON.stringify(stuck));
    assert.equal(state.meta.cal.cleared[6], true);
  });

  it("returns to the pulse after the tooth rejects a shift", () => {
    const s = enterMonth(16, 6, 2, 4);
    core.step(s, Cal.guided(s));
    core.step(s, Cal.guided(s));
    core.step(s, Cal.guided(s));
    core.step(s, { type: "jaw" });
    core.step(s, { type: "shift" });
    assert.equal(s.meta.cal.shifted, false);
    const { state, stuck } = playUntilCleared(s, 6);
    assert.equal(stuck, null, JSON.stringify(stuck));
    assert.equal(state.meta.cal.cleared[6], true);
  });

  it("becomes stone for the crush after stamina is gone", () => {
    const s = enterMonth(17, 9, 1, 4);
    s.resources.stamina = 0;
    core.step(s, { type: "risk" });
    assert.equal(s.meta.cal.d.crush, true);
    core.step(s, { type: "shift" });
    assert.equal(s.meta.cal.d.crush, false);
    assert.equal(s.meta.cal.form, "stone");
    const { state, stuck } = playUntilCleared(s, 9);
    assert.equal(stuck, null, JSON.stringify(stuck));
    assert.equal(state.meta.cal.cleared[9], true);
  });
});

describe("forbidden marks", () => {
  it("does not ship the retired number, a six-point sigil, or the excluded word", () => {
    const src = fs.readFileSync(path.join(__dirname, "..", "calendar-board.js"), "utf8");
    assert.equal(src.includes("2040"), false);
    assert.equal(/bible/i.test(src), false);
    assert.equal(Cal.chaosRays, 8);
    assert.match(src, /Ten Towns/);
    assert.match(src, /47600/);
  });
});
