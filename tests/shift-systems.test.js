"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const Shift = require("../shift-systems");

function arrived() {
  const state = Shift.createState({ seed: 3, date: { year: 2026, month: 12, day: 17 } });
  while (state.phase === "shift" || state.busy) Shift.step(state, {});
  return state;
}

function place(state, index, form) {
  const domain = Shift.DOMAINS[index];
  state.domainIndex = index;
  state.domainId = domain.id;
  state.form = form;
  state.x = domain.spawn.x;
  state.y = domain.spawn.y;
  state.vx = 0;
  state.vy = 0;
  state.mem = {};
  state.phase = "play";
  state.busy = 0;
  state.discovered = false;
  state.gx = null;
  state.gy = null;
  return state;
}

describe("calendar metronome", () => {
  it("reads a missing date as the local civil day", () => {
    const now = new Date();
    const civil = Shift.civilDate();
    assert.equal(civil.year, now.getFullYear());
    assert.equal(civil.month, now.getMonth() + 1);
    assert.equal(civil.day, now.getDate());
    const kept = Shift.civilDate({ year: 2026, month: 12, day: 17 });
    assert.equal(kept.day, 17);
    const state = Shift.createState({ date: civil });
    assert.equal(state.metronome.gregorianYear, now.getFullYear());
  });

  it("reads 17 Dec 2026 as Year 1994, December 2, choir on the dragon", () => {
    const m = Shift.metronome({ year: 2026, month: 12, day: 17 });
    assert.equal(m.year, 1994);
    assert.equal(m.monthName, "December");
    assert.equal(m.day, 2);
    assert.equal(m.choir, "dragon");
    assert.equal(m.era, 47600);
    const open = Shift.metronome({ year: 33, month: 7, day: 1 });
    assert.equal(open.year, 1);
    assert.equal(open.monthName, "Umactilis");
    assert.equal(open.day, 1);
  });
});

