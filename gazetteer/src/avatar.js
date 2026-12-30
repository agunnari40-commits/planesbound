/** The surveyor: one continuous hooded figure holding a staff. Original geometry. */

import * as THREE from 'three';
import {
  brassMaterial,
  clothMaterial,
  leatherMaterial,
  sharedGlass,
  skinMaterial,
  woodMaterial,
} from './materials.js';
import { buildSkinAvatar, poseSkinAvatar } from './avatar-skins.js';
import { DEFAULT_SKIN_ID, KEPT_SKIN_ID, skinById } from './skins.js';

const BONE = 0xede0c7;
const SHALE = 0x66707a;
const DUSK = 0x9e6657;
const SAGE = 0x7d8566;
const INK = 0x2c3338;
const HIP_Y = 0.775;
const SHOULDER_X = 0.158;
const staffWorld = new THREE.Quaternion();

export function buildSurveyor() {
  const cloakMat = clothMaterial(DUSK);
  cloakMat.side = THREE.DoubleSide;
  const tunic = clothMaterial(BONE);
  const trousers = clothMaterial(SHALE);
  const hoodMat = clothMaterial(INK);
  hoodMat.side = THREE.DoubleSide;
  const scarfMat = clothMaterial(SAGE);
  const skin = skinMaterial();
  const leather = leatherMaterial(0x6a5344);
  const bootMat = leatherMaterial(0x3a332c);
  const wood = woodMaterial(0xe4d2b4, 1, 4);
  const brass = brassMaterial();
  const hair = clothMaterial(0x3f342c);

  const group = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = HIP_Y;
  group.add(hips);

  const torso = new THREE.Group();
  hips.add(torso);
  torso.add(mesh(torsoGeometry(), tunic));

  const neck = mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.1, 12), skin);
  neck.position.y = 0.6;
  torso.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.74;
  torso.add(head);
  buildHead(head, skin, hair, hoodMat);

  const scarf = mesh(new THREE.TorusGeometry(0.078, 0.022, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2.15;
  scarf.position.set(0, 0.56, -0.01);
  torso.add(scarf);

  const cloak = mesh(cloakGeometry(), cloakMat);
  cloak.position.set(0, 0.5, 0.02);
  torso.add(cloak);

  const belt = mesh(new THREE.CylinderGeometry(0.155, 0.16, 0.045, 16), leather);
  belt.position.y = 0.02;
  hips.add(belt);
  const buckle = mesh(new THREE.BoxGeometry(0.046, 0.034, 0.016), brass);
  buckle.position.set(0, 0.02, -0.158);
  hips.add(buckle);

  const hipL = leg(trousers, bootMat, -0.08);
  const hipR = leg(trousers, bootMat, 0.08);
  hips.add(hipL, hipR);

  const armL = arm(tunic, skin, -1);
  const armR = arm(tunic, leatherMaterial(0x8a6a52), 1);
  torso.add(armL, armR);

  const staffPivot = new THREE.Group();
  staffPivot.position.set(0.02, 0.02, -0.02);
  const shaft = mesh(new THREE.CylinderGeometry(0.018, 0.024, 1.68, 10), wood);
  shaft.position.y = 0.28;
  const staffCap = mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.06, 10), brass);
  staffCap.position.y = 1.12;
  const finial = mesh(new THREE.OctahedronGeometry(0.055, 0), sharedGlass());
  finial.position.y = 1.2;
  staffPivot.add(shaft, staffCap, finial);
  armR.userData.hand.add(staffPivot);
  closeGrip(armR.userData.hand, leatherMaterial(0x8a6a52));

  const ledger = mesh(new THREE.BoxGeometry(0.13, 0.17, 0.035), leatherMaterial(0xc4a484));
  ledger.position.set(-0.18, -0.01, -0.14);
  hips.add(ledger);

  const lantern = new THREE.Group();
  lantern.position.set(-0.17, 0.0, 0.01);
  const strap = mesh(new THREE.BoxGeometry(0.016, 0.07, 0.01), leather);
  strap.position.y = -0.035;
  const body = mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.07, 10), brass);
  body.position.y = -0.11;
  const cap = mesh(new THREE.CylinderGeometry(0.02, 0.038, 0.02, 10), brass);
  cap.position.y = -0.065;
  const base = mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.016, 10), brass);
  base.position.y = -0.15;
  const glass = mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.04, 10),
    new THREE.MeshStandardMaterial({
      color: 0xffc27a,
      emissive: new THREE.Color(0xffb15a),
      emissiveIntensity: 1.4,
      roughness: 0.28,
    }),
  );
  glass.position.y = -0.11;
  const lamp = new THREE.PointLight(0xffb15a, 3.2, 7, 2);
  lamp.position.y = -0.11;
  lantern.add(strap, body, cap, base, glass, lamp);
  hips.add(lantern);

  const arc = new THREE.Mesh(
    new THREE.TorusGeometry(1.25, 0.035, 6, 22, Math.PI * 0.8),
    new THREE.MeshBasicMaterial({
      color: 0xf6e7cf,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  arc.rotation.x = Math.PI / 2;
  arc.position.set(0, 1.15, -0.2);
  group.add(arc);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(0.44, 20),
    new THREE.MeshBasicMaterial({ color: 0x1a140f, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0.04;
  group.add(ground);

  return {
    group,
    cloak,
    cloakMat,
    hips,
    torso,
    head,
    hipL,
    hipR,
    armL,
    armR,
    staffPivot,
    arc,
    hipY: HIP_Y,
    skinId: KEPT_SKIN_ID,
  };
}

export function buildAvatar(id = DEFAULT_SKIN_ID) {
  const spec = skinById(id);
  if (spec.id === KEPT_SKIN_ID) return buildSurveyor();
  return buildSkinAvatar(spec.id);
}

export function poseAvatar(rig, time, walk, speed, swingU) {
  if (rig.skinId === KEPT_SKIN_ID) {
    poseSurveyor(rig, time, walk, speed, swingU);
    return;
  }
  poseSkinAvatar(rig, time, walk, speed, swingU);
}

export function poseSurveyor(rig, time, walk, speed, swingU) {
  const step = Math.sin(walk);
  const stride = Math.min(0.5, speed * 0.065);
  const idle = speed < 0.35 ? 1 : 0;

  rig.hips.position.y = HIP_Y + Math.abs(step) * 0.018 * Math.min(1, speed) + Math.sin(time * 1.6) * 0.008 * idle;
  rig.torso.rotation.y = swingU * 0.22;
  rig.torso.rotation.x = speed * 0.02 + swingU * 0.05;
  rig.head.rotation.x = -0.02;

  rig.hipL.rotation.x = step * stride;
  rig.hipR.rotation.x = -step * stride;
  rig.hipL.userData.knee.rotation.x = -Math.max(0.05, Math.max(0, -step) * stride);
  rig.hipR.userData.knee.rotation.x = -Math.max(0.05, Math.max(0, step) * stride);

  rig.armL.rotation.x = -step * stride * 0.45 + 0.04;
  rig.armL.rotation.z = -0.26;
  rig.armL.userData.elbow.rotation.x = 0.22;

  rig.armR.rotation.x = 0.02 + swingU * 0.85;
  rig.armR.rotation.z = 0.3;
  rig.armR.userData.elbow.rotation.x = 0.12 + swingU * 0.35;

  const hand = rig.armR.userData.hand;
  rig.group.updateWorldMatrix(true, true);
  hand.getWorldQuaternion(staffWorld);
  rig.staffPivot.quaternion.copy(staffWorld.invert());

  rig.cloak.rotation.x = 0.04 + speed * 0.02;
  rig.cloak.rotation.z = Math.sin(walk) * 0.03 * Math.min(1, speed);

  rig.arc.material.opacity = swingU * 0.9;
  rig.arc.rotation.z = -0.4 + swingU * 1.4;
}

function buildHead(head, skin, hair, hoodMat) {
  const skull = mesh(new THREE.SphereGeometry(0.118, 18, 16), skin);
  skull.scale.set(0.92, 1.06, 0.94);
  head.add(skull);

  const hairCap = mesh(new THREE.SphereGeometry(0.112, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), hair);
  hairCap.position.set(0, 0.03, 0.01);
  head.add(hairCap);
  const bangs = mesh(new THREE.SphereGeometry(0.07, 12, 8), hair);
  bangs.scale.set(1.15, 0.35, 0.42);
  bangs.position.set(0, 0.05, -0.08);
  head.add(bangs);

  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.4 });
  const iris = new THREE.MeshStandardMaterial({ color: 0x3a4638, roughness: 0.4 });
  const pupil = new THREE.MeshStandardMaterial({ color: 0x161310, roughness: 0.35 });
  for (const side of [-1, 1]) {
    const white = mesh(new THREE.SphereGeometry(0.03, 10, 8), eyeWhite);
    white.scale.set(1.15, 0.9, 0.45);
    white.position.set(side * 0.042, 0.012, -0.1);
    head.add(white);
    const irisMesh = mesh(new THREE.SphereGeometry(0.014, 8, 6), iris);
    irisMesh.position.set(side * 0.042, 0.012, -0.114);
    head.add(irisMesh);
    const pupilMesh = mesh(new THREE.SphereGeometry(0.007, 8, 6), pupil);
    pupilMesh.position.set(side * 0.042, 0.012, -0.132);
    head.add(pupilMesh);
    const brow = mesh(new THREE.BoxGeometry(0.048, 0.01, 0.012), hair);
    brow.position.set(side * 0.044, 0.046, -0.108);
    head.add(brow);
  }
  const nose = mesh(new THREE.SphereGeometry(0.02, 10, 8), skin);
  nose.scale.set(0.7, 1, 1.2);
  nose.position.set(0, -0.016, -0.116);
  head.add(nose);
  const lip = mesh(new THREE.BoxGeometry(0.046, 0.012, 0.014), leatherMaterial(0x8d534c));
  lip.position.set(0, -0.052, -0.106);
  head.add(lip);

  const hood = mesh(hoodGeometry(), hoodMat);
  hood.position.set(0, 0.025, 0.03);
  head.add(hood);
}

function mesh(geometry, material) {
  const item = new THREE.Mesh(geometry, material);
  item.castShadow = true;
  item.receiveShadow = true;
  return item;
}

function torsoGeometry() {
  const points = [
    new THREE.Vector2(0.13, 0.0),
    new THREE.Vector2(0.145, 0.08),
    new THREE.Vector2(0.15, 0.22),
    new THREE.Vector2(0.168, 0.38),
    new THREE.Vector2(0.175, 0.48),
    new THREE.Vector2(0.12, 0.56),
    new THREE.Vector2(0.06, 0.6),
  ];
  return new THREE.LatheGeometry(points, 16);
}

function leg(cloth, bootMat, x) {
  const hip = new THREE.Group();
  hip.position.set(x, -0.02, 0);
  const thigh = mesh(new THREE.CylinderGeometry(0.062, 0.07, 0.4, 12), cloth);
  thigh.position.y = -0.2;
  hip.add(thigh);

  const knee = new THREE.Group();
  knee.position.y = -0.4;
  hip.add(knee);
  hip.userData.knee = knee;

  const shin = mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.34, 12), cloth);
  shin.position.y = -0.15;
  knee.add(shin);

  const boot = mesh(bootGeometry(), bootMat);
  boot.position.y = -0.3;
  knee.add(boot);
  return hip;
}

