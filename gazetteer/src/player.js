import * as THREE from 'three';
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
import { toon } from './materials.js';

const WALK_SPEED = 7.35;
const SPRINT_SPEED = 11.15;

export function createPlayer() {
  const cloakMat = toon(0x243044);
  cloakMat.emissive = new THREE.Color(0x6a1c14);
  cloakMat.emissiveIntensity = 0;
  const lining = toon(0x8c3d32);
  const cloth = toon(0x2a2724);
  const skin = toon(0xc49a78);
  const hood = toon(0x1a2330);
  const wood = toon(0x6b4a32);

  const group = new THREE.Group();
  const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.18, 7), cloakMat);
  cloak.position.y = 1.05;
  cloak.castShadow = true;
  const liningMesh = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 6), lining);
  liningMesh.position.set(0, 0.78, -0.12);
  const hoodMesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), hood);
  hoodMesh.position.set(0, 1.58, 0.02);
  hoodMesh.scale.set(1, 1.05, 1.08);
  hoodMesh.castShadow = true;
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), skin);
  face.position.set(0, 1.52, -0.09);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.06), hood);
  visor.position.set(0, 1.54, -0.16);

  const hipL = limb(cloth, -0.13, 0.8, 0.13, 0.72);
  const hipR = limb(cloth, 0.13, 0.8, 0.13, 0.72);
  const armL = limb(cloakMat, -0.32, 1.28, 0.09, 0.48);
  const armR = limb(cloakMat, 0.32, 1.28, 0.09, 0.46);

  const staffPivot = new THREE.Group();
  staffPivot.position.set(0.34, 1.22, -0.05);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.038, 1.7, 6), wood);
  shaft.position.y = 0.45;
  shaft.castShadow = true;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 6), toon(0xd9d0bc));
  cap.position.y = 1.32;
  staffPivot.add(shaft, cap);

  const ledger = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.05), lining);
  ledger.position.set(-0.22, 1.02, -0.18);
  const page = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.01), toon(0xf3eadc));
  page.position.set(-0.22, 1.02, -0.21);

  const arc = new THREE.Mesh(
    new THREE.TorusGeometry(1.25, 0.04, 5, 18, Math.PI * 0.8),
    new THREE.MeshBasicMaterial({
      color: 0xf6e7cf,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  arc.rotation.x = Math.PI / 2;
  arc.position.set(0, 1.2, -0.15);

  const lantern = new THREE.PointLight(0xffb15a, 4, 8, 2);
  lantern.position.set(-0.22, 0.95, -0.1);
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffc27a }),
  );
  glass.position.copy(lantern.position);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 16),
    new THREE.MeshBasicMaterial({ color: 0x1a140f, transparent: true, opacity: 0.32, depthWrite: false }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.04;
  group.add(cloak, liningMesh, hoodMesh, face, visor, hipL, hipR, armL, armR, staffPivot, ledger, page, arc, lantern, glass, ground);

  const player = {
    group,
    cloak,
    cloakMat,
    hipL,
    hipR,
    armL,
    armR,
    staffPivot,
    arc,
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
  };
  place(player);
  return player;
}

function limb(material, x, y, thick, length) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(thick, length, thick), material);
  mesh.position.y = -length / 2;
  mesh.castShadow = true;
  pivot.add(mesh);
  return pivot;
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
  player.cloakMat.emissiveIntensity = player.hurt > 0 ? 0.7 : player.iframes > 0 ? 0.18 : 0;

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
  const step = Math.sin(player.walk);
  player.hipL.rotation.x = step * Math.min(0.7, player.speed * 0.08);
  player.hipR.rotation.x = -step * Math.min(0.7, player.speed * 0.08);
  player.armL.rotation.x = -step * 0.25;
  const swingU = player.swing >= 0 ? Math.sin((player.swing / STAFF.duration) * Math.PI) : 0;
  player.staffPivot.rotation.z = -0.35 - swingU * 1.7;
  player.staffPivot.rotation.x = 0.35 - swingU * 0.4;
  player.armR.rotation.x = -0.4 - swingU * 0.8;
  player.cloak.rotation.x = Math.sin(player.walk * 0.5) * 0.03 + player.speed * 0.012;
  player.cloak.position.y = 1.05 + Math.sin(player.walk * 2) * 0.015 * Math.min(1, player.speed);
  player.arc.material.opacity = swingU * 0.9;
  player.arc.rotation.z = -0.4 + swingU * 1.4;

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
