/** The surveyor: a hooded figure with a held staff. Built from original geometry. */

import * as THREE from 'three';
import {
  brassMaterial,
  clothMaterial,
  leatherMaterial,
  sharedGlass,
  skinMaterial,
  woodMaterial,
} from './materials.js';

export function buildSurveyor() {
  const cloakMat = clothMaterial(0x3c5670);
  cloakMat.side = THREE.DoubleSide;
  const lining = clothMaterial(0xa24b3c);
  lining.side = THREE.DoubleSide;
  const tunic = clothMaterial(0xd7c4ae);
  const trousers = clothMaterial(0x3a332c);
  const hoodMat = clothMaterial(0x243848);
  hoodMat.side = THREE.DoubleSide;
  const skin = skinMaterial();
  const leather = leatherMaterial(0x5a3d2c);
  const bootMat = leatherMaterial(0x2c211c);
  const wood = woodMaterial(0xe8d2b8, 1, 4);
  const brass = brassMaterial();
  const hair = clothMaterial(0x3a2a22);

  const group = new THREE.Group();

  const hips = new THREE.Group();
  hips.position.y = 0.94;
  group.add(hips);

  const pelvis = mesh(new THREE.SphereGeometry(0.16, 16, 12), trousers);
  pelvis.scale.set(1.2, 0.78, 0.95);
  pelvis.position.y = -0.01;
  hips.add(pelvis);

  const torso = new THREE.Group();
  hips.add(torso);

  const waist = mesh(new THREE.CylinderGeometry(0.15, 0.165, 0.16, 16), tunic);
  waist.position.y = 0.08;
  torso.add(waist);

  const belly = mesh(new THREE.CylinderGeometry(0.155, 0.15, 0.2, 16), tunic);
  belly.position.y = 0.24;
  torso.add(belly);

  const chest = mesh(new THREE.SphereGeometry(0.175, 16, 12), tunic);
  chest.scale.set(1.18, 0.78, 0.82);
  chest.position.y = 0.4;
  torso.add(chest);

  const shoulders = mesh(new THREE.SphereGeometry(0.16, 16, 12), tunic);
  shoulders.scale.set(1.55, 0.42, 0.78);
  shoulders.position.y = 0.5;
  torso.add(shoulders);
  for (const side of [-1, 1]) {
    const cap = mesh(new THREE.SphereGeometry(0.075, 12, 10), tunic);
    cap.position.set(side * 0.2, 0.5, 0);
    torso.add(cap);
  }

  const neck = mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.12, 12), skin);
  neck.position.y = 0.6;
  torso.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.74;
  torso.add(head);
  buildHead(head, skin, hair, hoodMat);

  const scarf = mesh(new THREE.TorusGeometry(0.088, 0.026, 8, 18), lining);
  scarf.rotation.x = Math.PI / 2.2;
  scarf.position.set(0, 0.57, -0.015);
  torso.add(scarf);

  const cloak = mesh(cloakGeometry(), cloakMat);
  cloak.position.set(0, 0.52, 0.04);
  torso.add(cloak);

  const belt = mesh(new THREE.CylinderGeometry(0.172, 0.176, 0.05, 16), leather);
  belt.position.y = 0.015;
  hips.add(belt);
  const buckle = mesh(new THREE.BoxGeometry(0.05, 0.038, 0.018), brass);
  buckle.position.set(0, 0.015, -0.175);
  hips.add(buckle);

  const hipL = leg(trousers, bootMat, -0.085);
  const hipR = leg(trousers, bootMat, 0.085);
  hips.add(hipL, hipR);

  const armL = arm(tunic, skin, leather, -1);
  const armR = arm(tunic, skin, leather, 1);
  torso.add(armL, armR);

  const staffPivot = new THREE.Group();
  staffPivot.position.set(0, -0.01, -0.035);
  const shaft = mesh(new THREE.CylinderGeometry(0.02, 0.028, 1.72, 10), wood);
  shaft.position.y = 0.38;
  const cap = mesh(new THREE.CylinderGeometry(0.04, 0.044, 0.07, 10), brass);
  cap.position.y = 1.24;
  const grip = mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.14, 10), leather);
  const finial = mesh(new THREE.OctahedronGeometry(0.06, 0), sharedGlass());
  finial.position.y = 1.34;
  staffPivot.add(shaft, cap, grip, finial);
  armR.userData.hand.add(staffPivot);
  closeGrip(armR.userData.hand, leather);

  const ledger = mesh(new THREE.BoxGeometry(0.14, 0.19, 0.04), leatherMaterial(0xc49a78));
  ledger.position.set(-0.2, -0.02, -0.15);
  ledger.rotation.z = 0.1;
  hips.add(ledger);
  const page = mesh(
    new THREE.BoxGeometry(0.1, 0.14, 0.01),
    new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.82 }),
  );
  page.position.set(-0.2, -0.02, -0.176);
  hips.add(page);

  const lantern = new THREE.Group();
  lantern.position.set(-0.19, 0.0, -0.02);
  const strap = mesh(new THREE.BoxGeometry(0.018, 0.09, 0.012), leather);
  strap.position.y = -0.045;
  const hook = mesh(new THREE.TorusGeometry(0.016, 0.004, 6, 10), brass);
  hook.position.y = -0.095;
  const lanternCap = mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.018, 8), brass);
  lanternCap.position.y = -0.12;
  const cage = mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.07, 8, 1, true), brass);
  cage.position.y = -0.16;
  const glass = mesh(
    new THREE.SphereGeometry(0.026, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffc27a,
      emissive: new THREE.Color(0xffb15a),
      emissiveIntensity: 0.9,
      roughness: 0.25,
    }),
  );
  glass.position.y = -0.16;
  const lamp = new THREE.PointLight(0xffb15a, 3.2, 7, 2);
  lamp.position.y = -0.16;
  lantern.add(strap, hook, lanternCap, cage, glass, lamp);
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
    new THREE.CircleGeometry(0.46, 20),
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
  };
}

