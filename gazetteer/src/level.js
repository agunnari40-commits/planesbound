/** Isle of Vellum: terrain, places, and scatter. No rendering — the scene and the tests share this. */

import { CHART_RADIUS, PLAYER_RADIUS } from './combat.js';

export const WATER_Y = -0.48;
export const MIN_WALK_Y = 0.22;
export const MAX_STEP = 0.85;
export const PLAY_RADIUS = 74;

export const HUB = { x: 0, z: 14 };
export const FIRE = { x: 2.5, z: 14.8 };

/** Clean interior hung above the isle. The north wall opens onto the stair. */
export const WHITE_ROOM = {
  x: 0,
  z: 18,
  floor: 12,
  ceiling: 16.5,
  halfX: 5.6,
  halfZ: 6,
  wall: 0.32,
  doorHalf: 1.28,
  doorHeight: 2.9,
};

/** Straight flight through the north door, down into the wild. */
export const STAIR = {
  x: 0,
  halfWidth: 1.42,
  zTop: 12.32,
  zBottom: -3.4,
  yTop: WHITE_ROOM.floor,
};

export const LANDING = { x: STAIR.x, z: STAIR.zBottom };
export const SPAWN = { x: 0, z: 19.4, y: WHITE_ROOM.floor };

export const WHITE_SITE = {
  id: 'white-room',
  name: 'The White Room',
  epithet: 'A clean room above the beastlands. The north stair is the way down.',
  x: WHITE_ROOM.x,
  z: WHITE_ROOM.z,
  radius: 8,
};
export const ARCH = { x: 0, z: 30 };
export const POOL = { x: 30.5, z: -11.5, radius: 6.3 };
export const TOWER = { x: 5, z: -54 };
export const ORCHARD = { x: -44, z: -4 };

/** Stone shelf beside the orchard, off the path. The opening stays clear; only the piers block. */
export const SHELF = {
  x: -35,
  z: -11,
  yaw: Math.atan2(ORCHARD.x + 35, ORCHARD.z + 11),
  pierX: 2.3,
  pierR: 0.4,
};

/** Limestone stacks in the shallows. They stand where the surveyor cannot walk. */
export const COAST_STACKS = [
  { x: -58, z: -26, radius: 1.7, height: 3.6, seed: 2 },
  { x: -64, z: 10, radius: 2.1, height: 4.4, seed: 5 },
  { x: 48, z: -36, radius: 1.5, height: 3.2, seed: 9 },
  { x: 58, z: 8, radius: 1.9, height: 4.0, seed: 13 },
  { x: -20, z: 58, radius: 1.4, height: 2.8, seed: 17 },
];

/** A natural arch east of the spire path. The opening is clear; the feet block. */
export const LIMESTONE_ARCH = {
  x: 16,
  z: -30,
  yaw: Math.atan2(30, 16),
  half: 4.2,
  foot: 3.05,
  footR: 0.55,
};

export const PLINTHS = {
  orchard: {
    id: 'orchard',
    name: 'The Glass Orchard',
    epithet: 'Where the rain learned to keep its shape.',
    x: ORCHARD.x,
    z: ORCHARD.z,
    tint: 0x9fd8e6,
  },
  bell: {
    id: 'bell',
    name: 'The Drowned Bell',
    epithet: 'It still names a tide that no longer comes.',
    x: 21.5,
    z: -3.5,
    tint: 0xe0944a,
  },
  spire: {
    id: 'spire',
    name: 'The Meridian Spire',
    epithet: 'A needle left in the hem of the sky.',
    x: 5,
    z: -43.5,
    tint: 0xf4efe4,
  },
};

export const PLACES = [PLINTHS.orchard, PLINTHS.bell, PLINTHS.spire];

export const PATHS = [
  { id: 'orchard', a: HUB, b: PLINTHS.orchard, tint: 0x9fd8e6 },
  { id: 'bell', a: HUB, b: PLINTHS.bell, tint: 0xe0944a },
  { id: 'spire', a: HUB, b: PLINTHS.spire, tint: 0xf4efe4 },
  { id: 'arch', a: HUB, b: ARCH, tint: 0xcbb892 },
];

