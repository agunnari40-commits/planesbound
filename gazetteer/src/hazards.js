import * as THREE from 'three';
import { VENT, WISP, ventState } from './combat.js';
import { VENTS, WISPS, heightAt } from './level.js';
import { saltMaterial, whiteMap } from './materials.js';
import { ventColumnMaterial, wispShellMaterial } from './nodes.js';
import {
  createWispState,
  reviveWisp,
  separateWisps,
  stepWisp,
  strikeWisp,
} from './wisps.js';

export function createHazards(scene) {
  const wisps = WISPS.map((home, index) => makeWisp(scene, home, index));
  const vents = VENTS.map((spec) => makeVent(scene, spec));
  const damage = [];

  function update(dt, player, time, active) {
    damage.length = 0;
    let aggro = false;
    let ventWarn = null;
    for (const wisp of wisps) {
      const event = updateWisp(wisp, dt, player, time, active);
      if (event.aggro) aggro = true;
      if (event.sting) damage.push(event.sting);
    }
    for (let i = 0; i < wisps.length; i += 1) {
      for (let j = i + 1; j < wisps.length; j += 1) {
        separateWisps(wisps[i], wisps[j]);
      }
    }
    for (const vent of vents) {
      const event = updateVent(vent, dt, player, time, active);
      if (event.damage) damage.push(event.damage);
      if (event.warn) ventWarn = event.warn;
    }
    return { damage, aggro, ventWarn, wisps, vents };
  }

  function strike(wisp) {
    const blow = strikeWisp(wisp);
    if (!blow.hit) return blow;
    wisp.shell.material.color.set(0xfff6ea);
    if (blow.dispersed) wisp.group.visible = false;
    return blow;
  }

  function reset() {
    for (const wisp of wisps) {
      reviveWisp(wisp);
      wisp.group.visible = true;
      wisp.shell.material.color.set(0xd9fff0);
    }
    for (const vent of vents) vent.hitId = -1;
  }

  return {
    update,
    strike,
    reset,
    wisps,
    vents,
    noteHit(wisp, x, z, time) {
      wisp.hitFromX = x;
      wisp.hitFromZ = z;
      wisp.time = time;
    },
  };
}

function makeWisp(scene, home, index) {
  const group = new THREE.Group();
  const shellMat = wispShellMaterial(index * 1.7);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 14), shellMat);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xf7fffb }),
  );
  const veil = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 14, 10),
    new THREE.MeshBasicMaterial({
      color: 0xc8f6e4,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.BackSide,
    }),
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.02, 8, 28),
    new THREE.MeshBasicMaterial({
      color: 0xe9fff6,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  const shards = [0, 1, 2, 3].map((n) => {
    const shard = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.07, 0),
      new THREE.MeshBasicMaterial({ color: 0xf4fffb }),
    );
    shard.scale.set(0.7, 1.4, 0.7);
    shard.userData.spin = n;
    group.add(shard);
    return shard;
  });
  const light = new THREE.PointLight(0xd9fff0, 2.2, 6.5, 2);
  group.add(shell, core, veil, ring, light);
  scene.add(group);
  const wisp = {
    ...createWispState(home, index),
    group,
    shell,
    core,
    ring,
    shards,
    light,
  };
  group.position.set(wisp.x, wisp.y, wisp.z);
  return wisp;
}

function updateWisp(wisp, dt, player, time, active) {
  const wasDead = wisp.dead;
  const result = stepWisp(wisp, dt, player, time, active);
  if (wisp.dead) {
    wisp.group.visible = false;
    return result;
  }
  if (wasDead) {
    wisp.group.visible = true;
    wisp.shell.material.color.set(0xd9fff0);
  } else if (wisp.state === 'reeling') {
    wisp.shell.material.color.set(0xfff1df);
  } else if (wisp.state === 'windup') {
    wisp.shell.material.color.set(0xfff6ea);
  } else {
    wisp.shell.material.color.set(0xd9fff0);
  }
  wisp.group.position.set(wisp.x, wisp.y, wisp.z);
  const wind = wisp.state === 'windup';
  wisp.ring.material.opacity = wind ? 0.9 : 0.08;
  const grow = wind ? 1 - Math.max(0, wisp.stateT) / WISP.windup : 0.25;
  wisp.ring.scale.setScalar(0.45 + grow);
  const pulse = 1 + Math.sin(time * 4 + wisp.phase) * 0.05 + (wind ? 0.2 : 0);
  wisp.shell.scale.setScalar(pulse);
  wisp.shards.forEach((shard, index) => {
    const ang = time * 1.5 + index * 1.55;
    const lift = Math.sin(time * 2 + index) * 0.12;
    shard.position.set(Math.cos(ang) * 0.55, lift, Math.sin(ang) * 0.55);
    shard.lookAt(wisp.x, wisp.y + lift, wisp.z);
  });
  if (wisp.light) wisp.light.intensity = wind ? 6.5 : 2.2;
  return result;
}