export function poseSurveyor(rig, time, walk, speed, swingU) {
  const step = Math.sin(walk);
  const stride = Math.min(0.55, speed * 0.07);
  const idle = speed < 0.35 ? 1 : 0;
  const breath = Math.sin(time * 1.6) * 0.01 * idle;

  rig.hips.position.y = 0.94 + Math.abs(step) * 0.02 * Math.min(1, speed) + breath;
  rig.torso.rotation.y = swingU * 0.28;
  rig.torso.rotation.x = speed * 0.025 + swingU * 0.06;
  rig.head.rotation.x = -0.02 + Math.sin(time * 1.6) * 0.015 * idle;

  rig.hipL.rotation.x = step * stride;
  rig.hipR.rotation.x = -step * stride;
  rig.hipL.userData.knee.rotation.x = -Math.max(0.06, Math.max(0, -step) * stride);
  rig.hipR.userData.knee.rotation.x = -Math.max(0.06, Math.max(0, step) * stride);

  rig.armL.rotation.x = step * stride * 0.55 + 0.08;
  rig.armL.rotation.z = 0.28;
  rig.armL.userData.elbow.rotation.x = 0.38 + Math.max(0, step) * 0.1;

  rig.armR.rotation.x = 0.22 + swingU * 0.85 + step * stride * 0.04;
  rig.armR.rotation.z = -0.42;
  rig.armR.userData.elbow.rotation.x = 0.55 + swingU * 0.2;

  rig.staffPivot.rotation.x = -0.72 - swingU * 0.15;
  rig.staffPivot.rotation.z = 0.18 - swingU * 0.55;

  rig.cloak.rotation.x = 0.06 + speed * 0.025 + Math.sin(walk * 0.5) * 0.025;
  rig.cloak.rotation.z = Math.sin(walk) * 0.035 * Math.min(1, speed);

  rig.arc.material.opacity = swingU * 0.9;
  rig.arc.rotation.z = -0.4 + swingU * 1.4;
}

