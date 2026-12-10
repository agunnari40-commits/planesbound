import assert from 'node:assert/strict';
import test from 'node:test';
import { STAFF, VENT, swingHits, ventState } from '../src/combat.js';
import {
  ARCH,
  FIRE,
  HUB,
  PLACES,
  PLINTHS,
  POOL,
  SPAWN,
  VENTS,
  WISPS,
  heightAt,
  inChartRange,
  movementAllowed,
  samplePath,
  siteAt,
} from '../src/level.js';

const SPAWN_CLEARANCE = 15;

test('three charted places are distinct and named', () => {
  assert.equal(PLACES.length, 3);
  const names = new Set(PLACES.map((place) => place.name));
  assert.equal(names.size, 3);
  for (const place of PLACES) {
    assert.ok(place.epithet.length > 8);
    assert.ok(heightAt(place.x, place.z) > 0.7);
  }
});

test('straight routes from the cairn reach every plinth and the arch', () => {
  const goals = [
    ...PLACES.map((place) => ({ ...place, stop: 1.85 })),
    { ...ARCH, id: 'arch', stop: 0 },
  ];
  for (const goal of goals) {
    const points = samplePath(HUB, goal, 0.5);
    let x = SPAWN.x;
    let z = SPAWN.z;
    assert.equal(movementAllowed(HUB.x, HUB.z, x, z), true, 'spawn reaches the hub');
    x = HUB.x;
    z = HUB.z;
    for (const point of points) {
      const remaining = Math.hypot(point.x - goal.x, point.z - goal.z);
      if (remaining <= goal.stop) break;
      const allowed = movementAllowed(point.x, point.z, x, z);
      assert.equal(
        allowed,
        true,
        `${goal.id || 'arch'} blocked at ${point.x.toFixed(1)}, ${point.z.toFixed(1)} from ${x.toFixed(1)}, ${z.toFixed(1)} h ${heightAt(point.x, point.z).toFixed(2)}`,
      );
      x = point.x;
      z = point.z;
    }
    if (goal.stop > 0) {
      assert.ok(inChartRange(x, z, goal), `${goal.id} approach is outside chart range`);
    }
  }
});

test('hazards leave the Ink Cairn quiet and can be walked around', () => {
  for (const wisp of WISPS) {
    const d = Math.hypot(wisp.x - SPAWN.x, wisp.z - SPAWN.z);
    assert.ok(d > SPAWN_CLEARANCE, `${wisp.id} wisp too close to spawn (${d.toFixed(1)})`);
    assert.ok(heightAt(wisp.x, wisp.z) > 0.3, `${wisp.id} wisp is over water`);
  }
  for (const vent of VENTS) {
    const d = Math.hypot(vent.x - SPAWN.x, vent.z - SPAWN.z);
    assert.ok(d > SPAWN_CLEARANCE, `${vent.id} too close to spawn`);
    assert.ok(heightAt(vent.x, vent.z) > 0.3, `${vent.id} is over water`);
    for (const place of PLACES) {
      assert.ok(Math.hypot(vent.x - place.x, vent.z - place.z) > VENT.radius + 2.2);
    }
    assert.ok(Math.hypot(vent.x - FIRE.x, vent.z - FIRE.z) > 10);
  }
  const gate = VENTS.find((vent) => vent.gate);
  const escape = { x: gate.x + 4.3, z: gate.z + 0.4 };
  assert.ok(Math.hypot(escape.x - gate.x, escape.z - gate.z) > VENT.radius + 0.4);
  assert.equal(movementAllowed(escape.x, escape.z, gate.x, gate.z), true);
});

test('the bell plinth stays on the rim, not in the pool', () => {
  const d = Math.hypot(PLINTHS.bell.x - POOL.x, PLINTHS.bell.z - POOL.z);
  assert.ok(d > POOL.radius + 2.5, `plinth inside the carve (${d.toFixed(2)})`);
  assert.ok(heightAt(POOL.x, POOL.z) < -0.8);
});

test('place names resolve at their landmarks', () => {
  assert.equal(siteAt(PLINTHS.orchard.x, PLINTHS.orchard.z).id, 'orchard');
  assert.equal(siteAt(SPAWN.x, SPAWN.z).id, 'cairn');
  assert.equal(siteAt(ARCH.x, ARCH.z).id, 'arch');
});

test('the staff only lands in front of the surveyor', () => {
  const hit = swingHits(0, 0, 0, -1, 0, -2);
  const behind = swingHits(0, 0, 0, -1, 0, 2);
  const wide = swingHits(0, 0, 0, -1, 3, -0.2);
  assert.equal(hit, true);
  assert.equal(behind, false);
  assert.equal(wide, false);
  assert.ok(STAFF.range > 2);
});

test('salt vents warn before they burst', () => {
  const idle = ventState(0, 0);
  const warn = ventState(VENT.warnAt + 0.2, 0);
  const burst = ventState(VENT.burstAt + 0.1, 0);
  assert.equal(idle.stage, 'idle');
  assert.equal(warn.stage, 'warn');
  assert.ok(warn.k > 0 && warn.k < 1);
  assert.equal(burst.stage, 'burst');
  assert.equal(ventState(VENT.cycle + 0.1, 0).cycleId, idle.cycleId + 1);
});
