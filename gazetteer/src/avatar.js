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
  const bootMat = leatherMaterial(0x2a211c);
  const wood = woodMaterial(0xe8d2b8, 1, 4);
  const brass = brassMaterial();
  const hair = clothMaterial(0x2a2118);

  const group = new THREE.Group();

  const hips = new THREE.Group();
  hips.position.y = 0.94;
  group.add(hips);

  const pelvis = mesh(new THREE.SphereGeometry(0.15, 14, 10), trousers);
  pelvis.scale.set(1.15, 0.72, 0.9);
  pelvis.position.y = -0.02;
  hips.add(pelvis);

  const torso = new THREE.Group();
  hips.add(torso);

  const belly = mesh(new THREE.CylinderGeometry(0.145, 0.16, 0.28, 12), tunic);
  belly.position.y = 0.16;
  torso.add(belly);

  const chest = mesh(new THREE.SphereGeometry(0.17, 14, 12), tunic);
  chest.scale.set(1.15, 0.85, 0.78);
  chest.position.y = 0.38;
  torso.add(chest);

  const shoulders = mesh(new THREE.SphereGeometry(0.2, 14, 10), tunic);
  shoulders.scale.set(1.28, 0.4, 0.7);
  shoulders.position.y = 0.5;
  torso.add(shoulders);

  const neck = mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.1, 10), skin);
  neck.position.y = 0.58;
  torso.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.72;
  torso.add(head);

  const skull = mesh(new THREE.SphereGeometry(0.125, 16, 14), skin);
  skull.scale.set(0.92, 1.05, 0.96);
  head.add(skull);

  const hairCap = mesh(new THREE.SphereGeometry(0.128, 14, 10), hair);
  hairCap.scale.set(0.94, 0.72, 0.9);
  hairCap.position.set(0, 0.04, 0.02);
  head.add(hairCap);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1c1814, roughness: 0.4 });
  for (const side of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.018, 8, 6), eyeMat);
    eye.position.set(side * 0.042, 0.02, -0.108);
    head.add(eye);
    const brow = mesh(new THREE.BoxGeometry(0.04, 0.01, 0.012), hair);
    brow.position.set(side * 0.044, 0.048, -0.112);
    brow.rotation.z = side * -0.15;
    head.add(brow);
  }
  const nose = mesh(new THREE.SphereGeometry(0.022, 8, 6), skin);
  nose.scale.set(0.7, 0.85, 1.15);
  nose.position.set(0, -0.01, -0.12);
  head.add(nose);
  const mouth = mesh(new THREE.BoxGeometry(0.046, 0.01, 0.012), leatherMaterial(0x8a4a42));
  mouth.position.set(0, -0.048, -0.112);
  head.add(mouth);

  const hood = mesh(hoodGeometry(), hoodMat);
  hood.position.set(0, 0.03, 0.03);
  head.add(hood);
  const hoodLip = mesh(new THREE.TorusGeometry(0.118, 0.016, 8, 18, Math.PI * 1.2), hoodMat);
  hoodLip.position.set(0, 0.0, -0.05);
  hoodLip.rotation.y = Math.PI / 2;
  hoodLip.rotation.x = 0.2;
  head.add(hoodLip);

  const scarf = mesh(new THREE.TorusGeometry(0.09, 0.028, 8, 16), lining);
  scarf.rotation.x = Math.PI / 2.15;
  scarf.position.set(0, 0.56, -0.02);
  torso.add(scarf);

  const cloak = mesh(cloakGeometry(), cloakMat);
  cloak.position.y = 0.5;
  torso.add(cloak);
  const hem = mesh(new THREE.TorusGeometry(0.28, 0.012, 6, 18, Math.PI * 1.55), lining);
  hem.rotation.x = Math.PI / 2;
  hem.rotation.z = Math.PI * 0.22;
  hem.position.y = -0.48;
  cloak.add(hem);

  const belt = mesh(new THREE.CylinderGeometry(0.168, 0.172, 0.055, 14), leather);
  belt.position.y = 0.02;
  hips.add(belt);
  const buckle = mesh(new THREE.BoxGeometry(0.055, 0.042, 0.02), brass);
  buckle.position.set(0, 0.02, -0.17);
  hips.add(buckle);

  const hipL = leg(trousers, bootMat, -0.09);
  const hipR = leg(trousers, bootMat, 0.09);
  hips.add(hipL, hipR);

  const armL = arm(tunic, skin, leather, -1);
  const armR = arm(tunic, skin, leather, 1);
  torso.add(armL, armR);

  const staffPivot = new THREE.Group();
  staffPivot.position.set(0, -0.01, -0.02);
  staffPivot.rotation.z = 0.08;
  staffPivot.rotation.x = 0.12;
  const shaft = mesh(new THREE.CylinderGeometry(0.022, 0.03, 1.72, 8), wood);
  shaft.position.y = 0.42;
  const cap = mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.08, 8), brass);
  cap.position.y = 1.28;
  const wrap = mesh(new THREE.TorusGeometry(0.034, 0.01, 6, 12), lining);
  wrap.position.y = 0.08;
  wrap.rotation.x = Math.PI / 2;
  const grip = mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 8), leather);
  grip.position.y = 0.02;
  const finial = mesh(new THREE.OctahedronGeometry(0.065, 0), sharedGlass());
  finial.position.y = 1.4;
  staffPivot.add(shaft, cap, wrap, grip, finial);
  armR.userData.hand.add(staffPivot);

  const ledger = mesh(new THREE.BoxGeometry(0.15, 0.2, 0.045), leatherMaterial(0xc49a78));
  ledger.position.set(-0.2, 0.02, -0.16);
  ledger.rotation.z = 0.12;
  hips.add(ledger);
  const page = mesh(
    new THREE.BoxGeometry(0.11, 0.15, 0.01),
    new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.82 }),
  );
  page.position.set(-0.2, 0.02, -0.188);
  hips.add(page);
  const strap = mesh(new THREE.BoxGeometry(0.15, 0.028, 0.055), lining);
  strap.position.set(-0.2, 0.02, -0.175);
  hips.add(strap);
  const clasp = mesh(new THREE.SphereGeometry(0.016, 8, 6), brass);
  clasp.position.set(-0.2, 0.02, -0.21);
  hips.add(clasp);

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

  const lantern = new THREE.PointLight(0xffb15a, 4, 8, 2);
  lantern.position.set(-0.2, 1.02, -0.12);
  const glass = mesh(
    new THREE.SphereGeometry(0.045, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffc27a,
      emissive: new THREE.Color(0xffb15a),
      emissiveIntensity: 0.9,
      roughness: 0.25,
    }),
  );
  glass.position.copy(lantern.position);
  const cage = mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.1, 6, 1, true), brass);
  cage.position.copy(lantern.position);
  hips.add(lantern, glass, cage);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(0.48, 20),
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
  const stride = Math.min(0.62, speed * 0.075);
  const idle = speed < 0.35 ? 1 : 0;
  const breath = Math.sin(time * 1.6) * 0.012 * idle;

  rig.hips.position.y = 0.94 + Math.abs(step) * 0.025 * Math.min(1, speed) + breath;
  rig.torso.rotation.y = swingU * 0.35;
  rig.torso.rotation.x = speed * 0.03 + swingU * 0.08;
  rig.head.rotation.x = -0.04 + Math.sin(time * 1.6) * 0.02 * idle;

  rig.hipL.rotation.x = step * stride;
  rig.hipR.rotation.x = -step * stride;
  rig.hipL.userData.knee.rotation.x = Math.max(0, -step) * stride * 0.9;
  rig.hipR.userData.knee.rotation.x = Math.max(0, step) * stride * 0.9;

  rig.armL.rotation.x = -step * stride * 0.7 - 0.08;
  rig.armL.rotation.z = 0.12;
  rig.armL.userData.elbow.rotation.x = -0.35 - Math.max(0, step) * 0.15;

  rig.armR.rotation.x = -0.35 - swingU * 1.05 + step * stride * 0.12;
  rig.armR.rotation.z = -0.42 - swingU * 0.2;
  rig.armR.userData.elbow.rotation.x = -0.7 - swingU * 0.4;

  rig.staffPivot.rotation.x = 0.05 - swingU * 0.35;
  rig.staffPivot.rotation.z = -0.15 - swingU * 1.05;

  rig.cloak.rotation.x = 0.04 + speed * 0.02 + Math.sin(walk * 0.5) * 0.03;
  rig.cloak.rotation.z = Math.sin(walk) * 0.04 * Math.min(1, speed);

  rig.arc.material.opacity = swingU * 0.9;
  rig.arc.rotation.z = -0.4 + swingU * 1.4;
}