function makeVent(scene, spec) {
  const group = new THREE.Group();
  const y = heightAt(spec.x, spec.z) + 0.05;
  group.position.set(spec.x, y, spec.z);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.35, VENT.radius, 36),
    new THREE.MeshBasicMaterial({
      color: 0xe07a3d,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  const columnMat = ventColumnMaterial(whiteMap());
  const column = new THREE.Mesh(
    new THREE.CylinderGeometry(VENT.radius * 0.75, VENT.radius * 0.2, 3.4, 16, 1, true),
    columnMat,
  );
  column.position.y = 1.6;
  const lip = new THREE.Mesh(
    new THREE.TorusGeometry(VENT.radius * 0.92, 0.07, 6, 20),
    saltMaterial(0xf3e0cc),
  );
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.04;
  const throat = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 12),
    new THREE.MeshBasicMaterial({ color: 0x2a140e }),
  );
  throat.rotation.x = -Math.PI / 2;
  throat.position.y = 0.03;
  const crystals = saltMaterial(0xfff3e4);
  crystals.emissive = new THREE.Color(0xff7a3a);
  crystals.emissiveIntensity = 0.12;
  for (let i = 0; i < 5; i += 1) {
    const ang = (i / 5) * Math.PI * 2;
    const fang = new THREE.Mesh(new THREE.OctahedronGeometry(0.1 + (i % 2) * 0.04, 0), crystals);
    fang.position.set(Math.cos(ang) * 0.22, 0.12, Math.sin(ang) * 0.22);
    fang.scale.y = 1.8;
    group.add(fang);
  }
  group.add(ring, column, lip, throat);
  scene.add(group);
  return { ...spec, group, ring, column, crystals, prev: 'idle', hitId: -1, y };
}

function updateVent(vent, dt, player, time, active) {
  const state = ventState(time, vent.offset);
  const result = { damage: null, warn: null };
  if (state.stage === 'warn' && vent.prev !== 'warn') {
    result.warn = { x: vent.x, z: vent.z };
  }
  vent.prev = state.stage;
  const dx = player.x - vent.x;
  const dz = player.z - vent.z;
  const dist = Math.hypot(dx, dz);
  if (active && state.stage === 'burst' && dist < VENT.radius && vent.hitId !== state.cycleId && player.health > 0) {
    vent.hitId = state.cycleId;
    const len = dist || 1;
    result.damage = {
      amount: VENT.damage,
      cause: 'vent',
      knockX: (dx / len) * 6,
      knockZ: (dz / len) * 6,
    };
  }
  const warn = state.stage === 'warn';
  const burst = state.stage === 'burst';
  vent.ring.material.opacity = burst ? 0.95 : warn ? 0.35 + state.k * 0.55 : 0.22 + Math.sin(time * 3 + vent.offset) * 0.04;
  vent.ring.material.color.set(burst ? 0xfff0dc : 0xe07a3d);
  vent.ring.scale.setScalar(burst ? 1.12 : warn ? 1 + state.k * 0.2 : 1);
  vent.column.material.opacity = burst ? 0.55 : warn ? 0.08 + state.k * 0.32 : 0.012;
  vent.column.scale.y = burst ? 1.4 : 0.65 + (warn ? state.k * 0.5 : 0);
  vent.crystals.emissiveIntensity = burst ? 1.35 : warn ? 0.2 + state.k * 1.05 : 0.12;
  vent.group.position.y = vent.y + (burst ? Math.sin(time * 30) * 0.02 : 0);
  return result;
}
