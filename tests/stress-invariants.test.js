"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { loadCore } = require("../tools/load-morrowroot");
const { runSession } = require("../tools/stress-swarm");
const Voyage = require("../voyage-rules");

const core = loadCore();

describe("seed regressions from the griefer swarm", () => {
  for (const seed of [4, 9, 13, 51, 18]) {
    it(`seed ${seed} stays inside the invariants`, () => {
      const row = runSession(core, seed, false);
      assert.equal(row.failure, null, JSON.stringify(row.failure));
    });
  }
});

describe("property: random, adversarial, and boundary sessions", () => {
  it("400 fresh seeds do not crash, clip, duplicate, or softlock", () => {
    const failures = [];
    for (let seed = 1; seed <= 400; seed += 1) {
      const row = runSession(core, seed, false);
      if (row.failure) failures.push({ seed, ...row.failure, mode: row.mode });
    }
    assert.deepEqual(failures, []);
  });
});

describe("loot, board, and terminal invariants", () => {
  it("a hunt with no ember does not mint food", () => {
    const s = core.freshModeState("homestead", { seed: 11 });
    s.resources.ember = 0;
    const food = s.resources.food;
    core.step(s, { type: "hunt" });
    assert.equal(s.resources.food, food);
    assert.equal(s.resources.ember, 0);
  });

  it("an out-of-bounds build does not place a structure", () => {
    const s = core.freshModeState("homestead", { seed: 12 });
    core.step(s, { type: "build", structureId: "smokehouse", x: -1, y: 0 });
    assert.equal(s.structures.length, 0);
    assert.match(s.log.join("\n"), /Blocked — out of bounds/);
  });

  it("a second smokehouse is refused", () => {
    const s = core.freshModeState("homestead", { seed: 13 });
    s.resources.timber = 20;
    s.resources.stone = 10;
    assert.equal(core.step(s, { type: "build", structureId: "smokehouse" }).structures.length, 1);
    core.step(s, { type: "build", structureId: "smokehouse" });
    assert.equal(s.structures.filter((id) => id === "smokehouse").length, 1);
  });

  it("a wall hex and a clipped step are refused", () => {
    const s = core.freshModeState("hearth_night", { seed: 14 });
    const origin = { ...s.meta.pos };
    core.step(s, { type: "move", q: 10, r: 1 });
    assert.deepEqual(s.meta.pos, origin);
    assert.match(s.log.join("\n"), /Blocked —/);
    core.step(s, { type: "move", q: -3, r: 0 });
    assert.deepEqual(s.meta.pos, origin);
  });

  it("a claimed 999 or a negative blow does not heal or skip the roll", () => {
    const huge = core.freshModeState("raid", { seed: 15 });
    const neg = core.freshModeState("raid", { seed: 15 });
    core.step(huge, { playerDmg: 999 });
    core.step(neg, { playerDmg: -40 });
    const hp = (st) => st.meta.raiders.map((r) => r.hp).join(",");
    assert.equal(hp(huge), hp(neg));
    assert.ok(huge.meta.raiders.every((r) => r.hp <= 3 && r.hp >= 0));
    assert.ok(huge.meta.raiders.some((r) => r.hp < 3));
  });

  it("a finished race does not mint another lightshard", () => {
    const s = core.freshModeState("wisp_race", { seed: 16 });
    s.done = true;
    s.won = true;
    s.meta.rewarded = true;
    s.meta.leg = 9;
    const shards = s.resources.lightshard;
    core.step(s, { burnShard: true });
    assert.equal(s.resources.lightshard, shards);
    assert.equal(s.done, true);
  });

  it("mana-only cards end as a loss, and True Bearing peeks", () => {
    const stall = core.freshModeState("cards", { seed: 17 });
    for (let i = 0; i < 8; i++) core.step(stall, {});
    assert.equal(stall.done, true);
    assert.equal(stall.won, false);

    const play = core.freshModeState("cards", { seed: 18 });
    play.resources.mana = 3;
    core.step(play, { cardId: "true_bearing" });
    assert.match(play.log.join("\n"), /peek next event/);
  });

  it("null, strings, and arrays do not throw", () => {
    const s = core.freshModeState("raid", { seed: 19 });
    assert.doesNotThrow(() => core.step(s, null));
    assert.doesNotThrow(() => core.step(s, "clip"));
    assert.doesNotThrow(() => core.step(s, []));
    assert.match(s.log.join("\n"), /Blocked —/);
  });

  it("hub to memory-isle is not a road", () => {
    const s = Voyage.freshVoyage({ seed: 20 });
    const gate = Voyage.assessTravel(s, "memory-isle");
    assert.equal(gate.ok, false);
    assert.match(gate.journal, /Blocked —/);
    const before = s.location;
    if (gate.ok) Voyage.applyTravel(s, "memory-isle");
    assert.equal(s.location, before);
  });

  it("the guided voyage reaches the Mineral shore without a second token", () => {
    let s = Voyage.freshVoyage({ seed: 21 });
    const route = ["astral-sea", "memory-isle", "lighthouse-bearing", "astral-sea", "color-pool", "mineral-shore"];
    for (const to of route) {
      const gate = Voyage.assessTravel(s, to);
      assert.equal(gate.ok, true, `${s.location} → ${to} ${gate.journal || ""}`);
      Voyage.applyTravel(s, to);
    }
    assert.equal(s.chapterComplete, true);
    assert.equal(s.inventory.filter((i) => i.id === "mineral-token").length, 1);
    assert.equal(
      Voyage.addItem(s, { id: "mineral-token", name: "Mineral Token" }),
      false
    );
  });

  it("rules smoke still passes", () => {
    const report = core.runRulesTests();
    assert.deepEqual(report.failures, []);
  });
});