function buildHead(head, skin, hair, hoodMat) {
  const skull = mesh(new THREE.SphereGeometry(0.122, 18, 16), skin);
  skull.scale.set(0.9, 1.08, 0.94);
  head.add(skull);

  const jaw = mesh(new THREE.SphereGeometry(0.09, 14, 10), skin);
  jaw.scale.set(0.95, 0.7, 0.85);
  jaw.position.set(0, -0.055, -0.02);
  head.add(jaw);

  const hairCap = mesh(new THREE.SphereGeometry(0.118, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), hair);
  hairCap.scale.set(0.92, 0.78, 0.95);
  hairCap.position.set(0, 0.035, 0.012);
  head.add(hairCap);
  for (const side of [-1, 1]) {
    const lock = mesh(new THREE.SphereGeometry(0.04, 10, 8), hair);
    lock.scale.set(0.7, 1.15, 0.8);
    lock.position.set(side * 0.09, -0.01, 0.01);
    head.add(lock);
  }
  const bangs = mesh(new THREE.SphereGeometry(0.078, 12, 8), hair);
  bangs.scale.set(1.2, 0.42, 0.5);
  bangs.position.set(0, 0.048, -0.078);
  head.add(bangs);

  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xf7f1e8, roughness: 0.35 });
  const iris = new THREE.MeshStandardMaterial({ color: 0x3d4a38, roughness: 0.4 });
  const pupil = new THREE.MeshStandardMaterial({ color: 0x14110e, roughness: 0.35 });
  for (const side of [-1, 1]) {
    const white = mesh(new THREE.SphereGeometry(0.032, 10, 8), eyeWhite);
    white.scale.set(1.25, 0.95, 0.48);
    white.position.set(side * 0.044, 0.014, -0.1);
    head.add(white);
    const irisMesh = mesh(new THREE.SphereGeometry(0.015, 8, 6), iris);
    irisMesh.position.set(side * 0.042, 0.015, -0.116);
    head.add(irisMesh);
    const pupilMesh = mesh(new THREE.SphereGeometry(0.008, 8, 6), pupil);
    pupilMesh.position.set(side * 0.042, 0.015, -0.124);
    head.add(pupilMesh);
    const brow = mesh(new THREE.BoxGeometry(0.05, 0.01, 0.012), hair);
    brow.position.set(side * 0.044, 0.05, -0.11);
    brow.rotation.z = side * -0.18;
    head.add(brow);
    const ear = mesh(new THREE.SphereGeometry(0.028, 10, 8), skin);
    ear.scale.set(0.45, 0.8, 0.55);
    ear.position.set(side * 0.108, -0.005, 0.0);
    head.add(ear);
  }

  const nose = mesh(new THREE.SphereGeometry(0.024, 10, 8), skin);
  nose.scale.set(0.7, 1.05, 1.35);
  nose.position.set(0, -0.014, -0.12);
  head.add(nose);
  const lip = mesh(new THREE.BoxGeometry(0.05, 0.014, 0.016), leatherMaterial(0x9a534c));
  lip.position.set(0, -0.055, -0.11);
  head.add(lip);

  const hood = mesh(hoodGeometry(), hoodMat);
  hood.position.set(0, 0.03, 0.045);
  head.add(hood);
  const hoodLip = mesh(new THREE.TorusGeometry(0.112, 0.014, 8, 18, Math.PI * 1.15), hoodMat);
  hoodLip.position.set(0, 0.005, -0.055);
  hoodLip.rotation.x = Math.PI / 2.3;
  head.add(hoodLip);
}

function mesh(geometry, material) {
  const item = new THREE.Mesh(geometry, material);
  item.castShadow = true;
  item.receiveShadow = true;
  return item;
}

function leg(cloth, bootMat, x) {
  const hip = new THREE.Group();
  hip.position.set(x, -0.04, 0);

  const hipJoint = mesh(new THREE.SphereGeometry(0.078, 12, 10), cloth);
  hip.add(hipJoint);

  const thigh = mesh(new THREE.CapsuleGeometry(0.072, 0.28, 6, 12), cloth);
  thigh.position.y = -0.2;
  hip.add(thigh);

  const knee = new THREE.Group();
  knee.position.y = -0.4;
  hip.add(knee);
  hip.userData.knee = knee;

  const kneeJoint = mesh(new THREE.SphereGeometry(0.062, 12, 10), cloth);
  knee.add(kneeJoint);

  const shin = mesh(new THREE.CapsuleGeometry(0.056, 0.22, 6, 12), cloth);
  shin.position.y = -0.16;
  knee.add(shin);

  const boot = mesh(bootGeometry(), bootMat);
  boot.position.y = -0.32;
  knee.add(boot);
  const foot = mesh(new THREE.SphereGeometry(0.062, 12, 8), bootMat);
  foot.scale.set(0.8, 0.48, 1.55);
  foot.position.set(0, -0.39, -0.07);
  knee.add(foot);
  const toe = mesh(new THREE.SphereGeometry(0.048, 10, 8), bootMat);
  toe.scale.set(0.85, 0.5, 1.15);
  toe.position.set(0, -0.395, -0.16);
  knee.add(toe);
  const sole = mesh(new THREE.BoxGeometry(0.1, 0.02, 0.26), leatherMaterial(0x1a1410));
  sole.position.set(0, -0.425, -0.06);
  knee.add(sole);
  return hip;
}

