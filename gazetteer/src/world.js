import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ARCH,
  FIRE,
  ORCHARD,
  PALETTE,
  PLACES,
  POOL,
  PROPS,
  STAIR,
  TOWER,
  WAYMARKS,
  WHITE_ROOM,
  field,
  heightAt,
  pathDistance,
  stairBottomY,
  stairFloorAt,
} from './level.js';
import { clay, toon } from './materials.js';

const SUN_OFFSET = new THREE.Vector3(-38, 30, 16);

export function createWorld(scene, renderer, particles) {
  renderer.shadowMap.enabled = false;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  scene.fog = new THREE.FogExp2(PALETTE.fog, 0.0072);
  scene.background = new THREE.Color(PALETTE.fog);
  scene.add(buildSky());

  const sea = buildSea();
  scene.add(sea.mesh);

  const terrain = buildTerrain();
  scene.add(terrain);

  const rockMats = [clay(0x6a635c), clay(0x556068), clay(0x7a5344)];
  const rockGeos = [
    new THREE.DodecahedronGeometry(1, 0),
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.BoxGeometry(1.1, 0.7, 0.9),
  ];
  for (const rock of PROPS.rocks) {
    const mesh = new THREE.Mesh(rockGeos[rock.variant], rockMats[rock.variant]);
    mesh.position.set(rock.x, rock.y + rock.s * 0.35, rock.z);
    mesh.scale.setScalar(rock.s);
    mesh.rotation.set(rock.tilt, rock.rot, rock.tilt * 0.4);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  const bark = clay(0x4a4038);
  for (const snag of PROPS.snags) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, snag.h, 5), bark);
    trunk.position.set(snag.x, snag.y + snag.h * 0.45, snag.z);
    trunk.rotation.z = Math.sin(snag.rot) * 0.12;
    trunk.rotation.y = snag.rot;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, snag.h * 0.45, 4), bark);
    arm.position.set(0.2, snag.h * 0.25, 0);
    arm.rotation.z = 0.9;
    trunk.add(arm);
    scene.add(trunk);
  }

  const grass = buildGrass();
  scene.add(grass);
  const shards = buildShards();
  scene.add(shards);

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xd7f4f8,
    emissive: 0x145864,
    emissiveIntensity: 0.65,
    roughness: 0.12,
    metalness: 0.04,
    transparent: true,
    opacity: 0.88,
  });
  const trees = [];
  const layout = [
    [2.5, 4.6, 1.1],
    [3.15, 6.5, 1.45],
    [3.8, 5.1, 1],
    [4.45, 7.2, 1.35],
    [5.15, 4.8, 0.95],
    [5.8, 6.3, 1.25],
    [1.85, 7.6, 1.15],
  ];
  for (const [ang, rad, scale] of layout) {
    const x = ORCHARD.x + Math.cos(ang) * rad;
    const z = ORCHARD.z + Math.sin(ang) * rad;
    trees.push(addGlassTree(scene, glassMat, x, z, scale));
  }

  const bell = buildBell();
  scene.add(bell.group);
  const spire = buildSpire();
  scene.add(spire.group);
  const arch = buildArch();
  scene.add(arch.group);
  const plinths = PLACES.map((place) => {
    const plinth = buildPlinth(place);
    scene.add(plinth.group);
    return plinth;
  });
  buildCairn(scene, rockMats[0]);
  buildWaymarks(scene);
  buildWhiteRoom(scene);

  const hemi = new THREE.HemisphereLight(0xfff1e4, 0x6e5a48, 1.7);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe0c2, 3.4);
  scene.add(sun);
  scene.add(sun.target);

  const fireLight = new THREE.PointLight(0xff9340, 7, 11, 2);
  const fireY = heightAt(FIRE.x, FIRE.z);
  fireLight.position.set(FIRE.x, fireY + 0.7, FIRE.z);
  scene.add(fireLight);
  const orchardLight = { intensity: 0 };
  const bellLight = { intensity: 0 };

  const ember = new THREE.Color(0xffb15a);
  const dust = new THREE.Color(0xf3e6d2);
  const focus = new THREE.Vector3();

  function update(dt, state) {
    const time = state.time;
    sea.uniforms.uTime.value = time;
    bell.pivot.rotation.z = Math.sin(time * 0.65) * 0.07;
    for (const tree of trees) {
      tree.rotation.z = Math.sin(time * 0.8 + tree.position.x) * 0.025;
      for (const shard of tree.userData.shards) {
        shard.rotation.y += dt * 0.25;
        shard.rotation.x = Math.sin(time + shard.position.y) * 0.08;
      }
    }
    focus.set(state.focus.x, state.focus.y, state.focus.z);
    sun.position.set(focus.x + SUN_OFFSET.x, focus.y + SUN_OFFSET.y, focus.z + SUN_OFFSET.z);
    sun.target.position.copy(focus);
    fireLight.intensity = 6.2 + Math.sin(time * 9) * 0.5 + Math.sin(time * 23) * 0.25;
    const done = state.complete;
    for (const plinth of plinths) {
      const on = state.charted.has(plinth.id);
      const channeling = state.channelId === plinth.id ? state.channel : 0;
      plinth.column.visible = on || channeling > 0.02;
      plinth.column.material.opacity = on ? 0.28 : channeling * 0.45;
      plinth.column.scale.y = on ? 1 : 0.35 + channeling;
      plinth.ring.material.opacity = on ? 1 : 0.35 + channeling * 0.6;
      plinth.light.intensity = on ? 8 : 1.4 + channeling * 4;
      plinth.beacon.scale.setScalar(on ? 1 : 0.45 + Math.sin(time * 2 + plinth.phase) * 0.08);
    }
    spire.lamp.intensity = state.charted.has('spire') ? 14 : 4 + Math.sin(time * 1.5) * 0.4;
    arch.glow.intensity = done ? 16 : 0.15;
    arch.shaft.material.opacity = done ? 0.16 + Math.sin(time * 2) * 0.03 : 0;
    for (const rune of arch.runes) rune.material.emissiveIntensity = done ? 0.9 : 0;
    orchardLight.intensity = state.charted.has('orchard') ? 14 : 6;
    bellLight.intensity = state.charted.has('bell') ? 13 : 5;

    if (particles && Math.random() < dt * 24) {
      particles.spawn(
        FIRE.x + (Math.random() - 0.5) * 0.35,
        fireY + 0.25,
        FIRE.z + (Math.random() - 0.5) * 0.35,
        (Math.random() - 0.5) * 0.35,
        1.1 + Math.random() * 0.8,
        (Math.random() - 0.5) * 0.35,
        0.45 + Math.random() * 0.35,
        ember,
        0.2,
      );
    }
    const aboveWild = focus.y > heightAt(focus.x, focus.z) + 3;
    if (particles && !aboveWild && Math.random() < dt * 16) {
      particles.spawn(
        focus.x + (Math.random() - 0.5) * 16,
        focus.y + 1 + Math.random() * 3.5,
        focus.z + (Math.random() - 0.5) * 16,
        (Math.random() - 0.5) * 0.25,
        0.12 + Math.random() * 0.2,
        (Math.random() - 0.5) * 0.25,
        2.2 + Math.random(),
        dust,
        -0.02,
      );
    }
  }

  return { update, plinths };
}