export const SITES = [
  {
    id: 'cairn',
    name: 'The Ink Cairn',
    epithet: 'A fire for the names you have not written.',
    x: FIRE.x,
    z: 15.4,
    radius: 8,
  },
  {
    id: 'salt-stair',
    name: 'The Salt Stair',
    epithet: 'Unfinished marks point the western route.',
    x: -20,
    z: 8,
    radius: 6.2,
  },
  {
    id: 'whisper',
    name: 'Whisper Shelf',
    epithet: 'The stone answers in a lower voice.',
    x: 13,
    z: 9,
    radius: 5.6,
  },
  {
    id: 'meridian-stair',
    name: 'The Meridian Stair',
    epithet: 'The climb is the first line of the entry.',
    x: 3.2,
    z: -16,
    radius: 6.4,
  },
  {
    id: 'orchard',
    name: PLINTHS.orchard.name,
    epithet: PLINTHS.orchard.epithet,
    x: PLINTHS.orchard.x,
    z: PLINTHS.orchard.z,
    radius: 11,
    chart: true,
  },
  {
    id: 'bell',
    name: PLINTHS.bell.name,
    epithet: PLINTHS.bell.epithet,
    x: 26,
    z: -8,
    radius: 11,
    chart: true,
  },
  {
    id: 'spire',
    name: PLINTHS.spire.name,
    epithet: PLINTHS.spire.epithet,
    x: 5,
    z: -49,
    radius: 12,
    chart: true,
  },
  {
    id: 'arch',
    name: 'The Departure Arch',
    epithet: 'Shut, until the ledger is honest.',
    openEpithet: 'The way is written. Step through.',
    x: ARCH.x,
    z: ARCH.z,
    radius: 5.4,
  },
  {
    id: 'beastlands',
    name: 'The Beastlands',
    epithet: 'The wild under the white room. The charted places stand in it.',
    x: 0,
    z: -6,
    radius: 120,
  },
];

export const COPY = {
  title: 'Gazetteer',
  subtitle: 'The Isle of Vellum',
  kicker: 'A lost page',
  letter:
    'The office is dissolved. The boat did not wait. What remains of the coast is this shard, and three places no ledger has ever held. Chart them. The arch keeps the way home only for a finished page.',
  objective: 'Chart the forgotten places',
  objectiveDone: 'Step through the Departure Arch',
  objectiveDoneDetail: 'The page is finished. The way home is open.',
  endingTitle: 'The page is written',
  endingBody:
    'Salt dries on the ink. The Isle of Vellum is no longer a blank — not in your ledger, and so not entirely in the world.',
  downed:
    'The brine takes the line you were drawing. Finished entries stay in the ledger. You wake in the white room.',
  archShut: 'The arch is shut. The ledger is unfinished.',
  archOpen: 'Step through.',
  chartHold: 'Hold to chart',
  charted: 'Already in the ledger.',
  sting: 'Stung',
  scald: 'Scalded',
  wispHint: 'Brine wisps keep unnamed ground. They wind up, then sting. Strike with the staff before the lunge lands.',
  ventHint: 'Salt vents breathe on a count. Step off the glow when it brightens.',
  healLabel: 'The cairn steadies you',
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function hash2(ix, iz) {
  let n = Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x, z) {
  const x0 = Math.floor(x);
  const z0 = Math.floor(z);
  const fx = smoothstep(0, 1, x - x0);
  const fz = smoothstep(0, 1, z - z0);
  const v00 = hash2(x0, z0);
  const v10 = hash2(x0 + 1, z0);
  const v01 = hash2(x0, z0 + 1);
  const v11 = hash2(x0 + 1, z0 + 1);
  return lerp(lerp(v00, v10, fx), lerp(v01, v11, fx), fz);
}

function fbm(x, z) {
  let sum = 0;
  let amp = 1;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < 4; i += 1) {
    sum += valueNoise(x * freq, z * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.07;
  }
  return sum / norm;
}

export function distToSegment(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const apx = px - ax;
  const apz = pz - az;
  const ab2 = abx * abx + abz * abz;
  let t = ab2 > 0 ? (apx * abx + apz * abz) / ab2 : 0;
  t = Math.max(0, Math.min(1, t));
  const dx = ax + abx * t - px;
  const dz = az + abz * t - pz;
  return { d: Math.hypot(dx, dz), t, x: ax + abx * t, z: az + abz * t };
}

export function pointOnPath(a, b, t) {
  return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t) };
}

export function sideOfPath(a, b, t, side) {
  const p = pointOnPath(a, b, t);
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dz) || 1;
  const rx = -dz / len;
  const rz = dx / len;
  return { x: p.x + rx * side, z: p.z + rz * side };
}

