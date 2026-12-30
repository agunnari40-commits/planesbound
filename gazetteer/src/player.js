import { IFRAMES, STAFF, VITALITY_MAX, facingFromYaw, shortestAngle } from './combat.js';
import {
  PLAY_RADIUS,
  SPAWN,
  heightAt,
  isWalkable,
  movementAllowed,
  overlapsCollider,
  roomBlocks,
  roomFloorAt,
  stairFloorAt,
  standAt,
  stepFall,
  clearLanding,
} from './level.js';
import { roomFurnitureBlocks } from './room-style.js';
import { buildAvatar, poseAvatar } from './avatar.js';
import { sharedGlass } from './materials.js';
import { DEFAULT_SKIN_ID, loadSkinId, saveSkinId, skinById } from './skins.js';

const WALK_SPEED = 7.35;
const SPRINT_SPEED = 11.15;

export function createPlayer(skinId = loadSkinId()) {
  const player = {
    x: SPAWN.x,
    z: SPAWN.z,
    y: SPAWN.y,
    vy: 0,
    airborne: false,
    vx: 0,
    vz: 0,
    yaw: 0,
    health: VITALITY_MAX,
    iframes: 0,
    swing: -1,
    swingYaw: 0,
    swingHit: new Set(),
    cooldown: 0,
    walk: 0,
    hurt: 0,
    speed: 0,
    skinId: DEFAULT_SKIN_ID,
  };
  bindRig(player, buildAvatar(skinId));
  player.skinId = skinById(skinId).id;
  place(player);
  return player;
}

function bindRig(player, rig) {
  player.rig = rig;
  player.group = rig.group;
  player.cloak = rig.cloak;
  player.cloakMat = rig.cloakMat;
  player.hipL = rig.hipL;
  player.hipR = rig.hipR;
  player.armL = rig.armL;
  player.armR = rig.armR;
  player.staffPivot = rig.staffPivot;
  player.arc = rig.arc;
}

export function applyPlayerSkin(player, skinId, scene) {
  const next = saveSkinId(skinId);
  if (player.skinId === next && player.rig) return next;
  const parent = scene || player.group?.parent;
  const previous = player.group;
  if (parent && previous) parent.remove(previous);
  bindRig(player, buildAvatar(next));
  player.skinId = next;
  place(player);
  if (parent) parent.add(player.group);
  disposeAvatar(previous);
  return next;
}

function disposeAvatar(group) {
  if (!group) return;
  const shared = sharedGlass();
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  group.traverse((obj) => {
    if (obj.geometry && !geometries.has(obj.geometry)) {
      geometries.add(obj.geometry);
      obj.geometry.dispose();
    }
    const listed = obj.material;
    const mats = Array.isArray(listed) ? listed : listed ? [listed] : [];
    for (const mat of mats) {
      if (!mat || mat === shared || materials.has(mat)) continue;
      materials.add(mat);
      for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) {
        const tex = mat[key];
        if (!tex || textures.has(tex)) continue;
        textures.add(tex);
        tex.dispose();
      }
      mat.dispose();
    }
  });
}

function flashAvatar(player, intensity) {
  const shared = sharedGlass();
  player.group.traverse((obj) => {
    if (!obj.isMesh) return;
    const listed = obj.material;
    const mats = Array.isArray(listed) ? listed : listed ? [listed] : [];
    for (const mat of mats) {
      if (!mat || mat === shared || !mat.emissive) continue;
      if (mat.depthWrite === false) continue;
      if (mat.userData.restEmissive == null) {
        mat.userData.restEmissive = mat.emissive.getHex();
        mat.userData.restIntensity = mat.emissiveIntensity;
      }
      if (intensity > 0) {
        const glowing = mat.userData.restEmissive !== 0 && mat.userData.restIntensity > 0;
        if (glowing) {
          mat.emissive.setHex(mat.userData.restEmissive);
          mat.emissiveIntensity = mat.userData.restIntensity;
        } else {
          mat.emissive.setHex(0x6a1c14);
          mat.emissiveIntensity = intensity;
        }
      } else {
        mat.emissive.setHex(mat.userData.restEmissive);
        mat.emissiveIntensity = mat.userData.restIntensity;
      }
    }
  });
}

function place(player) {
  player.group.position.set(player.x, player.y, player.z);
  player.group.rotation.y = player.yaw;
}

export function resetPlayer(player) {
  player.x = SPAWN.x;
  player.z = SPAWN.z;
  player.y = SPAWN.y;
  player.vy = 0;
  player.airborne = false;
  player.vx = 0;
  player.vz = 0;
  player.yaw = 0;
  player.health = VITALITY_MAX;
  player.iframes = 1.4;
  player.swing = -1;
  player.cooldown = 0;
  player.swingHit.clear();
  player.hurt = 0;
  place(player);
}

