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
  it("opens 17 Dec 2026 as Year 2026, December 2, on the elemental voice", () => {
    const s = open(1);
    assert.equal(s.meta.cal.year, 2026);
    assert.equal(s.meta.cal.monthName, "December");
    assert.equal(s.meta.cal.beat, 2);
    assert.equal(s.meta.cal.audioSlot, "elemental-tithe");
    assert.equal(s.meta.cal.era, 47600);
    assert.equal(s.meta.cal.powers, "wisp");
  });

  it("anchors Umactilis 1 of Year 0 on the opening morning", () => {
    const d = Cal.reckon({ year: 0, month: 7, day: 1 });
    assert.equal(d.year, 0);
    assert.equal(d.monthName, "Umactilis");
    assert.equal(d.day, 1);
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

describe("March and the mute gate", () => {
  it("a spilled month gives stamina back", () => {
    const s = open(4);
    s.meta.cal.monthIndex = 9;
    s.meta.cal.monthName = "March";
    s.meta.cal.beat = 28;
    s.meta.cal.phase = "discover";
    s.resources.stamina = 0;
    core.step(s, { type: "risk" });
    assert.equal(s.resources.stamina, s.resources.staminaMax);
    assert.ok(s.meta.cal.spills >= 1);
  });

  it("the crush can still be seated when stamina is already gone", () => {
    const s = open(4);
    s.meta.cal.monthIndex = 9;
    s.meta.cal.monthName = "March";
    s.meta.cal.beat = 4;
    s.meta.cal.phase = "discover";
    s.meta.cal.coyote = 1;
    s.meta.cal.d.sentence = true;
    s.meta.cal.d.crush = true;
    s.resources.stamina = 0;
    core.step(s, { type: "shift" });
    assert.equal(s.meta.cal.form, "stone");
    assert.equal(s.resources.stamina, 0);
  });

  it("a muted slot is not treated as already played", () => {
    assert.deepEqual(Cal.slotGate("dragon-heart", "dragon-heart", true), { play: false, last: "" });
    assert.deepEqual(Cal.slotGate("", "dragon-heart", false), { play: true, last: "dragon-heart" });
    assert.deepEqual(Cal.slotGate("dragon-heart", "dragon-heart", false), { play: false, last: "dragon-heart" });
  });
});

describe("domain labels", () => {
  it("matches the locked months and gives outside days no domain", () => {
    assert.equal(Cal.MONTHS[0], "Umactilis");
    assert.equal(Cal.MONTHS[12], "June");
    assert.equal(Cal.domainName(0), "Custom");
    assert.equal(Cal.domainName(1), "Archfey");
    assert.equal(Cal.domainName(3), "Celestial");
    assert.equal(Cal.domainName(6), "Elemental");
    assert.equal(Cal.domainName(8), "Dragon");
    assert.equal(Cal.domainName(9), "Giant");
    assert.equal(Cal.domainName(12), "Alien");
    assert.equal(Cal.CROSS.domain, null);
    assert.equal(Cal.CROSS.silent, true);
    assert.equal(Cal.shownDomain({ silence: true, monthIndex: 0 }), "Custom");
    assert.equal(Cal.shownDomain({ silence: true, monthIndex: 12 }), "Alien");
    assert.equal(Cal.shownDomain({ kind: "reset", monthIndex: -1 }), null);
    assert.equal(Cal.shownDomain({ silence: false, monthIndex: 0 }), "Custom");
    assert.equal(Cal.shownDomain({ silence: false, monthIndex: 6 }), "Elemental");
    assert.equal(Cal.chaosRays, 8);
    const view = fs.readFileSync(path.join(__dirname, "..", "calendar-board-view.js"), "utf8");
    assert.match(view, /chaosRays/);
    assert.equal(/six[ -]?point|hexagram/i.test(view), false);
  });

  it("rewrites the plate after the board is unmounted and opened again", () => {
    function makeCtx() {
      const ctx = { fillStyle: "", strokeStyle: "", lineWidth: 1, font: "", globalAlpha: 1 };
      ["clearRect", "beginPath", "moveTo", "lineTo", "stroke", "fill", "arc", "save", "restore", "translate", "rotate", "fillText", "ellipse", "closePath", "setTransform", "fillRect"].forEach((name) => {
        ctx[name] = () => {};
      });
      ctx.measureText = () => ({ width: 0 });
      ctx.createLinearGradient = () => ({ addColorStop() {} });
      return ctx;
    }
    function find(node, cls) {
      if (!node) return null;
      if (node.className === cls) return node;
      const kids = node.children || [];
      for (let i = 0; i < kids.length; i += 1) {
        const hit = find(kids[i], cls);
        if (hit) return hit;
      }
      return null;
    }
    function scene() {
      const node = {
        className: "scene",
        children: [],
        getBoundingClientRect() {
          return { width: 640, height: 480 };
        },
        querySelector(sel) {
          return find(node, sel.slice(1));
        },
        insertBefore(child) {
          child.parent = node;
          node.children.unshift(child);
        },
      };
      return node;
    }
    const prev = {
      document: global.document,
      matchMedia: global.matchMedia,
      requestAnimationFrame: global.requestAnimationFrame,
      cancelAnimationFrame: global.cancelAnimationFrame,
      performance: global.performance,
    };
    let frame = null;
    global.document = {
      createElement() {
        const el = {
          className: "",
          children: [],
          innerHTML: "",
          style: {},
          appendChild(child) {
            child.parent = el;
            el.children.push(child);
          },
          remove() {
            if (!el.parent) return;
            el.parent.children = el.parent.children.filter((child) => child !== el);
          },
          setAttribute() {},
          getContext() {
            const ctx = makeCtx();
            ctx.canvas = el;
            return ctx;
          },
        };
        return el;
      },
    };
    global.matchMedia = () => ({ matches: true });
    global.requestAnimationFrame = (fn) => {
      frame = fn;
      return 1;
    };
    global.cancelAnimationFrame = () => {};
    global.performance = { now: () => 0 };
    require("../calendar-board-view");
    const View = global.PlanesboundCalendarView;
    const board = scene();
    const state = {
      meta: {
        cal: {
          era: 47600,
          year: 2026,
          monthName: "June",
          monthIndex: 12,
          beat: 28,
          party: ["Ani"],
          powers: "wisp",
          cleared: Array(13).fill(true),
          purse: { common: 0, uncommon: 0, rare: 0 },
          silence: true,
          audioSlot: "silence",
          d: {},
        },
      },
    };
    View.sync(board, state);
    frame(16);
    const first = find(board, "cal-plate").innerHTML;
    assert.match(first, /Alien/);
    assert.doesNotMatch(first, /Giant/);
    View.unmount(board);
    const again = scene();
    frame = null;
    View.sync(again, state);
    frame(32);
    const second = find(again, "cal-plate").innerHTML;
    assert.equal(second, first);
    assert.match(second, /Alien/);
    global.document = prev.document;
    global.matchMedia = prev.matchMedia;
    global.requestAnimationFrame = prev.requestAnimationFrame;
    global.cancelAnimationFrame = prev.cancelAnimationFrame;
    global.performance = prev.performance;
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