function arm(sleeve, handMat, side) {
  const shoulder = new THREE.Group();
  shoulder.position.set(side * SHOULDER_X, 0.48, 0);

  const cap = mesh(new THREE.SphereGeometry(0.064, 12, 10), sleeve);
  cap.scale.set(1.08, 0.9, 0.96);
  shoulder.add(cap);

  const upper = mesh(new THREE.CylinderGeometry(0.046, 0.054, 0.3, 12), sleeve);
  upper.position.y = -0.15;
  shoulder.add(upper);

  const elbow = new THREE.Group();
  elbow.position.y = -0.3;
  shoulder.add(elbow);
  shoulder.userData.elbow = elbow;

  const forearm = mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.28, 12), sleeve);
  forearm.position.y = -0.12;
  elbow.add(forearm);

  const hand = new THREE.Group();
  hand.position.y = -0.28;
  elbow.add(hand);
  shoulder.userData.hand = hand;

  if (side < 0) {
    const palm = mesh(new THREE.SphereGeometry(0.038, 10, 8), handMat);
    palm.scale.set(0.8, 1.05, 0.65);
    hand.add(palm);
  }
  return shoulder;
}

function closeGrip(hand, glove) {
  const palm = mesh(new THREE.SphereGeometry(0.036, 10, 8), glove);
  palm.scale.set(0.75, 1.1, 0.7);
  palm.position.set(0.01, 0, -0.012);
  hand.add(palm);
  for (let i = 0; i < 4; i += 1) {
    const finger = mesh(new THREE.TorusGeometry(0.028, 0.01, 6, 10, Math.PI * 1.35), glove);
    finger.position.set(0, -0.01 + i * 0.01, -0.028);
    finger.rotation.y = Math.PI / 2;
    hand.add(finger);
  }
  const thumb = mesh(new THREE.CapsuleGeometry(0.009, 0.028, 3, 6), glove);
  thumb.position.set(-0.026, 0.008, -0.016);
  thumb.rotation.z = 0.85;
  hand.add(thumb);
}

