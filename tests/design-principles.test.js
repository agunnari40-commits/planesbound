"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { loadCore } = require("../tools/load-morrowroot");
const Voyage = require("../voyage-rules");
const Buffer = require("../input-buffer");
const CG = require("../combat-gates");
const { duckedBed } = require("../audio");

const core = loadCore();

describe("principles that fit this game", () => {
  it("input buffer keeps the second press", () => {
    let buf = Buffer.createBuffer();
    const first = Buffer.push(buf, "walk");
    buf = first.buf;
    assert.equal(first.run, "walk");
    const second = Buffer.push(buf, "tend");
    buf = second.buf;
    assert.equal(second.run, null);
    const rel = Buffer.release(buf);
    assert.equal(rel.run, "tend");
    assert.equal(rel.buf.busy, false);
  });

  it("coyote time is the late parry window", () => {
    assert.equal(CG.coyoteMs, CG.DEFAULTS.parryLateMs);
    const s = CG.createState();
    const now = 1000;
    CG.beginFoeAttack(s, now);
    const hitAt = now + CG.DEFAULTS.attackHitAtMs;
    const pressed = CG.tryParry(s, hitAt + CG.coyoteMs);
    assert.equal(pressed.ok, true);
  });

  it("fatigue coyote spends the first full gauge without HP", () => {
    const s = Voyage.freshVoyage({ seed: 1 });
    s.location = "astral-sea";
    s.fatigue = s.fatigueMax - 1;
    Voyage.applyFatigue(s, "memory-isle");
    assert.equal(s.hp, 10);
    assert.equal(s.flags.fatigueCoyoteUsed, true);
    Voyage.applyFatigue(s, "dust-lane");
    assert.equal(s.hp, 9);
  });

  it("audio priority ducks kill under a UI tick", () => {
    assert.ok(duckedBed(0.04, 0) < duckedBed(0.04, 5));
  });

  it("pity loosens the seam after two missed nights", () => {
    const s = core.freshModeState("campaign", { seed: 3 });
    s.meta.phase = "board";
    s.meta.burrFailStreak = 2;
    s.resources.mana = 0;
    core.step(s, { type: "burr" });
    assert.equal(s.holds, 1);
    assert.match(s.log.join("\n"), /Pity/);
  });

  it("a palisade keeps cabin fright off the warmth", () => {
    const naked = core.freshModeState("raid", { seed: 4 });
    const walled = core.freshModeState("raid", { seed: 4 });
    walled.resources.raidDefense = 2;
    walled.structures.push("palisade_segment");
    for (let i = 0; i < 8 && !naked.done; i++) core.step(naked, {});
    for (let i = 0; i < 8 && !walled.done; i++) core.step(walled, {});
    assert.match(walled.log.join("\n"), /palisade keeps the warmth|Raid defense absorbs|palisade held/);
  });
});