function blendDisc(h, x, z, cx, cz, radius, target) {
  const d = Math.hypot(x - cx, z - cz);
  if (d >= radius) return h;
  const k = 1 - smoothstep(radius * 0.42, radius, d);
  return lerp(h, target, k * 0.97);
}

function blendCorridor(h, x, z, a, b, width, targetAt) {
  const hit = distToSegment(x, z, a.x, a.z, b.x, b.z);
  if (hit.d >= width) return h;
  const k = 1 - smoothstep(width * 0.78, width, hit.d);
  return lerp(h, targetAt(hit.t), k * 0.97);
}

function spireTarget(t) {
  return lerp(1.22, 2.65, smoothstep(0, 1, t));
}

export function field(x, z) {
  return fbm(x * 0.08 + 4, z * 0.08 - 3);
}

export function heightAt(x, z) {
  let h = (fbm(x * 0.032, z * 0.032) - 0.5) * 3.4;
  h += (fbm(x * 0.085 + 18, z * 0.085 - 6) - 0.5) * 1.05;

  const edge = Math.hypot(x * 0.94, z * 0.9);
  const shore = smoothstep(64, 92, edge);
  h = lerp(h, -3.4, shore);

  h = blendDisc(h, x, z, 0, 15.2, 10, 1.22);
  h = blendDisc(h, x, z, ARCH.x, ARCH.z, 7.2, 1.18);
  h = blendDisc(h, x, z, PLINTHS.orchard.x, PLINTHS.orchard.z, 8.5, 1.55);
  h = blendDisc(h, x, z, PLINTHS.bell.x, PLINTHS.bell.z, 6.5, 1.12);
  h = blendDisc(h, x, z, PLINTHS.spire.x, PLINTHS.spire.z, 6.8, 2.65);

  h = blendCorridor(h, x, z, HUB, PLINTHS.orchard, 13, (t) => lerp(1.22, 1.55, t));
  h = blendCorridor(h, x, z, HUB, PLINTHS.bell, 13, (t) => lerp(1.22, 1.12, t));
  h = blendCorridor(h, x, z, HUB, PLINTHS.spire, 13.5, spireTarget);
  h = blendCorridor(h, x, z, HUB, ARCH, 10, () => 1.2);

  const bd = Math.hypot(x - POOL.x, z - POOL.z);
  if (bd < POOL.radius + 2.2) {
    const k = 1 - smoothstep(POOL.radius - 1.4, POOL.radius + 1.6, bd);
    h = lerp(h, -1.42, k);
  }

  const td = Math.hypot(x - TOWER.x, z - TOWER.z);
  if (td < 8) {
    const k = 1 - smoothstep(2, 8, td);
    h += k * 3.1;
  }

  return h;
}