function buildSky() {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSun: { value: SUN_OFFSET.clone().normalize() },
      uHorizon: { value: new THREE.Color(PALETTE.horizon) },
      uZenith: { value: new THREE.Color(PALETTE.zenith) },
      uMid: { value: new THREE.Color(PALETTE.midSky) },
      uBelow: { value: new THREE.Color(PALETTE.below) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vDir = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 uSun;
      uniform vec3 uHorizon;
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uBelow;
      void main() {
        vec3 dir = normalize(vDir);
        float h = dir.y;
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.18, h));
        col = mix(col, uZenith, smoothstep(0.12, 0.72, h));
        col = mix(uBelow, col, smoothstep(-0.18, 0.04, h));
        float sun = pow(max(dot(dir, uSun), 0.0), 220.0);
        col += vec3(1.0, 0.78, 0.55) * sun * 1.4;
        float halo = pow(max(dot(dir, uSun), 0.0), 8.0);
        col += vec3(0.85, 0.45, 0.28) * halo * 0.35;
        vec3 moonDir = normalize(vec3(0.45, 0.32, -0.55));
        float moon = pow(max(dot(dir, moonDir), 0.0), 280.0);
        col += vec3(0.85, 0.9, 1.0) * moon;
        float bands = sin(dir.x * 7.0 + dir.z * 5.0) * sin(dir.z * 9.0 - dir.x * 2.0);
        float cloud = smoothstep(0.45, 0.85, bands) * smoothstep(0.02, 0.16, h) * smoothstep(0.45, 0.18, h);
        col = mix(col, vec3(0.95, 0.78, 0.68), cloud * 0.28);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(380, 28, 18), material);
  sky.frustumCulled = false;
  return sky;
}

