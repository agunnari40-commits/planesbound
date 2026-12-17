import assert from 'node:assert/strict';
import test from 'node:test';
import { STAFF, VENT, swingHits, ventState } from '../src/combat.js';
import {
  ARCH,
  COPY,
  FIRE,
  HUB,
  LANDING,
  MIN_WALK_Y,
  PLACES,
  PLINTHS,
  POOL,
  PROPS,
  SPAWN,
  COAST_STACKS,
  LIMESTONE_ARCH,
  SHELF,
  STAIR,
  STRATA,
  VENTS,
  WHITE_ROOM,
  WISPS,
  archFeet,
  pathDistance,
  shelfPiers,
  deckTop,
  heightAt,
  inChartRange,
  isWalkable,
  movementAllowed,
  overlapsCollider,
  pullCamera,
  roomFloorAt,
  safeGround,
  samplePath,
  siteAt,
  stairFloorAt,
  standAt,
  stepFall,
  traceStair,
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
  assert.equal(siteAt(FIRE.x, FIRE.z).id, 'cairn');
  assert.equal(siteAt(0, 11.5).id, 'cairn');
  assert.equal(siteAt(ARCH.x, ARCH.z).id, 'arch');
  assert.equal(siteAt(LANDING.x, LANDING.z).id, 'beastlands');
});

test('the white room is the spawn, above the beastlands', () => {
  assert.equal(roomFloorAt(SPAWN.x, SPAWN.z), WHITE_ROOM.floor);
  assert.equal(SPAWN.y, WHITE_ROOM.floor);
  assert.ok(SPAWN.y > heightAt(SPAWN.x, SPAWN.z) + 8);
  assert.ok(Math.hypot(SPAWN.x - 0, SPAWN.z - 11.5) > 2);
  assert.equal(siteAt(SPAWN.x, SPAWN.z, SPAWN.y).id, 'white-room');
  assert.equal(siteAt(SPAWN.x, SPAWN.z).id, 'cairn');
  assert.match(COPY.downed, /white room/i);
  assert.match(COPY.downed, /ledger/i);
  for (const place of PLACES) {
    assert.ok(Math.hypot(place.x, place.z + 6) < 120);
    assert.equal(siteAt(place.x, place.z).id, place.id);
  }
});

test('the north stair leaves the white room on walkable beastlands', () => {
  const descent = traceStair();
  assert.ok(descent.length > 8);
  for (const point of descent) {
    assert.equal(point.fall, false, `stair fell at z ${point.z.toFixed(2)}`);
    assert.ok(point.y + 0.2 >= heightAt(point.x, point.z), 'stair clipped into the ground');
    assert.ok(isWalkable(point.x, point.z), 'stair hangs over the void');
  }
  const last = descent[descent.length - 1];
  assert.ok(Math.abs(last.y - heightAt(last.x, last.z)) < 0.35);
  const arrived = standAt(STAIR.x, STAIR.zBottom - 0.6, last.y, false);
  assert.equal(arrived.fall, false);
  assert.equal(arrived.kind, 'ground');
  assert.equal(siteAt(arrived.x, arrived.z, arrived.y).id, 'beastlands');
  assert.equal(movementAllowed(HUB.x, HUB.z, arrived.x, arrived.z), true);

  const offStair = standAt(STAIR.x + 4, (STAIR.zTop + STAIR.zBottom) / 2, 8, false);
  assert.equal(offStair.fall, true);
  assert.ok(isWalkable(offStair.x, offStair.z));
  assert.ok(heightAt(offStair.x, offStair.z) >= MIN_WALK_Y);

  const abyss = safeGround(90, 90);
  assert.ok(isWalkable(abyss.x, abyss.z));
  assert.ok(heightAt(abyss.x, abyss.z) >= MIN_WALK_Y);
  assert.equal(siteAt(abyss.x, abyss.z, abyss.y).id, 'beastlands');

  let fall = { x: STAIR.x + 4, z: 4, y: 8, vy: 0, airborne: true };
  for (let i = 0; i < 80 && fall.airborne; i += 1) {
    fall = stepFall(fall.x, fall.z, fall.y, fall.vy, 0.08);
  }
  assert.equal(fall.airborne, false);
  assert.ok(Math.abs(fall.y - heightAt(fall.x, fall.z)) < 0.05);
  assert.ok(fall.y >= MIN_WALK_Y);

  let voidFall = { x: 90, z: 90, y: 30, vy: 0, airborne: true };
  for (let i = 0; i < 400 && voidFall.airborne; i += 1) {
    voidFall = stepFall(voidFall.x, voidFall.z, voidFall.y, voidFall.vy, 0.08);
  }
  assert.equal(voidFall.airborne, false);
  assert.ok(isWalkable(voidFall.x, voidFall.z));
  assert.ok(voidFall.y >= MIN_WALK_Y);
  assert.equal(siteAt(voidFall.x, voidFall.z, voidFall.y).id, 'beastlands');
  assert.equal(overlapsCollider(voidFall.x, voidFall.z), false);
});

