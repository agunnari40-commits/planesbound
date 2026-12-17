"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const V = require("../vistas-rules");
const { duckedBed } = require("../audio");

const TODAY = { year: 2026, month: 12, day: 17 };

describe("epoch metronome", () => {
  it("opens on Umactilis 1 of Year 0", () => {
    const e = V.epochFromGregorian(0, 7, 1);
    assert.equal(e.year, 0);
    assert.equal(e.monthName, "Umactilis");
    assert.equal(e.day, 1);
    assert.equal(e.domain, "Custom");
    assert.equal(e.telling, 47600);
  });

  it("reads 17 Dec 2026 as Year 2026, December 2, Elemental", () => {
    const e = V.epochFromGregorian(2026, 12, 17);
    assert.equal(e.year, 2026);
    assert.equal(e.monthName, "December");
    assert.equal(e.day, 2);
    assert.equal(e.domain, "Elemental");
  });

  it("keeps June 30 outside the months", () => {
    const e = V.epochFromGregorian(2027, 6, 30);
    assert.equal(e.kind, "reset");
    assert.equal(e.monthName, null);
    assert.equal(e.domain, null);
    assert.equal(e.year, 2026);
  });
});

describe("thirteen domains, none a shared template", () => {
  const domains = V.domains();

  it("has thirteen unique verbs and step laws", () => {
    assert.equal(domains.length, 13);
    const verbs = domains.map((d) => d.verb);
    assert.equal(new Set(verbs).size, 13);
    const steps = domains.map((d) => d.step.toString());
    assert.equal(new Set(steps).size, 13);
    const shifts = new Set(domains.map((d) => d.shift));
    assert.ok(shifts.size >= 5);
  });

  it("spaces discoveries on the forty second rule", () => {
    domains.forEach((d) => {
      d.interestGaps().forEach((gap) => {
        assert.ok(gap >= 36 && gap <= 44, d.id + " gap " + gap);
      });
    });
  });

  it("keeps a sightline from every beat to the weenie", () => {
    domains.forEach((d) => {
      assert.equal(V.sightlineOk(d), true, d.id);
    });
  });

  it("puts December on the elemental season and February on the dragon heartbeat", () => {
    assert.equal(V.SEASON.December, "throat");
    assert.equal(V.SEASON.February, "glimmerhusk");
    const slots = V.signatureSlots();
    const cross = slots.find((s) => s.domain === "cross");
    const dragon = slots.find((s) => s.domain === "glimmerhusk");
    assert.equal(cross.silence, false);
    assert.equal(cross.slot, "slot-custom");
    assert.equal(cross.label, "singularity");
    assert.equal(dragon.label, "heartbeat");
    assert.equal(dragon.priority, 0);
    assert.ok(dragon.pulse > 0);
  });
});

describe("shift, discover, ascend", () => {
  it("walks every domain to its vista", () => {
    const failures = [];
    for (const id of V.order()) {
      const s = V.autoplay(id, { date: TODAY });
      if (!s.ascended) {
        failures.push({
          id,
          time: Math.round(s.time),
          x: Math.round(s.x),
          y: Math.round(s.y),
          z: Math.round(s.z * 10) / 10,
          found: s.found.slice(),
          form: s.form,
          face: s.face,
          seasonFace: s.seasonFace,
          fallen: s.fallen,
          motes: Math.round(s.motes * 100) / 100,
          gale: s.gale,
          peeled: s.peeledOnce,
        });
      }
    }
    assert.deepEqual(failures, []);
  });

  it("buffers a second peel", () => {
    let s = V.create("hulls", { date: TODAY });
    s = V.stepOnce(s, { shift: true, yaw: 0 }, 0.05);
    assert.equal(s.form, 1);
    assert.ok(s.peel > 0);
    s = V.stepOnce(s, { shift: true, yaw: 0 }, 0.05);
    assert.equal(s.buffered, true);
    assert.equal(s.form, 1);
    for (let i = 0; i < 20 && s.form === 1; i += 1) s = V.stepOnce(s, { yaw: 0 }, 0.05);
    assert.equal(s.form, 0);
    assert.equal(s.buffered, false);
  });

  it("keeps coyote time on the lip of a cloud", () => {
    const s = V.create("blue", { date: TODAY });
    s.form = 1;
    s.peeledOnce = true;
    s.x = 40.4;
    s.y = 4;
    s.vx = 8;
    s.grounded = false;
    s.coyote = 0.22;
    V.stepOnce(s, { jump: true, moveZ: 1, yaw: 0 }, 0.05);
    assert.ok(s.gale > 30, "gale " + s.gale);
  });

  it("preserves skate momentum when the wish drops", () => {
    const s = V.create("rime", { date: TODAY });
    s.form = 1;
    s.vx = 11;
    s.grounded = true;
    V.stepOnce(s, { moveZ: 0, moveX: 0, yaw: 0 }, 1);
    assert.ok(s.vx > 8, "vx " + s.vx);
  });

  it("spends oneshot protection only once", () => {
    const s = V.create("throat", { date: TODAY });
    s.form = 1;
    s.crust = 0.2;
    s.y = 0;
    V.step(s, { moveZ: 0, yaw: 0 }, 3);
    assert.equal(s.oneshot, true);
    assert.equal(s.fallen, false);
    s.crust = 0;
    s.y = -1;
    V.step(s, { moveZ: 0, yaw: 0 }, 3);
    assert.equal(s.fallen, true);
  });

  it("ducks a sting under the same law as the shared bed", () => {
    assert.equal(V.duckedBed(0.04, 0), duckedBed(0.04, 0));
    const dragon = V.create("glimmerhusk", { date: TODAY });
    dragon.form = 1;
    const loud = V.mix(dragon);
    assert.ok(loud.heartbeat > 0);
    const cross = V.mix(V.create("cross", { date: TODAY }));
    assert.ok(cross.bed > 0);
    assert.equal(cross.heartbeat, 0);
    assert.equal(cross.silence, false);
    const quiet = V.mix(V.create("cross", { date: { year: 2027, month: 6, day: 30 } }));
    assert.equal(quiet.silence, true);
    assert.equal(quiet.bed, 0);
  });

  it("turns Ani's geode onto the December face", () => {
    const s = V.autoplay("geode", { date: TODAY });
    assert.equal(s.seasonFace, 0);
    assert.equal(s.ascended, true);
    assert.equal(s.inSeason, false);
    const dragon = V.create("glimmerhusk", { date: TODAY });
    assert.equal(dragon.inSeason, false);
    const inDragonMonth = V.create("glimmerhusk", { date: { year: 2027, month: 2, day: 10 } });
    assert.equal(inDragonMonth.inSeason, true);
    assert.equal(V.create("throat", { date: TODAY }).inSeason, true);
  });
});

describe("copy and grief", () => {
  it("keeps inscriptions inside the house rules", () => {
    assert.deepEqual(V.auditCopy(V.copyLines()), []);
  });

  it("survives a few hundred adversarial sessions", () => {
    const failures = [];
    for (let seed = 1; seed <= 260; seed += 1) {
      const row = V.grieferSession(seed);
      if (row.failure) failures.push(row);
    }
    assert.deepEqual(failures, []);
  });
});