function buildSea() {
  const uniforms = { uTime: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: `
      uniform float uTime;
      varying float vWave;
      varying vec3 vPos;
      void main() {
        vec3 p = position;
        float w = sin(p.x * 0.16 + uTime * 0.75) * 0.11;
        w += cos(p.z * 0.13 - uTime * 0.55) * 0.09;
        w += sin((p.x + p.z) * 0.33 + uTime * 1.2) * 0.035;
        p.y += w;
        vWave = w;
        vec4 world = modelMatrix * vec4(p, 1.0);
        vPos = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      varying float vWave;
      varying vec3 vPos;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vPos);
        float fres = pow(1.0 - max(viewDir.y, 0.0), 2.4);
        vec3 deep = vec3(0.09, 0.22, 0.26);
        vec3 shallow = vec3(0.42, 0.58, 0.56);
        vec3 col = mix(deep, shallow, fres);
        col = mix(col, vec3(0.91, 0.84, 0.74), smoothstep(0.1, 0.2, vWave) * 0.55);
        gl_FragColor = vec4(col, 0.9);
      }
    `,
  });
  const geometry = new THREE.PlaneGeometry(240, 240, 36, 36);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = -0.48;
  return { mesh, uniforms };
}

function buildTerrain() {
  const geometry = new THREE.PlaneGeometry(200, 200, 64, 64);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const y = heightAt(x, z);
    position.setY(i, y);
    paintGround(color, x, z, y);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

const SAND = new THREE.Color(PALETTE.sand);
const BONE = new THREE.Color(PALETTE.bone);
const SAGE = new THREE.Color(PALETTE.sage);
const SHALE = new THREE.Color(PALETTE.shale);
const WET = new THREE.Color(PALETTE.wet);
const DEEP = new THREE.Color(PALETTE.deep);
const GLASS = new THREE.Color(PALETTE.glass);
const RUST = new THREE.Color(PALETTE.rust);
const BRINE = new THREE.Color(0xd7c4a4);

function paintGround(color, x, z, y) {
  color.copy(SAND);
  const patch = field(x, z);
  if (patch > 0.58) color.lerp(SAGE, Math.min(0.7, (patch - 0.58) * 1.8));
  const slope = Math.hypot(heightAt(x + 0.8, z) - heightAt(x - 0.8, z), heightAt(x, z + 0.8) - heightAt(x, z - 0.8)) / 1.6;
  if (slope > 0.42) color.lerp(SHALE, Math.min(1, (slope - 0.42) * 1.4));
  if (y < 0.6) color.lerp(WET, Math.min(1, (0.6 - y) * 1.3));
  if (y < 0) color.lerp(DEEP, 0.85);
  if (pathDistance(x, z) < 4.4 && y > 0.3) color.lerp(BONE, 0.5);
  const orchard = Math.hypot(x - ORCHARD.x, z - ORCHARD.z);
  if (orchard < 12) color.lerp(GLASS, (1 - orchard / 12) * 0.4);
  const pool = Math.hypot(x - POOL.x, z - POOL.z);
  if (pool < 14) color.lerp(BRINE, (1 - pool / 14) * 0.35);
  const spire = Math.hypot(x - TOWER.x, z - TOWER.z);
  if (spire < 16 && y > 0) color.lerp(BONE, (1 - spire / 16) * 0.45);
  if (patch > 0.92 && y > 0.45 && slope < 0.5) color.lerp(RUST, 0.4);
}

function buildGrass() {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  geometry.translate(0, 0.5, 0);
  const mesh = new THREE.InstancedMesh(geometry, clay(0xe4dcc8), PROPS.grasses.length);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  PROPS.grasses.forEach((blade, index) => {
    dummy.position.set(blade.x, blade.y, blade.z);
    dummy.rotation.y = blade.rot;
    dummy.scale.set(blade.w, blade.h, blade.w * 0.45);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    tint.copy(blade.shade > 0.55 ? SAGE : BONE);
    mesh.setColorAt(index, tint);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}

function buildShards() {
  const geometry = new THREE.IcosahedronGeometry(1, 0);
  const material = new THREE.MeshStandardMaterial({
    color: 0xd5f6fb,
    emissive: 0x1a6874,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.82,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, PROPS.shards.length);
  const dummy = new THREE.Object3D();
  PROPS.shards.forEach((shard, index) => {
    dummy.position.set(shard.x, shard.y + shard.s * 0.4, shard.z);
    dummy.rotation.set(shard.rot, shard.rot * 0.7, shard.rot * 0.3);
    dummy.scale.setScalar(shard.s);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  });
  return mesh;
}

function addGlassTree(scene, material, x, z, scale) {
  const group = new THREE.Group();
  const y = heightAt(x, z);
  group.position.set(x, y, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * scale, 0.11 * scale, 1.2 * scale, 5), clay(0x3a342c));
  trunk.position.y = 0.6 * scale;
  group.add(trunk);
  const shards = [];
  for (let i = 0; i < 3; i += 1) {
    const shard = new THREE.Mesh(new THREE.IcosahedronGeometry(0.52 * scale * (1 - i * 0.18), 0), material);
    shard.position.set(Math.sin(i * 2.2) * 0.18, (1.45 + i * 0.78) * scale, Math.cos(i * 1.7) * 0.12);
    group.add(shard);
    shards.push(shard);
  }
  group.userData.shards = shards;
  scene.add(group);
  return group;
}

function buildBell() {
  const group = new THREE.Group();
  const floor = heightAt(POOL.x, POOL.z);
  group.position.set(POOL.x, 0, POOL.z);
  const postMat = clay(0x5c5148);
  for (const side of [-0.85, 0.85]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.4, 6), postMat);
    post.position.set(side, floor + 2.7, 0);
    post.castShadow = true;
    group.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.14), postMat);
  beam.position.set(0, floor + 5.3, 0);
  beam.castShadow = true;
  group.add(beam);
  const pivot = new THREE.Group();
  pivot.position.set(0, floor + 5.15, 0);
  const points = [];
  for (let i = 0; i <= 14; i += 1) {
    const t = i / 14;
    const y = -t * 3.1;
    let radius = 0.18;
    if (t < 0.12) radius = 0.12 + t;
    else if (t < 0.72) radius = 0.55 + Math.sin((t - 0.12) * 5.2) * 0.22;
    else radius = 0.85 + (t - 0.72) * 1.6;
    points.push(new THREE.Vector2(radius, y));
  }
  const bell = new THREE.Mesh(
    new THREE.LatheGeometry(points, 20),
    new THREE.MeshStandardMaterial({
      color: 0x8d5a34,
      roughness: 0.34,
      metalness: 0.74,
      emissive: 0x4a240c,
      emissiveIntensity: 0.35,
    }),
  );
  bell.castShadow = true;
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), toon(0x2a241e));
  clapper.position.y = -2.5;
  pivot.add(bell, clapper);
  group.add(pivot);
  return { group, pivot };
}

