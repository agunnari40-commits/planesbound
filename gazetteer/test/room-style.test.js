import assert from 'node:assert/strict';
import test from 'node:test';
import { PLAYER_RADIUS } from '../src/combat.js';
import { SPAWN, STAIR, WHITE_ROOM, roomInner } from '../src/level.js';
import {
  DEFAULT_STYLE,
  DESK,
  FLOORS,
  FURNISHINGS,
  LIGHTS,
  STORAGE_KEY,
  WALLS,
  collidersFor,
  isDefaultStyle,
  loadRoomStyle,
  nearDesk,
  pathClear,
  roomFurnitureBlocks,
  roomFurnitureOverlaps,
  sanitizeStyle,
  saveRoomStyle,
  setActiveRoomColliders,
} from '../src/room-style.js';

function memoryStorage(seed = {}) {
  const data = { ...seed };
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key, value) {
      data[key] = String(value);
    },
  };
}

test('the furnish catalog offers several curated finishes', () => {
  assert.ok(WALLS.length >= 4);
  assert.ok(FLOORS.length >= 4);
  assert.ok(FURNISHINGS.length >= 4);
  assert.ok(LIGHTS.length >= 4);
  assert.equal(DEFAULT_STYLE.wall, 'white');
  assert.equal(DEFAULT_STYLE.floor, 'white');
  assert.equal(DEFAULT_STYLE.furnish, 'bare');
  assert.equal(DEFAULT_STYLE.light, 'day');
});

test('saved room choices round-trip and reject unknown ids', () => {
  const storage = memoryStorage();
  const saved = saveRoomStyle(
    { wall: 'oak', floor: 'walnut', furnish: 'chart', light: 'warm', extra: true },
    storage,
  );
  assert.deepEqual(saved, { wall: 'oak', floor: 'walnut', furnish: 'chart', light: 'warm' });
  assert.deepEqual(loadRoomStyle(storage), saved);
  assert.equal(storage.getItem(STORAGE_KEY).includes('oak'), true);

  const broken = memoryStorage({ [STORAGE_KEY]: '{not json' });
  assert.deepEqual(loadRoomStyle(broken), DEFAULT_STYLE);
  assert.deepEqual(sanitizeStyle({ wall: 'neon', floor: 'lava' }), DEFAULT_STYLE);
  assert.equal(isDefaultStyle(DEFAULT_STYLE), true);
  assert.equal(isDefaultStyle(saved), false);
});

test('blocked storage falls back to the white room', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('blocked');
    },
  });
  try {
    assert.deepEqual(loadRoomStyle(), DEFAULT_STYLE);
    assert.deepEqual(saveRoomStyle({ wall: 'oak', floor: 'walnut', furnish: 'chart', light: 'warm' }), {
      wall: 'oak',
      floor: 'walnut',
      furnish: 'chart',
      light: 'warm',
    });
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
});

test('furnishings leave the spawn and the north stair path clear', () => {
  const inner = roomInner();
  for (const set of FURNISHINGS) {
    assert.equal(pathClear(set.id), true, `${set.id} blocks the spawn or the north door`);
    const blocks = collidersFor(set.id);
    assert.ok(blocks.some((block) => block.x === DESK.x && block.z === DESK.z));
    for (const block of blocks) {
      assert.ok(block.x > inner.minX && block.x < inner.maxX, `${set.id} furniture leaves the room`);
      assert.ok(block.z > inner.minZ && block.z < inner.maxZ, `${set.id} furniture leaves the room`);
      const spawnGap = Math.hypot(block.x - SPAWN.x, block.z - SPAWN.z);
      assert.ok(spawnGap >= block.r + PLAYER_RADIUS, `${set.id} overlaps the spawn`);
    }
  }
  assert.equal(nearDesk(DESK.x, DESK.z), true);
  assert.equal(nearDesk(SPAWN.x, SPAWN.z), false);
  assert.ok(DESK.z > STAIR.zTop);
  assert.ok(Math.abs(DESK.x) > WHITE_ROOM.doorHalf);
});

test('active furniture colliders follow the chosen set', () => {
  setActiveRoomColliders(collidersFor('bare'));
  assert.equal(roomFurnitureOverlaps(SPAWN.x, SPAWN.z), false);
  assert.equal(roomFurnitureOverlaps(DESK.x, DESK.z), true);
  setActiveRoomColliders(collidersFor('chart'));
  assert.equal(roomFurnitureOverlaps(4.18, 20.45), true);
  assert.equal(roomFurnitureOverlaps(0, 16), false);
  assert.equal(roomFurnitureBlocks(0, 16, 4.18, 20.45), true);
  assert.equal(roomFurnitureBlocks(4.18, 20.45, 4.18, 19.6), false);
  setActiveRoomColliders(collidersFor('bare'));
});
