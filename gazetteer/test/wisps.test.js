import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { WISP } from '../src/combat.js';
import {
  LANDING,
  SPAWN,
  STAIR,
  WHITE_ROOM,
  WISPS,
  heightAt,
  insideWhiteRoom,
  stairFloorAt,
} from '../src/level.js';
import {
  createWispState,
  playerOnProtectedDeck,
  reviveWisp,
  separateWisps,
  stepWisp,
  strikeWisp,
  wispCanStand,
  wispSeesPlayer,
} from '../src/wisps.js';

const idlePlayer = { x: 40, z: 40, health: 5 };

function homeWisp(id = 'landing') {
  const home = WISPS.find((item) => item.id === id) ?? WISPS[0];
  return createWispState(home, 0);
}

test('every brine wisp home is standable and stays off the white-room spawn', () => {
  assert.ok(WISPS.length >= 6);
  assert.equal(WISPS[0].id, 'landing');
  for (const home of WISPS) {
    assert.equal(wispCanStand(home.x, home.z), true, `${home.id} cannot stand`);
    assert.ok(heightAt(home.x, home.z) > 0.3, `${home.id} is over water`);
    const dSpawn = Math.hypot(home.x - SPAWN.x, home.z - SPAWN.z);
    assert.ok(dSpawn > 15, `${home.id} too close to spawn (${dSpawn.toFixed(1)})`);
    assert.equal(insideWhiteRoom(home.x, home.z, WHITE_ROOM.floor), false);
  }
  const landing = WISPS.find((item) => item.id === 'landing');
  const fromFoot = Math.hypot(landing.x - LANDING.x, landing.z - LANDING.z);
  assert.ok(fromFoot > WISP.aggro, 'landing wisp should wait until the surveyor walks toward it');
  assert.ok(fromFoot < 16, 'landing wisp should be the first encounter after the stair');
});

test('wisps refuse the white room, the stair, and the water', () => {
  assert.equal(wispCanStand(SPAWN.x, SPAWN.z), false);
  assert.equal(wispCanStand(0, 8), false);
  assert.equal(wispCanStand(90, 90), false);
  const wisp = homeWisp();
  wisp.x = LANDING.x;
  wisp.z = LANDING.z;
  stepWisp(wisp, 0.2, { x: SPAWN.x, z: SPAWN.z, health: 5 }, 1, true);
  assert.equal(wispCanStand(wisp.x, wisp.z), true);
  assert.ok(Math.hypot(wisp.x - WHITE_ROOM.x, wisp.z - WHITE_ROOM.z) > 4);
  assert.notEqual(`${wisp.x},${wisp.z}`, `${SPAWN.x},${SPAWN.z}`);
});

test('wisps ignore a surveyor still in the white room or on the north stair', () => {
  const wisp = homeWisp();
  const room = { x: SPAWN.x, z: SPAWN.z, y: WHITE_ROOM.floor, health: 5 };
  assert.equal(playerOnProtectedDeck(room), true);
  assert.equal(wispSeesPlayer(wisp, room, true), false);

  const stairZ = (STAIR.zTop + STAIR.zBottom) / 2;
  const stairY = stairFloorAt(STAIR.x, stairZ);
  const onStair = { x: STAIR.x, z: stairZ, y: stairY, health: 5 };
  assert.ok(stairY > heightAt(STAIR.x, stairZ) + 1.15);
  assert.equal(playerOnProtectedDeck(onStair), true);
  wisp.x = STAIR.x + 2.3;
  wisp.z = stairZ;
  wisp.homeX = wisp.x;
  wisp.homeZ = wisp.z;
  wisp.stingWait = 0;
  assert.equal(wispSeesPlayer(wisp, onStair, true), false);
  const stairStep = stepWisp(wisp, 0.2, onStair, 1, true);
  assert.equal(stairStep.aggro, false);
  assert.equal(stairStep.sting, null);
  assert.equal(wisp.state, 'wander');

  const lowerZ = STAIR.zBottom + 1.2;
  const lowerY = stairFloorAt(STAIR.x, lowerZ);
  const lowerStep = { x: STAIR.x, z: lowerZ, y: lowerY, health: 5 };
  assert.ok(lowerY - heightAt(STAIR.x, lowerZ) < 1.15, 'fixture should be a lower step near the foot');
  assert.equal(playerOnProtectedDeck(lowerStep), true);
  const foot = homeWisp();
  foot.x = STAIR.x + 2.3;
  foot.z = lowerZ;
  foot.homeX = foot.x;
  foot.homeZ = foot.z;
  foot.stingWait = 0;
  assert.equal(wispSeesPlayer(foot, lowerStep, true), false);
  const lowerHit = stepWisp(foot, 0.6, lowerStep, 2, true);
  assert.equal(lowerHit.aggro, false);
  assert.equal(lowerHit.sting, null);

  const footY = heightAt(LANDING.x, LANDING.z);
  const offStair = { x: LANDING.x, z: LANDING.z - 0.8, y: footY, health: 5 };
  assert.equal(stairFloorAt(offStair.x, offStair.z), null);
  assert.equal(playerOnProtectedDeck(offStair), false);
  const landing = homeWisp();
  const nearLanding = { x: landing.homeX + 3, z: landing.homeZ, y: heightAt(landing.homeX + 3, landing.homeZ), health: 5 };
  assert.equal(playerOnProtectedDeck(nearLanding), false);
  assert.equal(wispSeesPlayer(landing, nearLanding, true), true);

  const underZ = STAIR.zBottom + 1.2;
  const underGround = {
    x: STAIR.x,
    z: underZ,
    y: heightAt(STAIR.x, underZ),
    health: 5,
  };
  assert.ok(stairFloorAt(underGround.x, underGround.z) != null);
  assert.ok(stairFloorAt(underGround.x, underGround.z) - underGround.y < 1.2);
  assert.ok(stairFloorAt(underGround.x, underGround.z) - underGround.y > 0.3);
  assert.equal(playerOnProtectedDeck(underGround), false);
  const underWisp = homeWisp();
  underWisp.x = underGround.x + 2.3;
  underWisp.z = underGround.z;
  underWisp.homeX = underWisp.x;
  underWisp.homeZ = underWisp.z;
  assert.equal(wispSeesPlayer(underWisp, underGround, true), true);
});