function buildSpire() {
  const group = new THREE.Group();
  const base = heightAt(TOWER.x, TOWER.z);
  group.position.set(TOWER.x, base, TOWER.z);
  const stone = clay(0xe7e0d2);
  const dark = clay(0xb7b0a4);
  const tiers = [
    [1.55, 4.2],
    [1.15, 3.6],
    [0.78, 3.2],
    [0.42, 2.8],
  ];
  let y = 0;
  for (let i = 0; i < tiers.length; i += 1) {
    const [radius, height] = tiers[i];
    const tier = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius, height, 6), i % 2 ? dark : stone);
    tier.position.y = y + height / 2;
    tier.castShadow = true;
    tier.receiveShadow = true;
    group.add(tier);
    y += height;
  }
  const lamp = { intensity: 4 };
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshBasicMaterial({ color: 0xfff6e8 }),
  );
  gem.position.y = y + 0.2;
  group.add(gem);
  return { group, lamp };
}

function buildArch() {
  const group = new THREE.Group();
  const y = heightAt(ARCH.x, ARCH.z);
  group.position.set(ARCH.x, y, ARCH.z);
  const stone = clay(0xd9d0c0);
  for (const side of [-2.2, 2.2]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 4.8, 0.85), stone);
    pillar.position.set(side, 2.4, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.55, 0.9), stone);
  lintel.position.y = 5.05;
  lintel.castShadow = true;
  group.add(lintel);
  const runes = [];
  for (const side of [-2.2, 2.2]) {
    const rune = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.7, 0.08), toon(0xc4552a));
    rune.position.set(side, 2.3, -0.44);
    rune.material.emissive = new THREE.Color(0xffb15a);
    rune.material.emissiveIntensity = 0;
    group.add(rune);
    runes.push(rune);
  }
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.7, 9, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffc48a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  shaft.position.y = 6.2;
  group.add(shaft);
  const glow = { intensity: 0 };
  return { group, runes, shaft, glow };
}