function arm(sleeve, skin, glove, side) {
  const shoulder = new THREE.Group();
  shoulder.position.set(side * 0.29, 0.49, 0.02);

  const shoulderJoint = mesh(new THREE.SphereGeometry(0.07, 12, 10), sleeve);
  shoulder.add(shoulderJoint);

  const upper = mesh(new THREE.CapsuleGeometry(0.052, 0.2, 6, 12), sleeve);
  upper.position.y = -0.14;
  shoulder.add(upper);

  const elbow = new THREE.Group();
  elbow.position.y = -0.3;
  shoulder.add(elbow);
  shoulder.userData.elbow = elbow;

  const elbowJoint = mesh(new THREE.SphereGeometry(0.048, 12, 10), sleeve);
  elbow.add(elbowJoint);

  const forearm = mesh(new THREE.CapsuleGeometry(0.042, 0.18, 6, 12), sleeve);
  forearm.position.y = -0.13;
  elbow.add(forearm);

  const hand = new THREE.Group();
  hand.position.y = -0.28;
  elbow.add(hand);
  shoulder.userData.hand = hand;

  if (side < 0) {
    const palm = mesh(new THREE.SphereGeometry(0.042, 10, 8), skin);
    palm.scale.set(0.85, 1.05, 0.7);
    hand.add(palm);
    for (let i = 0; i < 4; i += 1) {
      const finger = mesh(new THREE.CapsuleGeometry(0.009, 0.032, 3, 6), skin);
      finger.position.set((i - 1.5) * 0.015, -0.038, -0.008);
      finger.rotation.x = 0.35;
      hand.add(finger);
    }
  }
  return shoulder;
}

function closeGrip(hand, glove) {
  const palm = mesh(new THREE.SphereGeometry(0.04, 10, 8), glove);
  palm.scale.set(0.8, 1.05, 0.72);
  palm.position.set(0.012, 0, -0.01);
  hand.add(palm);
  for (let i = 0; i < 4; i += 1) {
    const finger = mesh(new THREE.TorusGeometry(0.032, 0.011, 6, 12, Math.PI * 1.35), glove);
    finger.position.set(0, -0.012 + i * 0.012, -0.03);
    finger.rotation.y = Math.PI / 2;
    finger.rotation.z = 0.2;
    hand.add(finger);
  }
  const thumb = mesh(new THREE.CapsuleGeometry(0.01, 0.03, 4, 6), glove);
  thumb.position.set(-0.028, 0.01, -0.02);
  thumb.rotation.z = 0.9;
  thumb.rotation.x = 0.4;
  hand.add(thumb);
}

function bootGeometry() {
  const points = [
    new THREE.Vector2(0.001, 0.12),
    new THREE.Vector2(0.058, 0.12),
    new THREE.Vector2(0.064, 0.04),
    new THREE.Vector2(0.07, -0.01),
    new THREE.Vector2(0.078, -0.035),
    new THREE.Vector2(0.05, -0.05),
    new THREE.Vector2(0.001, -0.05),
  ];
  const shaft = new THREE.LatheGeometry(points, 12);
  const geo = shaft;
  return geo;
}

function cloakGeometry() {
  const rings = 14;
  const segs = 22;
  const positions = [];
  const uvs = [];
  const indices = [];
  const start = -1.05;
  const span = 2.1;

  for (let i = 0; i <= rings; i += 1) {
    const t = i / rings;
    const y = 0.02 - t * 0.62;
    const shoulder = Math.max(0, 1 - t * 3.2);
    const radius = 0.18 + shoulder * 0.06 + t * 0.08 + Math.sin(t * Math.PI) * 0.05;
    for (let j = 0; j <= segs; j += 1) {
      const u = j / segs;
      const ang = start + u * span;
      const fold = Math.sin(ang * 6.0 + t * 2.0) * (0.04 + t * 0.055);
      const drape = Math.sin(t * Math.PI) * 0.035;
      const x = Math.sin(ang) * (radius + fold);
      const z = Math.cos(ang) * (radius + fold * 0.6) + 0.03 + drape;
      positions.push(x, y - drape * t * 0.4, z);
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
  const gap = 1.55;
  const geo = new THREE.SphereGeometry(0.162, 18, 14, -Math.PI / 2 + gap / 2, Math.PI * 2 - gap, 0.0, Math.PI * 0.78);
  geo.scale(1.02, 1.18, 1.2);
  return geo;
}