export function updatePlayer(player, dt, intent, cameraYaw) {
  let swung = false;
  player.iframes = Math.max(0, player.iframes - dt);
  player.cooldown = Math.max(0, player.cooldown - dt);
  player.hurt = Math.max(0, player.hurt - dt);
  flashAvatar(player, player.hurt > 0 ? 0.7 : player.iframes > 0 ? 0.18 : 0);

  if (intent.allow) {
    const max = intent.sprint ? SPRINT_SPEED : WALK_SPEED;
    if (intent.wishLen > 0) {
      player.vx += (intent.ix / intent.wishLen) * 40 * dt;
      player.vz += (intent.iz / intent.wishLen) * 40 * dt;
    }
    const drag = Math.exp(-9 * dt);
    player.vx *= drag;
    player.vz *= drag;
    const speed = Math.hypot(player.vx, player.vz);
    if (speed > max) {
      player.vx = (player.vx / speed) * max;
      player.vz = (player.vz / speed) * max;
    }
    let nx = player.x + player.vx * dt;
    let nz = player.z + player.vz * dt;
    const elevated = player.airborne || player.y > heightAt(player.x, player.z) + 0.45;
    if (elevated) {
      const block = roomBlocks(player.x, player.z, nx, nz, player.y);
      if (block.x) {
        nx = player.x;
        player.vx = 0;
      }
      if (block.z) {
        nz = player.z;
        player.vz = 0;
      }
      if (roomFloorAt(nx, nz) != null && roomFurnitureBlocks(player.x, player.z, nx, nz)) {
        if (!roomFurnitureBlocks(player.x, player.z, nx, player.z)) nz = player.z;
        else if (!roomFurnitureBlocks(player.x, player.z, player.x, nz)) nx = player.x;
        else {
          nx = player.x;
          nz = player.z;
          player.vx = 0;
          player.vz = 0;
        }
      }
      if (Math.hypot(nx, nz) > PLAY_RADIUS) {
        nx = player.x;
        nz = player.z;
        player.vx = 0;
        player.vz = 0;
      }
      const onDeck = stairFloorAt(nx, nz) != null || roomFloorAt(nx, nz) != null;
      const nearGround = player.y < heightAt(nx, nz) + 1.15;
      if (!onDeck && nearGround && overlapsCollider(nx, nz)) {
        if (!overlapsCollider(nx, player.z)) nz = player.z;
        else if (!overlapsCollider(player.x, nz)) nx = player.x;
        else {
          nx = player.x;
          nz = player.z;
          player.vx = 0;
          player.vz = 0;
        }
      }
    } else if (!movementAllowed(nx, nz, player.x, player.z)) {
      if (movementAllowed(nx, player.z, player.x, player.z)) nz = player.z;
      else if (movementAllowed(player.x, nz, player.x, player.z)) nx = player.x;
      else {
        nx = player.x;
        nz = player.z;
        player.vx = 0;
        player.vz = 0;
      }
    }
    player.x = nx;
    player.z = nz;

    if (intent.attack && player.cooldown <= 0 && player.swing < 0) {
      player.swing = 0;
      player.swingYaw = cameraYaw;
      player.swingHit.clear();
      player.cooldown = STAFF.cooldown;
      swung = true;
    }
  } else {
    player.vx *= Math.exp(-10 * dt);
    player.vz *= Math.exp(-10 * dt);
  }

  if (player.swing >= 0) {
    player.swing += dt;
    if (player.swing >= STAFF.duration) player.swing = -1;
  }

  player.speed = Math.hypot(player.vx, player.vz);
  let face = cameraYaw;
  if (player.swing >= 0) face = player.swingYaw;
  else if (player.speed > 0.85) face = Math.atan2(-player.vx, -player.vz);
  player.yaw += shortestAngle(player.yaw, face) * (1 - Math.exp(-12 * dt));

  if (player.speed > 0.45 && intent.allow) player.walk += dt * (6 + player.speed * 0.45);
  const swingU = player.swing >= 0 ? Math.sin((player.swing / STAFF.duration) * Math.PI) : 0;
  poseAvatar(player.rig, performance.now() * 0.001, player.walk, player.speed, swingU);

  resolveVertical(player, dt);
  place(player);
  return { swung };
}

function resolveVertical(player, dt) {
  if (player.airborne) {
    const step = stepFall(player.x, player.z, player.y, player.vy, dt);
    player.x = step.x;
    player.z = step.z;
    player.y = step.y;
    player.vy = step.vy;
    player.airborne = step.airborne;
    if (!step.airborne) {
      player.vx *= 0.45;
      player.vz *= 0.45;
    }
    return;
  }
  const support = standAt(player.x, player.z, player.y, false);
  if (support.fall) {
    player.airborne = true;
    player.vy = 0;
    if (!isWalkable(player.x, player.z)) {
      player.x = support.x;
      player.z = support.z;
    }
    return;
  }
  if (support.kind === 'ground' && overlapsCollider(player.x, player.z)) {
    const clear = clearLanding(player.x, player.z);
    player.x = clear.x;
    player.z = clear.z;
    player.y = clear.y;
    return;
  }
  player.y = support.y;
}

export function staffActive(player) {
  return player.swing >= STAFF.activeStart && player.swing <= STAFF.activeEnd;
}

export function staffFacing(player) {
  return facingFromYaw(player.swingYaw);
}

export { IFRAMES };