function buildPlinth(place) {
  const group = new THREE.Group();
  const y = heightAt(place.x, place.z);
  group.position.set(place.x, y, place.z);
  const stone = clay(0xd5cec0);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.92, 0.9, 7), stone);
  base.position.y = 0.45;
  base.castShadow = true;
  base.receiveShadow = true;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 7), clay(0x8d8478));
  cap.position.y = 0.96;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.035, 6, 28),
    new THREE.MeshBasicMaterial({ color: place.tint, transparent: true, opacity: 0.4 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  const column = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.7, 7.5, 8, 1, true),
    new THREE.MeshBasicMaterial({
      color: place.tint,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  column.position.y = 4.2;
  const beacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshBasicMaterial({ color: place.tint }),
  );
  beacon.position.y = 1.7;
  const light = { intensity: 1.4 };
  group.add(base, cap, ring, column, beacon);
  return { group, ring, column, light, beacon, id: place.id, phase: place.x * 0.1 };
}

function whiteMat(emissiveIntensity) {
  return new THREE.MeshStandardMaterial({
    color: 0xf4f4f4,
    emissive: 0xffffff,
    emissiveIntensity,
    roughness: 0.86,
    metalness: 0,
    fog: false,
  });
}

function buildWhiteRoom(scene) {
  const room = new THREE.Group();
  const floorMat = whiteMat(0.22);
  const wallMat = whiteMat(0.16);
  const ceilMat = whiteMat(0.42);
  const { x, z, floor, ceiling, halfX, halfZ, wall, doorHalf } = WHITE_ROOM;
  const innerH = ceiling - floor;

  const slab = new THREE.Mesh(new THREE.BoxGeometry(halfX * 2, 0.28, halfZ * 2), floorMat);
  slab.position.set(x, floor - 0.14, z);
  room.add(slab);

  const ceilingSlab = new THREE.Mesh(new THREE.BoxGeometry(halfX * 2, 0.24, halfZ * 2), ceilMat);
  ceilingSlab.position.set(x, ceiling + 0.12, z);
  room.add(ceilingSlab);

  const wallY = floor + innerH / 2;
  const south = new THREE.Mesh(new THREE.BoxGeometry(halfX * 2, innerH, wall), wallMat);
  south.position.set(x, wallY, z + halfZ - wall / 2);
  const east = new THREE.Mesh(new THREE.BoxGeometry(wall, innerH, halfZ * 2), wallMat);
  east.position.set(x + halfX - wall / 2, wallY, z);
  const west = new THREE.Mesh(new THREE.BoxGeometry(wall, innerH, halfZ * 2), wallMat);
  west.position.set(x - halfX + wall / 2, wallY, z);
  room.add(south, east, west);

  const northZ = z - halfZ + wall / 2;
  const sideW = halfX - doorHalf;
  const left = new THREE.Mesh(new THREE.BoxGeometry(sideW, innerH, wall), wallMat);
  left.position.set(x - halfX + sideW / 2, wallY, northZ);
  const right = new THREE.Mesh(new THREE.BoxGeometry(sideW, innerH, wall), wallMat);
  right.position.set(x + halfX - sideW / 2, wallY, northZ);
  const lintelH = innerH - WHITE_ROOM.doorHeight;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorHalf * 2, lintelH, wall), wallMat);
  lintel.position.set(x, ceiling - lintelH / 2, northZ);
  room.add(left, right, lintel);

  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.08, 1.6),
    new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }),
  );
  lamp.position.set(x, ceiling - 0.06, z);
  room.add(lamp);

  const fill = new THREE.PointLight(0xffffff, 5.5, 14, 2);
  fill.position.set(x, floor + 2.3, z);
  scene.add(fill);
  const door = new THREE.PointLight(0xffffff, 3.2, 11, 2);
  door.position.set(STAIR.x, floor + 2.1, STAIR.zTop - 0.2);
  scene.add(door);

  const stepMat = whiteMat(0.2);
  const steps = 32;
  const span = STAIR.zTop - STAIR.zBottom;
  for (let i = 0; i < steps; i += 1) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const z0 = STAIR.zTop - span * t0;
    const z1 = STAIR.zTop - span * t1;
    const y0 = stairFloorAt(STAIR.x, z0);
    const y1 = stairFloorAt(STAIR.x, Math.max(STAIR.zBottom, z1));
    const depth = Math.abs(z0 - z1) + 0.02;
    const rise = Math.max(0.08, y0 - y1);
    const height = rise + 0.12;
    const tread = new THREE.Mesh(new THREE.BoxGeometry(STAIR.halfWidth * 2, height, depth), stepMat);
    tread.position.set(STAIR.x, (y0 + y1) / 2 - height / 2, (z0 + z1) / 2);
    room.add(tread);
  }

  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.45, 0.22), wallMat);
    post.position.set(side * STAIR.halfWidth, floor + 0.72, STAIR.zTop - 0.2);
    room.add(post);
  }

  const yBot = stairBottomY();
  const railLen = Math.hypot(span, STAIR.yTop - yBot);
  const tilt = -Math.atan2(STAIR.yTop - yBot, span);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, railLen), wallMat);
    rail.position.set(side * (STAIR.halfWidth - 0.08), (STAIR.yTop + yBot) / 2 + 0.92, (STAIR.zTop + STAIR.zBottom) / 2);
    rail.rotation.x = tilt;
    const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, railLen), wallMat);
    stringer.position.set(side * (STAIR.halfWidth - 0.06), (STAIR.yTop + yBot) / 2 - 0.05, (STAIR.zTop + STAIR.zBottom) / 2);
    stringer.rotation.x = tilt;
    room.add(rail, stringer);
  }

  const mat = new THREE.Mesh(new THREE.BoxGeometry(STAIR.halfWidth * 2 + 0.4, 0.08, 1.8), floorMat);
  mat.position.set(STAIR.x, heightAt(STAIR.x, STAIR.zBottom) + 0.05, STAIR.zBottom - 0.7);
  room.add(mat);

  scene.add(room);
}

function buildCairn(scene, material) {
  const y = heightAt(FIRE.x, FIRE.z);
  for (let i = 0; i < 7; i += 1) {
    const ang = (i / 7) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), material);
    stone.position.set(FIRE.x + Math.cos(ang) * 0.82, y + 0.12, FIRE.z + Math.sin(ang) * 0.82);
    stone.castShadow = true;
    stone.receiveShadow = true;
    scene.add(stone);
  }
}

function buildWaymarks(scene) {
  const stone = clay(0xcfc6b6);
  for (const mark of WAYMARKS) {
    const group = new THREE.Group();
    group.position.set(mark.x, mark.y, mark.z);
    const pile = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), stone);
    pile.position.y = 0.16;
    pile.castShadow = true;
    const chip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.1, 0),
      new THREE.MeshBasicMaterial({ color: mark.tint }),
    );
    chip.position.y = 0.42;
    group.add(pile, chip);
    scene.add(group);
  }
}