function mesh(geometry, material) {
  const item = new THREE.Mesh(geometry, material);
  item.castShadow = true;
  item.receiveShadow = true;
  return item;
}

function leg(cloth, bootMat, x) {
  const hip = new THREE.Group();
  hip.position.set(x, -0.02, 0);
  const thigh = mesh(new THREE.CapsuleGeometry(0.085, 0.26, 5, 10), cloth);
  thigh.position.y = -0.2;
  hip.add(thigh);

  const knee = new THREE.Group();
  knee.position.y = -0.4;
  hip.add(knee);
  hip.userData.knee = knee;

  const shin = mesh(new THREE.CapsuleGeometry(0.068, 0.24, 5, 10), cloth);
  shin.position.y = -0.18;
  knee.add(shin);

  const boot = mesh(new THREE.BoxGeometry(0.13, 0.12, 0.22), bootMat);
  boot.position.set(0, -0.38, -0.03);
  knee.add(boot);
  const toe = mesh(new THREE.SphereGeometry(0.065, 8, 6), bootMat);
  toe.scale.set(1, 0.72, 1.2);
  toe.position.set(0, -0.4, -0.13);
  knee.add(toe);
  return hip;
}

function arm(sleeve, skin, glove, side) {
  const shoulder = new THREE.Group();
  shoulder.position.set(side * 0.3, 0.5, 0);
  const upper = mesh(new THREE.CapsuleGeometry(0.062, 0.18, 5, 10), sleeve);
  upper.position.y = -0.14;
  shoulder.add(upper);

  const elbow = new THREE.Group();
  elbow.position.y = -0.3;
  shoulder.add(elbow);
  shoulder.userData.elbow = elbow;

  const forearm = mesh(new THREE.CapsuleGeometry(0.05, 0.16, 5, 10), sleeve);
  forearm.position.y = -0.13;
  elbow.add(forearm);

  const hand = new THREE.Group();
  hand.position.y = -0.28;
  elbow.add(hand);
  shoulder.userData.hand = hand;

  const palm = mesh(new THREE.SphereGeometry(0.05, 10, 8), side > 0 ? glove : skin);
  palm.scale.set(0.9, 1.15, 0.75);
  hand.add(palm);
  for (let i = 0; i < 4; i += 1) {
    const finger = mesh(new THREE.CapsuleGeometry(0.01, 0.035, 3, 6), side > 0 ? glove : skin);
    finger.position.set((i - 1.5) * 0.016, -0.04, -0.01);
    finger.rotation.x = side > 0 ? 1.25 : 0.25;
    hand.add(finger);
  }
  const thumb = mesh(new THREE.CapsuleGeometry(0.011, 0.028, 3, 6), side > 0 ? glove : skin);
  thumb.position.set(side * -0.03, -0.01, -0.02);
  thumb.rotation.z = side * 0.8;
  hand.add(thumb);
  return shoulder;
}

function cloakGeometry() {
  const rings = 12;
  const segs = 18;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const start = Math.PI + 0.62;
  const span = Math.PI * 2 - 1.24;

  for (let i = 0; i <= rings; i += 1) {
    const t = i / rings;
    const y = 0.04 - t * 0.52;
    const radius = 0.17 + t * 0.13 + Math.sin(t * Math.PI) * 0.03;
    for (let j = 0; j <= segs; j += 1) {
      const u = j / segs;
      const ang = start + u * span;
      const fold = Math.sin(ang * 6) * 0.018 * t;
      const x = Math.sin(ang) * (radius + fold);
      const z = Math.cos(ang) * (radius + fold) * 0.92;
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
  const gap = 1.15;
  const geo = new THREE.SphereGeometry(0.168, 18, 14, -Math.PI / 2 + gap / 2, Math.PI * 2 - gap, 0.02, Math.PI * 0.72);
  geo.scale(1.0, 1.16, 1.22);
  return geo;
}
