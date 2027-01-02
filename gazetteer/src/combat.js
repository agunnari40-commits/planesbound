/** Combat and hazard timing. Pure functions so the level can be tested without WebGL. */

export const VITALITY_MAX = 5;
export const CHART_SECONDS = 1.35;
export const CHART_RADIUS = 2.45;
export const PLAYER_RADIUS = 0.42;
export const IFRAMES = 0.85;

export const STAFF = {
  range: 3.05,
  halfAngle: 0.95,
  cooldown: 0.48,
  activeStart: 0.06,
  activeEnd: 0.2,
  duration: 0.42,
};

export const WISP = {
  hp: 2,
  aggro: 11,
  leash: 15,
  stingRange: 1.55,
  windup: 0.5,
  damage: 1,
  speed: 3.55,
  respawn: 28,
  reviveClearance: 12,
  reel: 0.28,
  stingWait: 1.25,
  knock: 9,
  wanderSpeed: 1.15,
  returnSpeed: 2.4,
};

export const VENT = {
  radius: 2.25,
  damage: 2,
  cycle: 4.8,
  warnAt: 3.05,
  burstAt: 3.95,
};

export function swingHits(px, pz, fx, fz, tx, tz, range = STAFF.range, halfAngle = STAFF.halfAngle) {
  const dx = tx - px;
  const dz = tz - pz;
  const dist = Math.hypot(dx, dz);
  if (dist > range || dist < 0.001) return false;
  const dot = (dx / dist) * fx + (dz / dist) * fz;
  return dot >= Math.cos(halfAngle);
}

export function facingFromYaw(yaw) {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
}

export function ventState(time, offset, spec = VENT) {
  const cycle = spec.cycle;
  const shifted = time + offset;
  const cycleId = Math.floor(shifted / cycle);
  const t = ((shifted % cycle) + cycle) % cycle;
  if (t < spec.warnAt) return { stage: 'idle', k: 0, cycleId, t };
  if (t < spec.burstAt) {
    return { stage: 'warn', k: (t - spec.warnAt) / (spec.burstAt - spec.warnAt), cycleId, t };
  }
  return { stage: 'burst', k: (t - spec.burstAt) / (cycle - spec.burstAt), cycleId, t };
}

export function shortestAngle(current, target) {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