export function pathDistance(x, z) {
  let best = Infinity;
  for (const path of PATHS) {
    best = Math.min(best, distToSegment(x, z, path.a.x, path.a.z, path.b.x, path.b.z).d);
  }
  return best;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function farFromImportant(x, z, gap) {
  const pins = [SPAWN, FIRE, ARCH, HUB, LANDING, ...PLACES, TOWER, POOL];
  const span = STAIR.zTop - STAIR.zBottom;
  for (let i = 0; i <= 6; i += 1) {
    pins.push({ x: STAIR.x, z: STAIR.zTop - (span * i) / 6 });
  }
  for (const pin of pins) {
    if (Math.hypot(x - pin.x, z - pin.z) < gap) return false;
  }
  return true;
}

function scatter(seed) {
  const rng = mulberry32(seed);
  const rocks = [];
  const snags = [];
  const grasses = [];
  const shards = [];
  let guard = 0;
  while (rocks.length < 42 && guard < 5000) {
    guard += 1;
    const x = (rng() * 2 - 1) * 58;
    const z = (rng() * 2 - 1) * 60;
    const s = 0.45 + rng() * 1.25;
    if (pathDistance(x, z) < 3.3 + s) continue;
    if (!farFromImportant(x, z, 5.2)) continue;
    const y = heightAt(x, z);
    if (y < 0.45 || y > 4.2) continue;
    rocks.push({
      x,
      z,
      y,
      s,
      rot: rng() * Math.PI * 2,
      tilt: rng() * 0.4,
      variant: Math.floor(rng() * 3),
      r: s * 0.72,
    });
  }
  guard = 0;
  while (snags.length < 8 && guard < 2000) {
    guard += 1;
    const x = (rng() * 2 - 1) * 52;
    const z = (rng() * 2 - 1) * 54;
    if (pathDistance(x, z) < 4.2) continue;
    if (!farFromImportant(x, z, 7)) continue;
    const y = heightAt(x, z);
    if (y < 0.5) continue;
    snags.push({ x, z, y, rot: rng() * 6, h: 2.2 + rng() * 2.4, r: 0.28 });
  }
  for (let i = 0; i < 460; i += 1) {
    const x = (rng() * 2 - 1) * 60;
    const z = (rng() * 2 - 1) * 62;
    const y = heightAt(x, z);
    if (y < 0.35 || y > 3.4) continue;
    if (Math.hypot(x - POOL.x, z - POOL.z) < POOL.radius + 1) continue;
    grasses.push({
      x,
      z,
      y,
      rot: rng() * Math.PI,
      h: 0.35 + rng() * 0.55,
      w: 0.08 + rng() * 0.08,
      shade: rng(),
    });
  }
  for (let i = 0; i < 26; i += 1) {
    const ang = rng() * Math.PI * 2;
    const rad = 3.4 + rng() * 6.5;
    const x = ORCHARD.x + Math.cos(ang) * rad;
    const z = ORCHARD.z + Math.sin(ang) * rad;
    if (Math.hypot(x - PLINTHS.orchard.x, z - PLINTHS.orchard.z) < 2.3) continue;
    shards.push({
      x,
      z,
      y: heightAt(x, z),
      s: 0.25 + rng() * 0.7,
      rot: rng() * 6,
    });
  }
  return { rocks, snags, grasses, shards };
}

export const PROPS = scatter(11);

export function waymarks() {
  const marks = [];
  for (const path of PATHS) {
    if (path.id === 'arch') continue;
    for (const t of [0.12, 0.4, 0.68]) {
      const p = sideOfPath(path.a, path.b, t, 2.15);
      const y = heightAt(p.x, p.z);
      if (y < MIN_WALK_Y) continue;
      marks.push({ ...p, y, tint: path.tint, id: path.id });
    }
  }
  return marks;
}

export const WAYMARKS = waymarks();

const orchardPath = PATHS[0];
const bellPath = PATHS[1];
const spirePath = PATHS[2];

export const VENTS = [
  { id: 'orchard-side', ...sideOfPath(orchardPath.a, orchardPath.b, 0.46, 4.7), offset: 0.4, gate: false },
  { id: 'bell-side', ...sideOfPath(bellPath.a, bellPath.b, 0.7, -4.8), offset: 1.8, gate: false },
  { id: 'stair-gate', ...pointOnPath(spirePath.a, spirePath.b, 0.5), offset: 0.9, gate: true },
  { id: 'stair-side', ...sideOfPath(spirePath.a, spirePath.b, 0.74, 4.9), offset: 2.6, gate: false },
];

export const WISPS = [
  { id: 'landing', x: -8, z: -13.5, offset: 0.4 },
  { id: 'orchard', x: -38.2, z: 0.8, offset: 0.2 },
  { id: 'bell', x: 15.6, z: 1.6, offset: 1.1 },
  { id: 'salt', x: -23.5, z: 6.4, offset: 0.6 },
  { id: 'stair', x: 7.4, z: -21.2, offset: 1.7 },
  { id: 'spire', x: 9.2, z: -36.5, offset: 2.3 },
];

function scatterStrata() {
  const rng = mulberry32(41);
  const spurs = [];
  let guard = 0;
  while (spurs.length < 9 && guard < 6000) {
    guard += 1;
    const x = (rng() * 2 - 1) * 56;
    const z = (rng() * 2 - 1) * 56;
    if (Math.hypot(x, z) > 60) continue;
    const y = heightAt(x, z);
    if (y < 0.85 || y > 3.5) continue;
    if (pathDistance(x, z) < 6.4) continue;
    if (!farFromImportant(x, z, 6.5)) continue;
    if (Math.hypot(x - SHELF.x, z - SHELF.z) < 8) continue;
    if (Math.hypot(x - LIMESTONE_ARCH.x, z - LIMESTONE_ARCH.z) < 7) continue;
    if (Math.abs(x - WHITE_ROOM.x) < WHITE_ROOM.halfX + 2 && Math.abs(z - WHITE_ROOM.z) < WHITE_ROOM.halfZ + 2) continue;
    const slope = Math.hypot(
      heightAt(x + 1.2, z) - heightAt(x - 1.2, z),
      heightAt(x, z + 1.2) - heightAt(x, z - 1.2),
    );
    if (slope < 0.55) continue;
    let crowded = false;
    for (const wisp of WISPS) {
      if (Math.hypot(x - wisp.x, z - wisp.z) < 6.5) crowded = true;
    }
    for (const vent of VENTS) {
      if (Math.hypot(x - vent.x, z - vent.z) < 8) crowded = true;
    }
    if (crowded) continue;
    let close = false;
    for (const spur of spurs) {
      if (Math.hypot(x - spur.x, z - spur.z) < 5) close = true;
    }
    if (close) continue;
    const s = 0.72 + rng() * 0.55;
    const dx = heightAt(x + 1.4, z) - heightAt(x - 1.4, z);
    const dz = heightAt(x, z + 1.4) - heightAt(x, z - 1.4);
    spurs.push({
      x,
      z,
      y,
      s,
      yaw: Math.atan2(-dz, dx) + (rng() - 0.5) * 0.4,
      tilt: 0.08 + rng() * 0.12,
      variant: Math.floor(rng() * 3),
      r: s * 0.85,
    });
  }
  return spurs;
}

export const STRATA = scatterStrata();

export function archFeet() {
  const { yaw, foot, footR, x, z } = LIMESTONE_ARCH;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [-1, 1].map((side) => {
    const lz = side * foot;
    return { x: x + lz * s, z: z + lz * c, r: footR };
  });
}

export function shelfPiers() {
  const c = Math.cos(SHELF.yaw);
  const s = Math.sin(SHELF.yaw);
  const blocks = [];
  for (const side of [-1, 1]) {
    const lx = side * SHELF.pierX;
    for (const lz of [-0.42, 0, 0.42]) {
      blocks.push({
        x: SHELF.x + lx * c + lz * s,
        z: SHELF.z - lx * s + lz * c,
        r: SHELF.pierR,
      });
    }
  }
  return blocks;
}

export function staticColliders() {
  return [
    { x: PLINTHS.orchard.x, z: PLINTHS.orchard.z, r: 0.7 },
    { x: PLINTHS.bell.x, z: PLINTHS.bell.z, r: 0.7 },
    { x: PLINTHS.spire.x, z: PLINTHS.spire.z, r: 0.7 },
    { x: ARCH.x - 2.2, z: ARCH.z, r: 0.75 },
    { x: ARCH.x + 2.2, z: ARCH.z, r: 0.75 },
    { x: TOWER.x, z: TOWER.z, r: 1.2 },
    ...shelfPiers(),
    ...archFeet(),
  ];
}

export function colliders() {
  return [
    ...staticColliders(),
    ...PROPS.rocks.map((rock) => ({ x: rock.x, z: rock.z, r: rock.r })),
    ...PROPS.snags.map((snag) => ({ x: snag.x, z: snag.z, r: snag.r })),
    ...STRATA.map((spur) => ({ x: spur.x, z: spur.z, r: spur.r })),
  ];
}

const COLLIDERS = colliders();

export function overlapsCollider(x, z, extra = COLLIDERS) {
  for (const block of extra) {
    const reach = block.r + PLAYER_RADIUS;
    const dx = x - block.x;
    const dz = z - block.z;
    if (dx * dx + dz * dz < reach * reach) return true;
  }
  return false;
}

export function movementAllowed(nx, nz, fromX, fromZ, extra = COLLIDERS) {
  if (Math.hypot(nx, nz) > PLAY_RADIUS) return false;
  const nextH = heightAt(nx, nz);
  if (nextH < MIN_WALK_Y) return false;
  if (nextH - heightAt(fromX, fromZ) > MAX_STEP) return false;
  if (overlapsCollider(nx, nz, extra)) return false;
  return true;
}

export function nearestPlinth(x, z) {
  let best = null;
  let bestD = Infinity;
  for (const place of PLACES) {
    const d = Math.hypot(x - place.x, z - place.z);
    if (d < bestD) {
      best = place;
      bestD = d;
    }
  }
  return { place: best, distance: bestD };
}

export function roomInner() {
  const { x, z, halfX, halfZ, wall } = WHITE_ROOM;
  return {
    minX: x - halfX + wall,
    maxX: x + halfX - wall,
    minZ: z - halfZ + wall,
    maxZ: z + halfZ - wall,
  };
}

export function roomFloorAt(x, z) {
  const inner = roomInner();
  if (x < inner.minX || x > inner.maxX || z < inner.minZ || z > inner.maxZ) return null;
  return WHITE_ROOM.floor;
}

export function insideWhiteRoom(x, z, y) {
  if (Math.abs(y - WHITE_ROOM.floor) > 1.2) return false;
  return roomFloorAt(x, z) != null;
}

export function stairBottomY() {
  return heightAt(STAIR.x, STAIR.zBottom);
}

export function stairFloorAt(x, z) {
  if (Math.abs(x - STAIR.x) > STAIR.halfWidth) return null;
  if (z > STAIR.zTop + 0.02 || z < STAIR.zBottom) return null;
  const span = STAIR.zTop - STAIR.zBottom;
  const t = span > 0 ? (STAIR.zTop - z) / span : 0;
  return STAIR.yTop + (stairBottomY() - STAIR.yTop) * t;
}

export function isWalkable(x, z) {
  if (Math.hypot(x, z) > PLAY_RADIUS) return false;
  return heightAt(x, z) >= MIN_WALK_Y;
}

/** Where a fall lands. Unwalkable air is steered onto the stair's foot. */
export function safeGround(x, z) {
  if (isWalkable(x, z)) return { x, z, y: heightAt(x, z) };
  return { x: LANDING.x, z: LANDING.z, y: heightAt(LANDING.x, LANDING.z) };
}

/** A ground landing the surveyor can still walk away from. */
export function clearLanding(x, z) {
  if (isWalkable(x, z) && !overlapsCollider(x, z)) return { x, z, y: heightAt(x, z) };
  for (let ring = 1; ring <= 10; ring += 1) {
    const radius = ring * 0.65;
    for (let step = 0; step < 10; step += 1) {
      const ang = (step / 10) * Math.PI * 2;
      const nx = x + Math.cos(ang) * radius;
      const nz = z + Math.sin(ang) * radius;
      if (isWalkable(nx, nz) && !overlapsCollider(nx, nz)) return { x: nx, z: nz, y: heightAt(nx, nz) };
    }
  }
  return { x: LANDING.x, z: LANDING.z, y: heightAt(LANDING.x, LANDING.z) };
}

/** Highest deck under a point: ground, stair, or the white-room floor. */
export function deckTop(x, z) {
  let top = heightAt(x, z);
  const stair = stairFloorAt(x, z);
  if (stair != null) top = Math.max(top, stair);
  const room = roomFloorAt(x, z);
  if (room != null) top = Math.max(top, room);
  return top;
}

function stairPlaneY(z) {
  const span = STAIR.zTop - STAIR.zBottom;
  if (span <= 0) return STAIR.yTop;
  const slope = (stairBottomY() - STAIR.yTop) / span;
  return STAIR.yTop + slope * (STAIR.zTop - z);
}

/** Fraction along the look-to-camera segment where it meets the stair plane, if it does. */
function stairPlaneHit(x0, y0, z0, x1, y1, z1) {
  const span = STAIR.zTop - STAIR.zBottom;
  if (span <= 0) return null;
  const slope = (stairBottomY() - STAIR.yTop) / span;
  const dy = y1 - y0;
  const dz = z1 - z0;
  const denom = dy + slope * dz;
  if (Math.abs(denom) < 1e-6) return null;
  const t = (STAIR.yTop + slope * (STAIR.zTop - z0) - y0) / denom;
  if (t <= 0.001 || t >= 0.999) return null;
  const x = x0 + (x1 - x0) * t;
  const z = z0 + dz * t;
  if (Math.abs(x - STAIR.x) > STAIR.halfWidth) return null;
  if (z < STAIR.zBottom - 0.02 || z > STAIR.zTop + 0.02) return null;
  return t;
}

/** Fraction where the segment crosses the white-room floor, if it does. */
function roomFloorHit(x0, y0, z0, x1, y1, z1) {
  const dy = y1 - y0;
  if (Math.abs(dy) < 1e-6) return null;
  const t = (WHITE_ROOM.floor - y0) / dy;
  if (t <= 0.02 || t >= 0.998) return null;
  const x = x0 + (x1 - x0) * t;
  const z = z0 + (z1 - z0) * t;
  if (roomFloorAt(x, z) == null) return null;
  return t;
}

const ABOVE_CLEAR = 0.42;
// Step boxes hang rise + 0.12 under the walking plane, about half a meter.
const BELOW_CLEAR = 0.72;

function inRoomSlab(x, y, z) {
  const top = WHITE_ROOM.floor;
  if (y >= top - 0.02 || y < top - 0.4) return false;
  return Math.abs(x - WHITE_ROOM.x) <= WHITE_ROOM.halfX && Math.abs(z - WHITE_ROOM.z) <= WHITE_ROOM.halfZ;
}

/** Stay on the near side of a plane hit, with clearance, and never past the hit. */
function stopBeforeHit(t, len, startGap, clearance) {
  const gap = Math.abs(startGap);
  if (!(t > 0) || gap < 1e-4) return 0;
  const keep = Math.min(0.92, clearance / gap);
  return Math.max(0, t * (1 - keep) * len);
}

/** Pull a chase camera in until it clears the ground and any deck the ray actually meets. */
export function pullCamera(lookX, lookY, lookZ, camX, camY, camZ) {
  const dx = camX - lookX;
  const dy = camY - lookY;
  const dz = camZ - lookZ;
  const len = Math.hypot(dx, dy, dz) || 1;
  let allowed = len;
  const steps = 16;
  for (let i = 1; i <= steps; i += 1) {
    const d = (len * i) / steps;
    const y = lookY + (dy / len) * d;
    const z = lookZ + (dz / len) * d;
    const x = lookX + (dx / len) * d;
    if (y < heightAt(x, z) + 0.55 || inRoomSlab(x, y, z)) {
      allowed = (len * (i - 1)) / steps;
      break;
    }
  }
  const stairGap = lookY - stairPlaneY(lookZ);
  const stairHit = stairPlaneHit(lookX, lookY, lookZ, camX, camY, camZ);
  if (stairHit != null) {
    allowed = Math.min(allowed, stopBeforeHit(stairHit, len, stairGap, stairGap < 0 ? BELOW_CLEAR : ABOVE_CLEAR));
  }
  const roomGap = lookY - WHITE_ROOM.floor;
  const roomHit = roomFloorHit(lookX, lookY, lookZ, camX, camY, camZ);
  if (roomHit != null) {
    allowed = Math.min(allowed, stopBeforeHit(roomHit, len, roomGap, roomGap < 0 ? BELOW_CLEAR : ABOVE_CLEAR));
  }
  return {
    x: lookX + (dx / len) * allowed,
    y: lookY + (dy / len) * allowed,
    z: lookZ + (dz / len) * allowed,
  };
}

const STEP_DOWN = 0.95;
const STEP_UP = 0.85;

function surfacesAt(x, z) {
  const surfaces = [];
  const roomY = roomFloorAt(x, z);
  if (roomY != null) surfaces.push({ y: roomY, x, z, kind: 'room' });
  const stairY = stairFloorAt(x, z);
  if (stairY != null) surfaces.push({ y: stairY, x, z, kind: 'stair' });
  if (isWalkable(x, z)) surfaces.push({ y: heightAt(x, z), x, z, kind: 'ground' });
  return surfaces;
}

function finishLanding(x, z, y, kind) {
  if (kind === 'ground') {
    const clear = clearLanding(x, z);
    return { x: clear.x, z: clear.z, y: clear.y, vy: 0, airborne: false, kind: 'ground' };
  }
  return { x, z, y, vy: 0, airborne: false, kind };
}

const FALL_GRAVITY = 28;
const FALL_TERMINAL = 22;

/** One airborne step. A large tick still lands on the surface it crosses. */
export function stepFall(x, z, y, vy, dt) {
  const before = y;
  const nextVy = Math.max(-FALL_TERMINAL, vy - FALL_GRAVITY * dt);
  let nextY = y + nextVy * dt;
  let nextX = x;
  let nextZ = z;
  if (!isWalkable(nextX, nextZ)) {
    const safe = safeGround(nextX, nextZ);
    const steer = Math.min(1, dt * 4);
    nextX += (safe.x - nextX) * steer;
    nextZ += (safe.z - nextZ) * steer;
  }
  const hit = standAt(nextX, nextZ, Math.max(nextY, before), true);
  if (!hit.fall && nextY <= hit.y + 0.02) {
    return finishLanding(hit.x, hit.z, hit.y, hit.kind);
  }
  if (isWalkable(nextX, nextZ) && nextY < heightAt(nextX, nextZ)) {
    return finishLanding(nextX, nextZ, heightAt(nextX, nextZ), 'ground');
  }
  return { x: nextX, z: nextZ, y: nextY, vy: nextVy, airborne: true, kind: hit.kind ?? 'ground' };
}

export function standAt(x, z, y, airborne = false) {
  const surfaces = surfacesAt(x, z);
  if (airborne) {
    const below = surfaces.filter((surface) => surface.y <= y + 0.08);
    if (below.length) {
      below.sort((a, b) => b.y - a.y);
      return { ...below[0], fall: false };
    }
    const safe = safeGround(x, z);
    return { ...safe, kind: 'ground', fall: true };
  }
  const under = surfaces.filter((surface) => surface.y <= y + 0.22 && y - surface.y <= STEP_DOWN);
  if (under.length) {
    under.sort((a, b) => b.y - a.y);
    return { ...under[0], fall: false };
  }
  const climb = surfaces.filter((surface) => surface.y > y && surface.y - y <= STEP_UP);
  if (climb.length) {
    climb.sort((a, b) => a.y - b.y);
    return { ...climb[0], fall: false };
  }
  const safe = safeGround(x, z);
  return { ...safe, kind: 'ground', fall: true };
}

/** Walls hold the room. The north door is the only way out, onto the stair. */
export function roomBlocks(x, z, nx, nz, y) {
  const open = { x: false, z: false };
  if (Math.abs(y - WHITE_ROOM.floor) > 1.4) return open;
  const inner = roomInner();
  const wasIn = x >= inner.minX && x <= inner.maxX && z >= inner.minZ && z <= inner.maxZ;
  if (!wasIn) return open;
  const blockX = nx < inner.minX || nx > inner.maxX;
  let blockZ = nz > inner.maxZ;
  if (nz < inner.minZ) {
    const door = Math.abs(x) <= WHITE_ROOM.doorHalf && Math.abs(nx) <= STAIR.halfWidth;
    if (!door) blockZ = true;
  }
  return { x: blockX, z: blockZ };
}

export function traceStair() {
  const points = [];
  let y = WHITE_ROOM.floor;
  const steps = Math.ceil((STAIR.zTop - STAIR.zBottom) / 0.4);
  for (let i = 0; i <= steps; i += 1) {
    const z = STAIR.zTop - ((STAIR.zTop - STAIR.zBottom) * i) / steps;
    const support = standAt(STAIR.x, z, y, false);
    points.push({ x: STAIR.x, z, y: support.y, kind: support.kind, fall: support.fall });
    if (!support.fall) y = support.y;
  }
  return points;
}

export function siteAt(x, z, y) {
  if (typeof y === 'number' && y > heightAt(x, z) + 1.5) {
    if (roomFloorAt(x, z) != null || stairFloorAt(x, z) != null) return WHITE_SITE;
  }
  let best = null;
  for (const site of SITES) {
    const d = Math.hypot(x - site.x, z - site.z);
    if (d > site.radius) continue;
    if (!best || site.radius < best.radius) best = site;
  }
  return best;
}

export function inChartRange(x, z, place) {
  return Math.hypot(x - place.x, z - place.z) <= CHART_RADIUS;
}

export function inArch(x, z) {
  return Math.abs(x - ARCH.x) < 1.15 && Math.abs(z - ARCH.z) < 1.35;
}

export function nearFire(x, z, y) {
  if (typeof y === 'number' && y > heightAt(x, z) + 1.5) return false;
  return Math.hypot(x - FIRE.x, z - FIRE.z) < 7.2;
}

export function samplePath(a, b, step = 0.5) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  const points = [];
  const count = Math.max(1, Math.ceil(len / step));
  for (let i = 0; i <= count; i += 1) {
    const t = i / count;
    points.push({ x: a.x + dx * t, z: a.z + dz * t, t });
  }
  return points;
}

export const PALETTE = {
  fog: 0xc9a898,
  zenith: 0x141c2e,
  midSky: 0x3a3d52,
  horizon: 0xc9a898,
  below: 0x8d6a58,
  sun: 0xffe2c2,
  ink: 0x241c16,
  bone: 0xe6dcc8,
  sand: 0xcbb892,
  sage: 0x8d9478,
  shale: 0x66707a,
  wet: 0x7d6a58,
  deep: 0x3c4a52,
  rust: 0x8a4e38,
  glass: 0xc5e0e6,
  cloak: 0x243044,
  lining: 0x8c3d32,
  wood: 0x6b4a32,
  skin: 0xc49a78,
  brine: 0xc8f2df,
  vent: 0xe07a3d,
};
