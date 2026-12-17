import * as THREE from 'three';
import { VENT, WISP, ventState } from './combat.js';
import { MIN_WALK_Y, PLAY_RADIUS, VENTS, WISPS, heightAt } from './level.js';
import { saltMaterial, whiteMap } from './materials.js';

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
        separate(wisps[i], wisps[j]);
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
    if (wisp.dead || wisp.state === 'reeling') return { hit: false, dispersed: false };
    wisp.hp -= 1;
    wisp.state = 'reeling';
    wisp.stateT = 0.28;
    const awayX = wisp.x - (wisp.hitFromX ?? wisp.x);
    const awayZ = wisp.z - (wisp.hitFromZ ?? wisp.z);
    const len = Math.hypot(awayX, awayZ) || 1;
    wisp.kx = (awayX / len) * 9;
    wisp.kz = (awayZ / len) * 9;
    wisp.shell.material.color.set(0xfff6ea);
    let dispersed = false;
    if (wisp.hp <= 0) {
      wisp.dead = true;
      wisp.respawnAt = wisp.time + WISP.respawn;
      wisp.group.visible = false;
      dispersed = true;
    }
    return { hit: true, dispersed, x: wisp.x, y: wisp.y, z: wisp.z };
  }

  function reset() {
    for (const wisp of wisps) revive(wisp);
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
  const shellMat = new THREE.MeshBasicMaterial({
    color: 0xd9fff0,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  shellMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uPhase = { value: index * 1.7 };
    shader.vertexShader = `uniform float uTime;\nuniform float uPhase;\n${shader.vertexShader.replace(
      '#include <begin_vertex>',
      `vec3 transformed = position + normal * (
        sin(uTime * 2.4 + position.y * 7.0 + uPhase) * 0.07 +
        sin(uTime * 3.1 + position.x * 8.0) * 0.035
      );`,
    )}`;
    shellMat.userData.shader = shader;
  };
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
    id: home.id,
    group,
    shell,
    core,
    ring,
    shards,
    light,
    homeX: home.x,
    homeZ: home.z,
    x: home.x,
    z: home.z,
    y: heightAt(home.x, home.z) + 1.3,
    hp: WISP.hp,
    dead: false,
    respawnAt: 0,
    state: 'wander',
    stateT: 0,
    stingWait: 0,
    wanderT: index,
    wx: home.x,
    wz: home.z,
    kx: 0,
    kz: 0,
    phase: index * 1.7,
    time: 0,
  };
  group.position.set(wisp.x, wisp.y, wisp.z);
  return wisp;
}

function revive(wisp) {
  wisp.dead = false;
  wisp.hp = WISP.hp;
  wisp.x = wisp.homeX;
  wisp.z = wisp.homeZ;
  wisp.state = 'wander';
  wisp.stateT = 0;
  wisp.stingWait = 0.4;
  wisp.group.visible = true;
  wisp.shell.material.color.set(0xd9fff0);
}

function tryMove(wisp, dx, dz) {
  const nx = wisp.x + dx;
  const nz = wisp.z + dz;
  if (Math.hypot(nx, nz) > PLAY_RADIUS - 1) return;
  if (heightAt(nx, nz) < MIN_WALK_Y) return;
  wisp.x = nx;
  wisp.z = nz;
}

function moveToward(wisp, tx, tz, speed, dt) {
  const dx = tx - wisp.x;
  const dz = tz - wisp.z;
  const len = Math.hypot(dx, dz);
  if (len < 0.12) return;
  tryMove(wisp, (dx / len) * speed * dt, (dz / len) * speed * dt);
}

function separate(a, b) {
  if (a.dead || b.dead) return;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const d = Math.hypot(dx, dz);
  if (d > 1.4 || d < 0.001) return;
  const push = (1.4 - d) * 0.15;
  tryMove(a, (-dx / d) * push, (-dz / d) * push);
  tryMove(b, (dx / d) * push, (dz / d) * push);
}

