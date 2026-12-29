/** White-room finishes, furnishings, and lighting. No Three.js — tests share this. */

import { PLAYER_RADIUS } from './combat.js';
import { SPAWN, STAIR, WHITE_ROOM, roomInner } from './level.js';

export const STORAGE_KEY = 'gazetteer.whiteRoom.v1';

export const DEFAULT_STYLE = {
  wall: 'white',
  floor: 'white',
  furnish: 'bare',
  light: 'day',
};

export const WALLS = [
  { id: 'white', name: 'White plaster', swatch: '#f4f4f4' },
  { id: 'limewash', name: 'Warm limewash', swatch: '#efe2cc' },
  { id: 'sage', name: 'Sage wash', swatch: '#c5cbb4' },
  { id: 'ink', name: 'Ink wainscot', swatch: '#3d4a5c' },
  { id: 'oak', name: 'Oak panel', swatch: '#c4a574' },
];

export const FLOORS = [
  { id: 'white', name: 'White plaster', swatch: '#f4f4f4' },
  { id: 'oak', name: 'Pale oak', swatch: '#d2b48c' },
  { id: 'walnut', name: 'Walnut herringbone', swatch: '#6b4630' },
  { id: 'limestone', name: 'Limestone tile', swatch: '#d8d0c2' },
  { id: 'rush', name: 'Rush weave', swatch: '#c4b07a' },
];

export const FURNISHINGS = [
  { id: 'bare', name: 'Bare room', note: 'Only the writing desk remains.' },
  { id: 'study', name: 'Surveyor’s study', note: 'Stool, map chest, and a wall shelf.' },
  { id: 'parlor', name: 'Quiet parlor', note: 'Bench, side table, and a potted olive.' },
  { id: 'chart', name: 'Chart room', note: 'Drafting table, shelves, and a brass globe.' },
];

export const LIGHTS = [
  { id: 'day', name: 'Day white', swatch: '#fff7ef' },
  { id: 'warm', name: 'Warm lamp', swatch: '#ffd7a8' },
  { id: 'dusk', name: 'Dusk amber', swatch: '#ffb070' },
  { id: 'moon', name: 'Cool moon', swatch: '#c5d8f0' },
  { id: 'hearth', name: 'Hearth glow', swatch: '#ffc090' },
];

/** Always in the room: the desk that opens the furnish panel. */
export const DESK = { x: -4.35, z: 20.85, r: 0.58, reach: 1.85 };

const SETS = {
  bare: [],
  study: [
    { x: -3.42, z: 20.85, r: 0.3 },
    { x: 4.32, z: 21.15, r: 0.52 },
    { x: 3.15, z: 23.12, r: 0.46 },
  ],
  parlor: [
    { x: 4.22, z: 18.35, r: 0.58 },
    { x: 4.28, z: 16.45, r: 0.4 },
    { x: -4.32, z: 16.55, r: 0.4 },
  ],
  chart: [
    { x: 4.18, z: 20.45, r: 0.72 },
    { x: -4.28, z: 16.15, r: 0.52 },
    { x: 3.85, z: 22.55, r: 0.34 },
  ],
};

const WALL_IDS = new Set(WALLS.map((item) => item.id));
const FLOOR_IDS = new Set(FLOORS.map((item) => item.id));
const FURNISH_IDS = new Set(FURNISHINGS.map((item) => item.id));
const LIGHT_IDS = new Set(LIGHTS.map((item) => item.id));

let activeColliders = collidersFor(DEFAULT_STYLE.furnish);

export function cloneStyle(style = DEFAULT_STYLE) {
  return {
    wall: style.wall,
    floor: style.floor,
    furnish: style.furnish,
    light: style.light,
  };
}

export function sanitizeStyle(raw) {
  const next = cloneStyle(DEFAULT_STYLE);
  if (!raw || typeof raw !== 'object') return next;
  if (WALL_IDS.has(raw.wall)) next.wall = raw.wall;
  if (FLOOR_IDS.has(raw.floor)) next.floor = raw.floor;
  if (FURNISH_IDS.has(raw.furnish)) next.furnish = raw.furnish;
  if (LIGHT_IDS.has(raw.light)) next.light = raw.light;
  return next;
}

export function isDefaultStyle(style) {
  const clean = sanitizeStyle(style);
  return (
    clean.wall === DEFAULT_STYLE.wall
    && clean.floor === DEFAULT_STYLE.floor
    && clean.furnish === DEFAULT_STYLE.furnish
    && clean.light === DEFAULT_STYLE.light
  );
}

export function collidersFor(furnish) {
  const extra = SETS[furnish] || SETS.bare;
  return [{ x: DESK.x, z: DESK.z, r: DESK.r }, ...extra.map((item) => ({ ...item }))];
}

export function setActiveRoomColliders(list) {
  activeColliders = Array.isArray(list) ? list : collidersFor(DEFAULT_STYLE.furnish);
}

export function roomFurnitureOverlaps(x, z) {
  for (const block of activeColliders) {
    const reach = block.r + PLAYER_RADIUS;
    const dx = x - block.x;
    const dz = z - block.z;
    if (dx * dx + dz * dz < reach * reach) return true;
  }
  return false;
}

/** A step into furniture is blocked unless the surveyor is already inside it. */
export function roomFurnitureBlocks(x, z, nx, nz) {
  if (!roomFurnitureOverlaps(nx, nz)) return false;
  return !roomFurnitureOverlaps(x, z);
}

export function nearDesk(x, z) {
  return Math.hypot(x - DESK.x, z - DESK.z) <= DESK.reach;
}

function browserStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

export function loadRoomStyle(storage) {
  try {
    const store = storage === undefined ? browserStorage() : storage;
    const raw = store?.getItem?.(STORAGE_KEY);
    if (!raw) return cloneStyle(DEFAULT_STYLE);
    return sanitizeStyle(JSON.parse(raw));
  } catch {
    return cloneStyle(DEFAULT_STYLE);
  }
}

export function saveRoomStyle(style, storage) {
  const clean = sanitizeStyle(style);
  try {
    const store = storage === undefined ? browserStorage() : storage;
    store?.setItem?.(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    /* private mode or missing storage */
  }
  return clean;
}

function overlapsAny(x, z, blocks) {
  for (const block of blocks) {
    const reach = block.r + PLAYER_RADIUS;
    const dx = x - block.x;
    const dz = z - block.z;
    if (dx * dx + dz * dz < reach * reach) return true;
  }
  return false;
}

/** Spawn disc and the walk from spawn through the north door onto the stair. */
export function pathClear(furnish) {
  const blocks = collidersFor(furnish);
  if (overlapsAny(SPAWN.x, SPAWN.z, blocks)) return false;
  const inner = roomInner();
  const doorZ = WHITE_ROOM.z - WHITE_ROOM.halfZ + WHITE_ROOM.wall;
  const samples = [];
  for (let z = SPAWN.z; z >= STAIR.zTop; z -= 0.25) samples.push({ x: 0, z });
  for (let z = STAIR.zTop; z >= doorZ - 0.05; z -= 0.2) samples.push({ x: 0, z });
  for (const point of samples) {
    if (point.z < inner.minZ - 0.2) continue;
    if (overlapsAny(point.x, point.z, blocks)) return false;
  }
  return true;
}
