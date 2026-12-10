"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const IR = require("../isle-reading.js");

describe("isle reading — commitment", () => {
  it("rejects skip, rolls, and unknown ids", () => {
    assert.equal(IR.reading("skip"), null);
    assert.equal(IR.reading("roll"), null);
    assert.equal(IR.reading(""), null);
    assert.equal(IR.reading("hold").id, "hold");
    assert.equal(IR.reading("release").id, "release");
  });

  it("will not lock a bearing until a real reading is stored", () => {
    assert.equal(IR.canLockBearing({}), false);
    assert.equal(IR.canLockBearing({ isleReading: "skip" }), false);
    assert.equal(IR.canLockBearing({ isleReading: "hold" }), true);
    assert.equal(IR.canLockBearing({ isleReading: "release" }), true);
  });

  it("companion argues for hold; release is the refusal", () => {
    assert.equal(IR.reading("hold").companionSide, true);
    assert.equal(IR.reading("release").companionSide, false);
    assert.equal(IR.reading("hold").bearingFatigueExtra, 0);
    assert.equal(IR.reading("release").bearingFatigueExtra, 1);
  });
});

describe("isle reading — what the player sees", () => {
  const base = "Crystal shoals.";

  it("unread isle states the gate", () => {
    const text = IR.sceneBlurb("memory-isle", base, {});
    assert.match(text, /bearing stays shut/);
    assert.match(text, /Crystal shoals/);
  });

  it("hold and release rewrite the isle and the bearing differently", () => {
    const holdIsle = IR.sceneBlurb("memory-isle", base, { isleReading: "hold" });
    const releaseIsle = IR.sceneBlurb("memory-isle", base, { isleReading: "release" });
    const holdBearing = IR.sceneBlurb("lighthouse-bearing", "generic", { isleReading: "hold" });
    const releaseBearing = IR.sceneBlurb("lighthouse-bearing", "generic", { isleReading: "release" });
    assert.match(holdIsle, /lock clean/);
    assert.match(releaseIsle, /lock bent/);
    assert.match(holdBearing, /name you kept/);
    assert.match(releaseBearing, /bent/);
    assert.equal(holdBearing.includes("bent"), false);
  });

  it("other locations keep their own blurb", () => {
    assert.equal(IR.sceneBlurb("hub", "Atlas.", { isleReading: "release" }), "Atlas.");
  });

  it("hints track the unread isle, then the chosen bearing", () => {
    assert.equal(IR.sliceHint({ embark: false }, {}, "hub"), null);
    assert.match(IR.sliceHint({ embark: true }, {}, "astral-sea"), /Seek a memory isle/);
    assert.match(IR.sliceHint({ embark: true }, {}, "memory-isle"), /Read the scars/);
    assert.match(
      IR.sliceHint({ embark: true, discover: true }, { isleReading: "hold" }, "memory-isle"),
      /clean/
    );
    assert.match(
      IR.sliceHint({ embark: true, discover: true }, { isleReading: "release" }, "memory-isle"),
      /bent/
    );
    assert.equal(
      IR.sliceHint({ embark: true, discover: true, bearing: true }, { isleReading: "release" }, "lighthouse-bearing"),
      null
    );
  });
});

describe("isle reading — old saves", () => {
  it("leaves a fresh voyage unread", () => {
    const save = IR.migrateSave({ objectives: { discover: false }, flags: {}, isleChecked: false });
    assert.equal(save.flags.isleReading, undefined);
    assert.equal(save.isleChecked, false);
  });

  it("treats a checklist discover as a held name", () => {
    const save = IR.migrateSave({
      objectives: { discover: true, bearing: true },
      flags: {},
      isleChecked: true,
    });
    assert.equal(save.flags.isleReading, "hold");
    assert.equal(IR.canLockBearing(save.flags), true);
  });

  it("keeps an explicit release and drops garbage ids when the isle was never read", () => {
    const kept = IR.migrateSave({
      objectives: { discover: true },
      flags: { isleReading: "release" },
      isleChecked: false,
    });
    assert.equal(kept.flags.isleReading, "release");
    assert.equal(kept.isleChecked, true);

    const garbage = IR.migrateSave({
      objectives: { discover: false },
      flags: { isleReading: "roll" },
      isleChecked: true,
    });
    assert.equal(garbage.flags.isleReading, undefined);
    assert.equal(garbage.isleChecked, false);
  });
});