function bootGeometry() {
  const points = [
    new THREE.Vector2(0.001, 0.1),
    new THREE.Vector2(0.052, 0.1),
    new THREE.Vector2(0.058, 0.02),
    new THREE.Vector2(0.07, -0.02),
    new THREE.Vector2(0.062, -0.045),
    new THREE.Vector2(0.03, -0.055),
    new THREE.Vector2(0.001, -0.055),
  ];
  const geo = new THREE.LatheGeometry(points, 12);
  geo.scale(1, 1, 1.35);
  return geo;
}

function cloakGeometry() {
  const rings = 16;
  const segs = 18;
  const positions = [];
  const uvs = [];
  const indices = [];
  const start = -1.15;
  const span = 2.3;

  for (let i = 0; i <= rings; i += 1) {
    const t = i / rings;
    const y = 0.0 - t * 0.62;
    const radius = 0.16 + t * 0.06 + Math.sin(t * Math.PI) * 0.025;
    for (let j = 0; j <= segs; j += 1) {
      const u = j / segs;
      const ang = start + u * span;
      const fold = Math.sin(u * Math.PI * 6 + t * 1.8) * (0.03 + t * 0.05);
      const x = Math.sin(ang) * (radius + fold);
      const z = Math.cos(ang) * (radius + fold * 0.45) + 0.02;
      positions.push(x, y, z);
      uvs.push(u, 1 - t);
    }
  }

  const stride = segs + 1;
  for (let i = 0; i < rings; i += 1) {
    for (let j = 0; j < segs; j += 1) {
      const a = i * stride + j;
      const b = a + stride;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function hoodGeometry() {
  const gap = 1.5;
  const geo = new THREE.SphereGeometry(0.155, 18, 14, -Math.PI / 2 + gap / 2, Math.PI * 2 - gap, 0, Math.PI * 0.76);
  geo.scale(1.02, 1.14, 1.16);
  return geo;
}