test('a nearby surveyor draws aggro, a distant one does not', () => {
  const wisp = homeWisp();
  const near = { x: wisp.homeX + 4, z: wisp.homeZ, health: 5 };
  const far = { x: wisp.homeX + 40, z: wisp.homeZ, health: 5 };
  assert.equal(wispSeesPlayer(wisp, near, true), true);
  assert.equal(wispSeesPlayer(wisp, far, true), false);
  assert.equal(wispSeesPlayer(wisp, near, false), false);
  const chase = stepWisp(wisp, 0.16, near, 1, true);
  assert.equal(chase.aggro, true);
  assert.equal(wisp.state, 'chase');
  const wander = homeWisp();
  const idle = stepWisp(wander, 0.16, far, 1, true);
  assert.equal(idle.aggro, false);
  assert.equal(wander.state, 'wander');
});

test('a wisp winds up, then stings, and the windup can be escaped', () => {
  const wisp = homeWisp();
  wisp.stingWait = 0;
  const close = { x: wisp.x + 0.8, z: wisp.z, health: 5 };
  const start = stepWisp(wisp, 0.05, close, 1, true);
  assert.equal(start.sting, null);
  assert.equal(wisp.state, 'windup');
  let stung = null;
  for (let t = 0; t < 0.6; t += 0.05) {
    const event = stepWisp(wisp, 0.05, close, 1 + t, true);
    if (event.sting) stung = event.sting;
  }
  assert.ok(stung, 'windup should finish in a sting');
  assert.equal(stung.amount, WISP.damage);
  assert.equal(stung.cause, 'wisp');
  assert.equal(wisp.state, 'chase');

  const escaped = homeWisp();
  escaped.stingWait = 0;
  stepWisp(escaped, 0.05, close, 2, true);
  assert.equal(escaped.state, 'windup');
  const away = { x: escaped.x + 4, z: escaped.z, health: 5 };
  const leave = stepWisp(escaped, 0.2, away, 2.2, true);
  assert.equal(leave.sting, null);
  assert.equal(escaped.state, 'chase');
});

test('two staff strikes disperse a wisp, and a reel ignores the next blow', () => {
  const wisp = homeWisp();
  wisp.hitFromX = wisp.x - 1;
  wisp.hitFromZ = wisp.z;
  wisp.time = 4;
  const first = strikeWisp(wisp);
  assert.equal(first.hit, true);
  assert.equal(first.dispersed, false);
  assert.equal(wisp.hp, 1);
  assert.equal(wisp.state, 'reeling');
  const ignored = strikeWisp(wisp);
  assert.equal(ignored.hit, false);
  assert.equal(wisp.hp, 1);
  wisp.state = 'chase';
  const second = strikeWisp(wisp);
  assert.equal(second.dispersed, true);
  assert.equal(wisp.dead, true);
  assert.equal(wisp.hp, 0);
  const after = stepWisp(wisp, 0.1, idlePlayer, 4.1, true);
  assert.equal(after.aggro, false);
  assert.equal(after.sting, null);
});

test('a dispersed wisp returns only after the wait and a clear home', () => {
  const wisp = homeWisp();
  wisp.time = 10;
  strikeWisp(wisp);
  wisp.state = 'chase';
  strikeWisp(wisp);
  assert.equal(wisp.dead, true);
  const stillGone = stepWisp(wisp, 0.1, idlePlayer, 10 + WISP.respawn - 0.2, true);
  assert.equal(wisp.dead, true);
  assert.equal(stillGone.aggro, false);
  const camper = { x: wisp.homeX, z: wisp.homeZ, health: 5 };
  stepWisp(wisp, 0.1, camper, 10 + WISP.respawn + 0.1, true);
  assert.equal(wisp.dead, true, 'revive waits until the surveyor leaves the home');
  stepWisp(wisp, 0.1, idlePlayer, 10 + WISP.respawn + 0.2, true);
  assert.equal(wisp.dead, false);
  assert.equal(wisp.hp, WISP.hp);
  assert.equal(wisp.x, wisp.homeX);
  assert.equal(wisp.z, wisp.homeZ);
  reviveWisp(wisp);
  assert.equal(wisp.state, 'wander');
});

test('wisps separate when they overlap and stay on standable ground', () => {
  const a = homeWisp('landing');
  const b = homeWisp('stair');
  b.x = a.x + 0.3;
  b.z = a.z;
  separateWisps(a, b);
  assert.ok(Math.hypot(b.x - a.x, b.z - a.z) > 0.3);
  assert.equal(wispCanStand(a.x, a.z), true);
  assert.equal(wispCanStand(b.x, b.z), true);
});

test('the white-room ceiling slab casts sun shadows', () => {
  const src = readFileSync(new URL('../src/world.js', import.meta.url), 'utf8');
  assert.match(src, /ceilingSlab\.receiveShadow = true/);
  assert.match(src, /ceilingSlab\.castShadow = true/);
});
