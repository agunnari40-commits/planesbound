/** Brine-wisp simulation. No rendering — hazards and the tests share this. */

import { WISP } from './combat.js';
import {
  MIN_WALK_Y,
  PLAY_RADIUS,
  STAIR,
  WHITE_ROOM,
  heightAt,
  insideWhiteRoom,
  stairFloorAt,
} from './level.js';

export function wispCanStand(x, z) {
  if (Math.hypot(x, z) > PLAY_RADIUS - 1) return false;
  if (heightAt(x, z) < MIN_WALK_Y) return false;
  if (insideWhiteRoomFootprint(x, z)) return false;
  if (onWhiteStair(x, z)) return false;
  return true;
}

export function insideWhiteRoomFootprint(x, z) {
  return Math.abs(x - WHITE_ROOM.x) < WHITE_ROOM.halfX + 1.2
    && Math.abs(z - WHITE_ROOM.z) < WHITE_ROOM.halfZ + 1.2;
}

export function onWhiteStair(x, z) {
  return Math.abs(x - STAIR.x) < STAIR.halfWidth + 0.8
    && z <= STAIR.zTop + 0.4
    && z >= STAIR.zBottom - 0.4;
}

export function createWispState(home, index = 0) {
  return {
    id: home.id,
    homeX: home.x,
    homeZ: home.z,
    x: home.x,
    z: home.z,
    y: heightAt(home.x, home.z) + 1.3,
    hp: WISP.hp,
    dead: false,
    respawnAt: 0,
    state: 'wander',
    stateT: 0,
    stingWait: 0,
    wanderT: index,
    wx: home.x,
    wz: home.z,
    kx: 0,
    kz: 0,
    phase: index * 1.7,
    time: 0,
    rng: (index + 1) * 9973 + 17,
    hitFromX: home.x,
    hitFromZ: home.z,
  };
}

export function reviveWisp(wisp) {
  wisp.dead = false;
  wisp.hp = WISP.hp;
  wisp.x = wisp.homeX;
  wisp.z = wisp.homeZ;
  wisp.y = heightAt(wisp.x, wisp.z) + 1.28;
  wisp.state = 'wander';
  wisp.stateT = 0;
  wisp.stingWait = 0.4;
  wisp.kx = 0;
  wisp.kz = 0;
}

export function strikeWisp(wisp) {
  if (wisp.dead || wisp.state === 'reeling') return { hit: false, dispersed: false };
  wisp.hp -= 1;
  wisp.state = 'reeling';
  wisp.stateT = WISP.reel;
  const awayX = wisp.x - (wisp.hitFromX ?? wisp.x);
  const awayZ = wisp.z - (wisp.hitFromZ ?? wisp.z);
  const len = Math.hypot(awayX, awayZ) || 1;
  wisp.kx = (awayX / len) * WISP.knock;
  wisp.kz = (awayZ / len) * WISP.knock;
  let dispersed = false;
  if (wisp.hp <= 0) {
    wisp.dead = true;
    wisp.respawnAt = wisp.time + WISP.respawn;
    dispersed = true;
  }
  return { hit: true, dispersed, x: wisp.x, y: wisp.y, z: wisp.z };
}

/** White room and the north stair stay safe. The stair foot meets the beastlands. */
export function playerOnProtectedDeck(player) {
  const y = player.y;
  if (typeof y !== 'number') return false;
  if (insideWhiteRoom(player.x, player.z, y)) return true;
  const tread = stairFloorAt(player.x, player.z);
  if (tread == null) return false;
  if (Math.abs(y - tread) > 1.2) return false;
  return y > heightAt(player.x, player.z) + 1.15;
}

export function wispSeesPlayer(wisp, player, active) {
  if (!active || wisp.dead || player.health <= 0) return false;
  if (playerOnProtectedDeck(player)) return false;
  const dist = Math.hypot(player.x - wisp.x, player.z - wisp.z);
  const playerHome = Math.hypot(player.x - wisp.homeX, player.z - wisp.homeZ);
  return dist < WISP.aggro && playerHome < WISP.leash + 1;
}