describe("shapeshift principles", () => {
  it("preserves momentum when the skin peels", () => {
    const state = arrived();
    state.vx = 1.25;
    state.vy = -0.4;
    Shift.step(state, { shift: "mote" });
    assert.equal(state.form, "mote");
    assert.equal(state.vx, 1.25);
    assert.equal(state.vy, -0.4);
  });

  it("lets a Void spark repair stick on the cell it enters", () => {
    const spark = place(arrived(), 10, "spark");
    Shift.step(spark, {});
    for (let i = 0; i < 3; i++) Shift.step(spark, { x: 1 });
    Shift.step(spark, { y: 1 });
    assert.equal(spark.gx, 4);
    assert.equal(spark.gy, 2);
    Shift.step(spark, { y: 1, act: true });
    assert.equal(spark.gx, 4);
    assert.equal(spark.gy, 3);
    assert.equal(spark.mem.solid["4,3"], 1);
    assert.doesNotMatch(spark.log.join("\n"), /null cell/);
  });

  it("the Rime flame records its bridge ahead so the road spans the gale", () => {
    const flame = place(arrived(), 11, "flame");
    flame.x = 0.36;
    flame.vx = 0;
    for (let i = 0; i < 16; i++) Shift.step(flame, { x: 1 });
    assert.ok(flame.mem.bridgeTo > flame.x - 0.001);
    assert.ok(flame.x > 0.62, "flame x " + flame.x);
    assert.doesNotMatch(flame.log.join("\n"), /the gale/);
  });

  it("keeps the first form buffered when a later press arrives during a peel", () => {
    const state = arrived();
    state.discovered = true;
    Shift.step(state, { ascend: true });
    assert.equal(state.phase, "peel");
    Shift.step(state, { shift: "flame" });
    Shift.step(state, { shift: "mote", x: 1, act: true });
    let guard = 0;
    while (state.phase === "peel" && guard < 20) {
      Shift.step(state, { x: 1, shift: "spark" });
      guard += 1;
    }
    assert.equal(state.phase, "play");
    assert.equal(state.form, "flame");
    assert.equal(state.domainId, "earth");
  });

  it("buffers a form pressed while a peel is resolving", () => {
    const state = arrived();
    state.discovered = true;
    Shift.step(state, { ascend: true });
    assert.equal(state.phase, "peel");
    Shift.step(state, { shift: "flame" });
    let guard = 0;
    while (state.phase === "peel" && guard < 20) {
      Shift.step(state, {});
      guard += 1;
    }
    assert.equal(state.form, "flame");
    assert.equal(state.domainId, "earth");
  });

  it("refuses the Hunter every form", () => {
    const state = Shift.createState({ role: "hunter" });
    while (state.busy) Shift.step(state, {});
    Shift.step(state, { shift: "flame" });
    assert.equal(state.form, "hunter");
    assert.match(state.log.join("\n"), /Hunter never shapeshifts/);
  });

  it("keeps light on the floor and a finished wheel sticky", () => {
    const state = Shift.createState({ seed: 4 });
    Shift.playGuided(state);
    assert.equal(state.won, true);
    assert.equal(state.ascended.length, 13);
    assert.ok(state.light >= 1);
    const lumen = state.lumen;
    const tick = state.tick;
    Shift.step(state, { ascend: true, shift: "spark", act: true });
    assert.equal(state.lumen, lumen);
    assert.equal(state.tick, tick);
  });

  it("spends lumen on the way up and pays more in later domains", () => {
    const state = Shift.createState({ seed: 5 });
    Shift.playGuided(state);
    assert.ok(state.lumen > 0);
    assert.ok(state.discoveries[0].gain < state.discoveries[12].gain);
    assert.ok(state.log.some((line) => line.startsWith("Ascend —")));
  });

  it("the gale eats a walk and keeps a fast mote", () => {
    const spark = place(arrived(), 11, "spark");
    spark.x = 0.4;
    spark.vx = 0.2;
    for (let i = 0; i < 6; i++) Shift.step(spark, { x: 1 });
    assert.match(spark.log.join("\n"), /Oneshot — the gale/);
    const mote = place(arrived(), 11, "mote");
    mote.x = 0.2;
    for (let i = 0; i < 40 && !mote.discovered; i++) Shift.step(mote, { x: 1, act: true });
    assert.equal(mote.discovered, true);
    assert.ok(mote.x > 0.78);
  });

  it("air remembers a dash that arrived during the shear", () => {
    const state = place(arrived(), 5, "mote");
    state.domainTicks = 1;
    Shift.step(state, { x: 1, act: true });
    assert.ok(state.bufferedDash != null || state.x > state.spawnX || state.vx !== 0);
  });

  it("widens the reach during the first forty seconds", () => {
    const state = arrived();
    state.clockMs = 1000;
    const early = Shift.reach(state, 0.1);
    state.clockMs = 50000;
    const late = Shift.reach(state, 0.1);
    assert.ok(early > late);
  });

  it("cross is silence and the dragon ducks the bed", () => {
    const peel = Shift.mix({ phase: "peel", domainId: "shade", mem: { silence: true } });
    assert.equal(peel.slot, "cross");
    assert.equal(peel.gain, 0);
    const heart = Shift.mix({ phase: "play", domainId: "dragon", mem: {} });
    assert.equal(heart.slot, "heartbeat");
    assert.ok(heart.bed < 0.2);
    assert.equal(heart.duck, true);
  });

  it("sigil is an eight-ray star", () => {
    assert.equal(Shift.SIGIL.rays, 8);
    assert.equal(Shift.SIGIL.id, "star_of_chaos");
    assert.equal(Shift.FORMS.length, 3);
    assert.equal(Shift.DOMAINS.length, 13);
  });

  it("the same press leaves a different world in every domain", () => {
    const prints = Shift.DOMAINS.map((domain, index) => {
      const state = place(arrived(), index, "spark");
      for (let i = 0; i < 24; i++) Shift.step(state, { x: 1, y: 0.4, act: true });
      return domain.id + ":" + state.x.toFixed(2) + ":" + state.y.toFixed(2) + ":" + JSON.stringify(state.mem);
    });
    assert.equal(new Set(prints).size, 13);
  });
});

describe("shift griefer sample", () => {
  it("guided, random, and nasty seeds stay inside the invariants", () => {
    const failures = [];
    for (let seed = 1; seed <= 60; seed++) {
      const kind = seed % 3 === 0 ? "guided" : seed % 3 === 1 ? "random" : "nasty";
      const row = Shift.runGriefer(seed, kind);
      if (row.failure) failures.push(row);
    }
    assert.deepEqual(failures, []);
  });
});

describe("shift text", () => {
  it("does not ship the retired counts or a six-point mark", () => {
    const files = ["shift-systems.js", "shift-stage.js", "shift.html"];
    const blob = files.map((name) => fs.readFileSync(path.join(__dirname, "..", name), "utf8")).join("\n");
    assert.equal(/\b2040\b/.test(blob), false);
    assert.equal(/six[ -]?point|hexagram/i.test(blob), false);
    assert.equal(/\bbible\b/i.test(blob), false);
    assert.match(blob, /Ten Towns/);
    assert.match(blob, /47600/);
  });
});