test('a fall onto a prop lands where the surveyor can still walk', () => {
  const rock = PROPS.rocks[0];
  assert.equal(overlapsCollider(rock.x, rock.z), true);
  let fall = { x: rock.x, z: rock.z, y: rock.y + 8, vy: 0, airborne: true };
  for (let i = 0; i < 80 && fall.airborne; i += 1) {
    fall = stepFall(fall.x, fall.z, fall.y, fall.vy, 0.08);
  }
  assert.equal(fall.airborne, false);
  assert.equal(overlapsCollider(fall.x, fall.z), false);
  assert.ok(isWalkable(fall.x, fall.z));
  assert.equal(movementAllowed(fall.x, fall.z, fall.x, fall.z), true);
});

test('the chase camera stays above the stair deck', () => {
  const z = (STAIR.zTop + STAIR.zBottom) / 2;
  const y = stairFloorAt(STAIR.x, z);
  const lookY = y + 1.45;
  const camZ = z + 6.1;
  const camY = y + 2.6;
  assert.ok(camY < deckTop(STAIR.x, camZ), 'fixture should start under the deck');
  const pulled = pullCamera(STAIR.x, lookY, z, STAIR.x, camY, camZ);
  const localDeck = stairFloorAt(pulled.x, pulled.z);
  assert.ok(localDeck == null || pulled.y > localDeck + 0.3);
  assert.ok(Math.abs(pulled.z - z) < 5.5);

  const groundY = heightAt(WHITE_ROOM.x, WHITE_ROOM.z);
  const underRoom = pullCamera(WHITE_ROOM.x, groundY + 1.45, WHITE_ROOM.z, WHITE_ROOM.x, groundY + 2.8, WHITE_ROOM.z + 4);
  const wanted = Math.hypot(0, 2.8 - 1.45, 4);
  const kept = Math.hypot(underRoom.x - WHITE_ROOM.x, underRoom.y - (groundY + 1.45), underRoom.z - WHITE_ROOM.z);
  assert.ok(Math.abs(kept - wanted) < 0.15, 'ground camera under the white room collapsed');

  const midZ = (STAIR.zTop + STAIR.zBottom) / 2;
  const roadY = heightAt(STAIR.x, midZ);
  const underStair = pullCamera(STAIR.x, roadY + 1.45, midZ, STAIR.x, roadY + 2.8, midZ + 4);
  const sideWanted = Math.hypot(0, 2.8 - 1.45, 4);
  const sideKept = Math.hypot(underStair.x - STAIR.x, underStair.y - (roadY + 1.45), underStair.z - midZ);
  assert.ok(Math.abs(sideKept - sideWanted) < 0.15, 'ground camera under the stair collapsed');

  const lowZ = STAIR.zBottom + 6;
  const lowGround = heightAt(STAIR.x, lowZ);
  const eyes = lowGround + 1.45;
  const rawCamY = lowGround + 2.8;
  const rawCamZ = lowZ - 5;
  const rawTread = stairFloorAt(STAIR.x, rawCamZ);
  assert.ok(rawTread != null && eyes < rawTread + 1 && rawCamY > rawTread + 0.3, 'fixture should cross the stair');
  const through = pullCamera(STAIR.x, eyes, lowZ, STAIR.x, rawCamY, rawCamZ);
  const tread = stairFloorAt(through.x, through.z);
  assert.ok(tread != null && eyes < tread - 0.2);
  assert.ok(through.y <= tread - 0.1, 'ground camera crossed above the stair');

  const clearZ = STAIR.zBottom - 3;
  const clearY = heightAt(STAIR.x, clearZ);
  const clearCamZ = clearZ - 4;
  const clearCamY = clearY + 2.8;
  assert.ok(stairFloorAt(STAIR.x, clearZ) == null);
  assert.ok(stairFloorAt(STAIR.x, clearCamZ) == null);
  const clear = pullCamera(STAIR.x, clearY + 1.45, clearZ, STAIR.x, clearCamY, clearCamZ);
  const clearWanted = Math.hypot(0, clearCamY - (clearY + 1.45), clearCamZ - clearZ);
  const clearKept = Math.hypot(clear.x - STAIR.x, clear.y - (clearY + 1.45), clear.z - clearZ);
  assert.ok(Math.abs(clearKept - clearWanted) < 0.15, 'camera past the stair foot was shortened');

  const nearZ = (STAIR.zTop + STAIR.zBottom) / 2;
  const nearPlane = stairFloorAt(STAIR.x, nearZ);
  const closeCam = pullCamera(STAIR.x, nearPlane - 0.2, nearZ, STAIR.x, nearPlane + 1.2, nearZ);
  assert.ok(closeCam.y < nearPlane, 'a close deck hit pushed the camera through');
  const belowCam = pullCamera(STAIR.x, nearPlane - 3, nearZ, STAIR.x, nearPlane + 1.2, nearZ);
  assert.ok(belowCam.y < nearPlane - 0.55, 'a camera from below stopped inside the treads');

  const doorZ = STAIR.zTop - 2.6;
  const doorFeet = stairFloorAt(STAIR.x, doorZ);
  const doorLook = doorFeet + 1.45;
  const underSlab = pullCamera(STAIR.x, doorLook, doorZ, 1.2, WHITE_ROOM.floor - 0.16, WHITE_ROOM.z);
  const insideSlab = underSlab.y < WHITE_ROOM.floor - 0.02
    && underSlab.y > WHITE_ROOM.floor - 0.4
    && Math.abs(underSlab.x - WHITE_ROOM.x) <= WHITE_ROOM.halfX
    && Math.abs(underSlab.z - WHITE_ROOM.z) <= WHITE_ROOM.halfZ;
  assert.equal(insideSlab, false);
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

test('shale spurs and the stone shelf stay off the chart routes', () => {
  assert.ok(STRATA.length >= 6, `only ${STRATA.length} spurs placed`);
  for (const spur of STRATA) {
    assert.ok(pathDistance(spur.x, spur.z) > 5, `spur on a route at ${spur.x.toFixed(1)}, ${spur.z.toFixed(1)}`);
    assert.ok(heightAt(spur.x, spur.z) > 0.7);
    for (const wisp of WISPS) {
      assert.ok(Math.hypot(spur.x - wisp.x, spur.z - wisp.z) > 4.5, `${wisp.id} wisp crowded by a spur`);
    }
  }
  assert.ok(pathDistance(SHELF.x, SHELF.z) > 6);
  assert.ok(heightAt(SHELF.x, SHELF.z) > 0.8);
  assert.equal(movementAllowed(SHELF.x, SHELF.z, SHELF.x + 0.2, SHELF.z), true);
  for (const pier of shelfPiers()) {
    assert.ok(pathDistance(pier.x, pier.z) > 4);
    assert.ok(Math.hypot(pier.x - SHELF.x, pier.z - SHELF.z) > 1.5);
  }
  const c = Math.cos(SHELF.yaw);
  const s = Math.sin(SHELF.yaw);
  const faceX = SHELF.x + SHELF.pierX * c + 0.7 * s;
  const faceZ = SHELF.z - SHELF.pierX * s + 0.7 * c;
  assert.equal(overlapsCollider(faceX, faceZ), true, 'the long face of a pier is solid');
  assert.equal(overlapsCollider(SHELF.x, SHELF.z), false, 'the shelf opening stays clear');
});

test('limestone stacks and the natural arch stay off the chart routes', () => {
  assert.equal(COAST_STACKS.length, 5);
  for (const stack of COAST_STACKS) {
    assert.ok(pathDistance(stack.x, stack.z) > 10, `stack on a route at ${stack.x}, ${stack.z}`);
    assert.ok(heightAt(stack.x, stack.z) < MIN_WALK_Y, `stack is on walkable ground at ${stack.x}, ${stack.z}`);
    assert.ok(Math.hypot(stack.x - POOL.x, stack.z - POOL.z) > POOL.radius + 8);
  }
  assert.ok(pathDistance(LIMESTONE_ARCH.x, LIMESTONE_ARCH.z) > 8);
  assert.ok(heightAt(LIMESTONE_ARCH.x, LIMESTONE_ARCH.z) > 1);
  assert.equal(
    movementAllowed(LIMESTONE_ARCH.x, LIMESTONE_ARCH.z, LIMESTONE_ARCH.x + 0.3, LIMESTONE_ARCH.z),
    true,
  );
  for (const foot of archFeet()) {
    assert.ok(pathDistance(foot.x, foot.z) > 6);
    assert.ok(Math.hypot(foot.x - LIMESTONE_ARCH.x, foot.z - LIMESTONE_ARCH.z) > 2);
  }
  assert.ok(Math.hypot(LIMESTONE_ARCH.x - SHELF.x, LIMESTONE_ARCH.z - SHELF.z) > 12);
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