export function stepWisp(wisp, dt, player, time, active) {
  wisp.time = time;
  const result = { aggro: false, sting: null };
  if (wisp.dead) {
    if (time >= wisp.respawnAt) {
      const away = Math.hypot(player.x - wisp.homeX, player.z - wisp.homeZ);
      if (away > WISP.reviveClearance) reviveWisp(wisp);
    }
    return result;
  }

  const dx = player.x - wisp.x;
  const dz = player.z - wisp.z;
  const dist = Math.hypot(dx, dz) || 0.001;
  const sees = wispSeesPlayer(wisp, player, active);

  if (wisp.state === 'reeling') {
    wisp.stateT -= dt;
    tryMove(wisp, wisp.kx * dt, wisp.kz * dt);
    wisp.kx *= Math.exp(-7 * dt);
    wisp.kz *= Math.exp(-7 * dt);
    if (wisp.stateT <= 0) wisp.state = sees ? 'chase' : 'wander';
  } else if (sees) {
    result.aggro = true;
    wisp.stingWait = Math.max(0, wisp.stingWait - dt);
    if (dist < WISP.stingRange && wisp.stingWait <= 0) {
      if (wisp.state !== 'windup') {
        wisp.state = 'windup';
        wisp.stateT = WISP.windup;
      }
      wisp.stateT -= dt;
      if (wisp.stateT <= 0) {
        wisp.state = 'chase';
        wisp.stingWait = WISP.stingWait;
        result.sting = {
          amount: WISP.damage,
          cause: 'wisp',
          knockX: (dx / dist) * 7,
          knockZ: (dz / dist) * 7,
        };
      }
    } else {
      wisp.state = 'chase';
      moveToward(wisp, player.x, player.z, WISP.speed, dt);
    }
  } else {
    wisp.state = 'wander';
    wisp.wanderT -= dt;
    if (wisp.wanderT <= 0) {
      const ang = nextRand(wisp) * Math.PI * 2;
      const rad = 1.2 + nextRand(wisp) * 3.2;
      wisp.wx = wisp.homeX + Math.cos(ang) * rad;
      wisp.wz = wisp.homeZ + Math.sin(ang) * rad;
      wisp.wanderT = 2 + nextRand(wisp) * 2.4;
    }
    const homeD = Math.hypot(wisp.x - wisp.homeX, wisp.z - wisp.homeZ);
    if (homeD > WISP.leash * 0.8) moveToward(wisp, wisp.homeX, wisp.homeZ, WISP.returnSpeed, dt);
    else moveToward(wisp, wisp.wx, wisp.wz, WISP.wanderSpeed, dt);
  }

  if (!wispCanStand(wisp.x, wisp.z)) {
    wisp.x = wisp.homeX;
    wisp.z = wisp.homeZ;
  }
  wisp.y = heightAt(wisp.x, wisp.z) + 1.28 + Math.sin(time * 2.1 + wisp.phase) * 0.16;
  return result;
}

export function separateWisps(a, b) {
  if (a.dead || b.dead) return;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const d = Math.hypot(dx, dz);
  if (d > 1.4 || d < 0.001) return;
  const push = (1.4 - d) * 0.15;
  tryMove(a, (-dx / d) * push, (-dz / d) * push);
  tryMove(b, (dx / d) * push, (dz / d) * push);
}

function tryMove(wisp, dx, dz) {
  const nx = wisp.x + dx;
  const nz = wisp.z + dz;
  if (!wispCanStand(nx, nz)) return;
  wisp.x = nx;
  wisp.z = nz;
}

function moveToward(wisp, tx, tz, speed, dt) {
  const dx = tx - wisp.x;
  const dz = tz - wisp.z;
  const len = Math.hypot(dx, dz);
  if (len < 0.12) return;
  tryMove(wisp, (dx / len) * speed * dt, (dz / len) * speed * dt);
}

function nextRand(wisp) {
  wisp.rng = (Math.imul(wisp.rng, 1664525) + 1013904223) >>> 0;
  return wisp.rng / 4294967296;
}