function updateWisp(wisp, dt, player, time, active) {
  wisp.time = time;
  const result = { aggro: false, sting: null };
  if (wisp.dead) {
    wisp.group.visible = false;
    if (time >= wisp.respawnAt) {
      const away = Math.hypot(player.x - wisp.homeX, player.z - wisp.homeZ);
      if (away > WISP.reviveClearance) revive(wisp);
    }
    return result;
  }
  const dx = player.x - wisp.x;
  const dz = player.z - wisp.z;
  const dist = Math.hypot(dx, dz) || 0.001;
  const playerHome = Math.hypot(player.x - wisp.homeX, player.z - wisp.homeZ);
  const sees = active && player.health > 0 && dist < WISP.aggro && playerHome < WISP.leash + 1;

  if (wisp.state === 'reeling') {
    wisp.stateT -= dt;
    tryMove(wisp, wisp.kx * dt, wisp.kz * dt);
    wisp.kx *= Math.exp(-7 * dt);
    wisp.kz *= Math.exp(-7 * dt);
    if (wisp.stateT <= 0) wisp.state = sees ? 'chase' : 'wander';
    wisp.shell.material.color.set(0xfff1df);
  } else if (sees) {
    result.aggro = true;
    wisp.stingWait = Math.max(0, wisp.stingWait - dt);
    if (dist < WISP.stingRange && wisp.stingWait <= 0) {
      if (wisp.state !== 'windup') {
        wisp.state = 'windup';
        wisp.stateT = WISP.windup;
      }
      wisp.stateT -= dt;
      if (wisp.stateT <= 0) {
        wisp.state = 'chase';
        wisp.stingWait = 1.25;
        result.sting = {
          amount: WISP.damage,
          cause: 'wisp',
          knockX: (dx / dist) * 7,
          knockZ: (dz / dist) * 7,
        };
      }
    } else {
      wisp.state = 'chase';
      moveToward(wisp, player.x, player.z, WISP.speed, dt);
    }
    wisp.shell.material.color.set(wisp.state === 'windup' ? 0xfff6ea : 0xd9fff0);
  } else {
    wisp.state = 'wander';
    wisp.wanderT -= dt;
    if (wisp.wanderT <= 0) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 1.2 + Math.random() * 3.2;
      wisp.wx = wisp.homeX + Math.cos(ang) * rad;
      wisp.wz = wisp.homeZ + Math.sin(ang) * rad;
      wisp.wanderT = 2 + Math.random() * 2.4;
    }
    const homeD = Math.hypot(wisp.x - wisp.homeX, wisp.z - wisp.homeZ);
    if (homeD > WISP.leash * 0.8) moveToward(wisp, wisp.homeX, wisp.homeZ, 2.4, dt);
    else moveToward(wisp, wisp.wx, wisp.wz, 1.15, dt);
    wisp.shell.material.color.set(0xd9fff0);
  }

  wisp.y = heightAt(wisp.x, wisp.z) + 1.28 + Math.sin(time * 2.1 + wisp.phase) * 0.16;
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
  if (wisp.shell.material.userData.shader) {
    wisp.shell.material.userData.shader.uniforms.uTime.value = time;
  }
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
  const columnMat = new THREE.MeshBasicMaterial({
    color: 0xffb27a,
    map: whiteMap(),
    transparent: true,
    opacity: 0.05,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  columnMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.fragmentShader = `uniform float uTime;\n${shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float heat = 0.75 + 0.25 * sin(vMapUv.y * 22.0 - uTime * 5.0) * sin(vMapUv.x * 18.0 + uTime * 2.0);
      diffuseColor.rgb *= heat;`,
    )}`;
    columnMat.userData.shader = shader;
  };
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
  if (vent.column.material.userData.shader) {
    vent.column.material.userData.shader.uniforms.uTime.value = time;
  }
  vent.group.position.y = vent.y + (burst ? Math.sin(time * 30) * 0.02 : 0);
  return result;
}
