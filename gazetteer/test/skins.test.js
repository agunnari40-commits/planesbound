import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_SKIN_ID,
  KEPT_SKIN_ID,
  SKINS,
  STORAGE_KEY,
  cycleSkinId,
  loadSkinId,
  sanitizeSkinId,
  saveSkinId,
  silhouetteKey,
  skinById,
} from '../src/skins.js';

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

test('the skin catalog ships three hundred distinct surveyor types', () => {
  assert.equal(SKINS.length, 300);
  const ids = new Set(SKINS.map((item) => item.id));
  const keys = new Set(SKINS.map(silhouetteKey));
  assert.equal(ids.size, 300);
  assert.equal(keys.size, 300);
  assert.equal(DEFAULT_SKIN_ID, 'vellum-cartographer');
  assert.equal(KEPT_SKIN_ID, 'roblox-surveyor');
  assert.equal(skinById(DEFAULT_SKIN_ID).id, DEFAULT_SKIN_ID);
  const kept = skinById(KEPT_SKIN_ID);
  assert.equal(kept.unlockableLater, true);
  assert.equal(SKINS[0].id, DEFAULT_SKIN_ID);
});

test('every catalog skin names a body, head, and extras', () => {
  for (const item of SKINS) {
    assert.ok(item.name);
    assert.ok(item.body);
    assert.ok(item.head);
    assert.ok(Array.isArray(item.extras) && item.extras.length > 0);
    assert.ok(item.palette?.cloth);
    assert.ok(item.note);
  }
});

test('skin choice persists and unknown ids fall back to the default', () => {
  const storage = memoryStorage();
  assert.equal(loadSkinId(storage), DEFAULT_SKIN_ID);
  assert.equal(saveSkinId('wolf-scout', storage), 'wolf-scout');
  assert.equal(storage.getItem(STORAGE_KEY), 'wolf-scout');
  assert.equal(loadSkinId(storage), 'wolf-scout');
  assert.equal(sanitizeSkinId('not-a-skin'), DEFAULT_SKIN_ID);
  assert.equal(cycleSkinId(DEFAULT_SKIN_ID, 1), SKINS[1].id);
  assert.equal(cycleSkinId(SKINS[0].id, -1), SKINS[SKINS.length - 1].id);
});
