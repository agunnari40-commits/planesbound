import * as THREE from 'three';
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightTexturesLib } from 'three/addons/lights/RectAreaLightTexturesLib.js';
import { archShaftMaterial, markBloom, seaMaterial, skyMaterial } from './nodes.js';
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
import { buildCoast } from './coast.js';
import { createRoomLook, whiteRoomSurface } from './room-look.js';
import { buildStrata } from './strata.js';
import {
  barkMaterial,
  brassMaterial,
  bronzeMaterial,
  causticMaterial,
  carvedRock,
  flameMaterial,
  foliageMaterial,
  groundMaterial,
  limestoneMaterial,
  saltMaterial,
  sharedGlass,
  stoneMaterial,
  whiteMap,
  woodMaterial,
} from './materials.js';

const SUN_OFFSET = new THREE.Vector3(-38, 30, 16);

export function createWorld(scene, renderer, camera, particles) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  THREE.RectAreaLightNode.setLTC(RectAreaLightTexturesLib.init());
  const sun = new THREE.DirectionalLight(0xffe0c2, 2.75);
  sun.position.copy(SUN_OFFSET);
  sun.castShadow = true;
  const shadowSize = renderer.backend?.isWebGPUBackend === true ? 2048 : 1024;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.bias = -0.00018;
  sun.shadow.normalBias = 0.045;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 2000;
  const csm = new CSMShadowNode(sun, {
    cascades: 3,
    maxFar: 128,
    mode: 'practical',
  });
  csm.fade = false;
  csm.lightMargin = 200;
  sun.shadow.shadowNode = csm;
  scene.add(sun);
  scene.add(sun.target);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.62;
  pmrem.dispose();

  scene.fog = new THREE.FogExp2(PALETTE.fog, 0.0082);
  scene.background = new THREE.Color(PALETTE.fog);
  const sky = buildSky();
  scene.add(sky);

  const sea = buildSea();
  scene.add(sea);

  const terrain = buildTerrain();
  scene.add(terrain);

  const rockMats = [
    stoneMaterial(0xb3a79a),
    stoneMaterial(0x9aabae),
    stoneMaterial(0xc2a090),
  ];
  rockMats[0].color.setHex(0x6e6258);
  rockMats[1].color.setHex(0x556266);
  rockMats[1].flatShading = false;
  rockMats[1].roughness = 0.84;
  rockMats[2].color.setHex(0x7a5848);
  const rockGeos = [carvedRock(1.7), carvedRock(4.2), carvedRock(8.1)];
  for (const rock of PROPS.rocks) {
    const mesh = new THREE.Mesh(rockGeos[rock.variant], rockMats[rock.variant]);
    mesh.position.set(rock.x, rock.y + rock.s * 0.18, rock.z);
    if (rock.variant === 2) mesh.scale.set(rock.s * 1.18, rock.s * 0.58, rock.s * 1.02);
    else mesh.scale.set(rock.s * 1.06, rock.s * 0.78, rock.s * 0.96);
    mesh.rotation.set(rock.tilt, rock.rot, rock.tilt * 0.4);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  const bark = barkMaterial(0x4a382c);
  for (const snag of PROPS.snags) {
    scene.add(buildSnag(snag, bark));
  }

  const foliage = foliageMaterial();
  const grass = buildGrass(foliage.material);
  scene.add(grass);
  scene.add(buildScrub(foliage.material));
  scene.add(buildGroundCover(foliage.material));
  scene.add(buildCarpet(foliage.material));
  scene.add(buildPebbles());
  const shards = buildShards();
  scene.add(shards);

  const glassMat = sharedGlass();
  const orchardMat = orchardGlass();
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
    trees.push(addGlassTree(scene, orchardMat, x, z, scale * 1.7));
  }
  const bell = buildBell();
  scene.add(bell.group);
  const spire = buildSpire();
  scene.add(spire.group);
  markBloom(spire.gem.material);
  const arch = buildArch();
  scene.add(arch.group);
  markBloom(arch.shaft.material);
  for (const rune of arch.runes) markBloom(rune.material);
  const plinths = PLACES.map((place) => {
    const plinth = buildPlinth(place);
    scene.add(plinth.group);
    markBloom(plinth.beacon.material);
    return plinth;
  });
  const cairn = buildCairn(scene, stoneMaterial(0x6a5c52));
  buildWaymarks(scene);
  const hemi = new THREE.HemisphereLight(0xfff1e4, 0x6e5344, 0.92);
  scene.add(hemi);
  const rim = new THREE.DirectionalLight(0x8eb4c9, 0.42);
  scene.add(rim);
  scene.add(rim.target);
  const whiteRoom = buildWhiteRoom(scene, { sun, hemi, rim });
  markBloom(whiteRoom.lamp.material);
  scene.add(buildPool());
  buildStrata(scene);
  buildCoast(scene);

  const fireY = heightAt(FIRE.x, FIRE.z);
  const fireLight = new THREE.PointLight(0xff9340, 6.4, 12, 2);
  fireLight.position.set(FIRE.x, fireY + 0.7, FIRE.z);
  scene.add(fireLight);

  const orchardLight = new THREE.PointLight(0xb7e7ef, 1.05, 16, 2);
  orchardLight.position.set(ORCHARD.x, heightAt(ORCHARD.x, ORCHARD.z) + 2.6, ORCHARD.z);
  scene.add(orchardLight);
  const bellLight = new THREE.PointLight(0xe7a15a, 0.85, 14, 2);
  bellLight.position.set(POOL.x, heightAt(POOL.x, POOL.z) + 4.2, POOL.z);
  scene.add(bellLight);

  const ember = new THREE.Color(0xffb15a);
  const dust = new THREE.Color(0xf3e6d2);
  const spark = new THREE.Color(0xd7f4f8);
  const focus = new THREE.Vector3();
  function update(dt, state) {
    const time = state.time;
    bell.pivot.rotation.z = Math.sin(time * 0.65) * 0.07;
    cairn.flame.rotation.y = time * 0.8;
    for (const tree of trees) {
      tree.rotation.z = Math.sin(time * 0.8 + tree.position.x) * 0.025;
      for (const shard of tree.userData.shards) {
        shard.rotation.y += dt * 0.25;
        shard.rotation.x = Math.sin(time + shard.position.y) * 0.08;
      }
    }
    focus.set(state.focus.x, state.focus.y, state.focus.z);
    rim.position.set(focus.x - SUN_OFFSET.x * 0.35, focus.y + 12, focus.z - SUN_OFFSET.z);
    rim.target.position.copy(focus);
    fireLight.intensity = 6.2 + Math.sin(time * 9) * 0.5 + Math.sin(time * 23) * 0.25;
    const done = state.complete;
    for (const plinth of plinths) {
      const on = state.charted.has(plinth.id);
      const channeling = state.channelId === plinth.id ? state.channel : 0;
      plinth.column.visible = on || channeling > 0.02;
      plinth.column.material.opacity = on ? 0.28 : channeling * 0.45;
      plinth.column.scale.y = on ? 1 : 0.35 + channeling;
      plinth.ring.material.opacity = on ? 1 : 0.35 + channeling * 0.6;
      plinth.light.intensity = on ? 2.6 : 0.45 + channeling * 1.6;
      plinth.beacon.scale.setScalar(on ? 1 : 0.45 + Math.sin(time * 2 + plinth.phase) * 0.08);
    }
    spire.lamp.intensity = state.charted.has('spire') ? 3.4 : 1.15 + Math.sin(time * 1.5) * 0.18;
    spire.gem.rotation.y = time * 0.35;
    arch.glow.intensity = done ? 5.2 : 0;
    arch.shaft.material.opacity = done ? 0.16 + Math.sin(time * 2) * 0.03 : 0;
    for (const rune of arch.runes) rune.material.emissiveIntensity = done ? 0.9 : 0;
    orchardLight.intensity = state.charted.has('orchard') ? 2.8 : 1.05;
    bellLight.intensity = state.charted.has('bell') ? 2.6 : 0.85;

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
    if (particles && Math.random() < dt * 5) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 2 + Math.random() * 7;
      particles.spawn(
        ORCHARD.x + Math.cos(ang) * rad,
        heightAt(ORCHARD.x, ORCHARD.z) + 0.6 + Math.random() * 1.4,
        ORCHARD.z + Math.sin(ang) * rad,
        0,
        0.15,
        0,
        1.6,
        spark,
        -0.02,
      );
    }
  }

  function bindShadows() {}

  return {
    update,
    plinths,
    csm,
    bindShadows,
    applyRoomStyle: whiteRoom.apply,
    syncIsleLight: whiteRoom.syncIsleLight,
  };
}

function buildSky() {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), skyMaterial(PALETTE));
  sky.frustumCulled = false;
  return sky;
}

function buildSea() {
  const geometry = new THREE.PlaneGeometry(900, 900, 48, 48);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, seaMaterial());
  mesh.position.y = -0.48;
  mesh.renderOrder = 2;
  return mesh;
}

function buildTerrain() {
  const geometry = new THREE.PlaneGeometry(200, 200, 168, 168);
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
  const mesh = new THREE.Mesh(geometry, groundMaterial());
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
const SOIL = new THREE.Color(0x6a5340);
const MEADOW = new THREE.Color(0x5f7048);
const DUNE = new THREE.Color(0x8a704c);

function paintGround(color, x, z, y) {
  color.copy(SAND);
  color.offsetHSL(0.01, 0.14, -0.06);
  const grain = field(x * 3.1, z * 3.1);
  color.offsetHSL(0.004, 0.05, (grain - 0.5) * 0.1);
  const soil = field(x * 0.38 + 9, z * 0.38 - 4);
  if (soil > 0.5) color.lerp(SOIL, Math.min(0.48, (soil - 0.5) * 1.3));
  const patch = field(x, z);
  if (patch > 0.42) color.lerp(MEADOW, Math.min(0.52, (patch - 0.42) * 1.2));
  const meadow = field(x * 0.18 - 6, z * 0.18 + 3);
  if (meadow > 0.5 && y > 0.45) color.lerp(MEADOW, Math.min(0.4, (meadow - 0.5) * 1.15));
  const dune = field(x * 0.11 + 2, z * 0.11 - 8);
  if (dune < 0.36 && y > 0.4) color.lerp(DUNE, Math.min(0.28, (0.36 - dune) * 1.2));
  const slope = Math.hypot(heightAt(x + 0.8, z) - heightAt(x - 0.8, z), heightAt(x, z + 0.8) - heightAt(x, z - 0.8)) / 1.6;
  if (slope > 0.36) color.lerp(SHALE, Math.min(1, (slope - 0.36) * 1.5));
  if (y < 0.7) color.lerp(WET, Math.min(1, (0.7 - y) * 1.2));
  if (y < 0) color.lerp(DEEP, 0.85);
  if (pathDistance(x, z) < 4.6 && y > 0.3) color.lerp(BONE, 0.42);
  const orchard = Math.hypot(x - ORCHARD.x, z - ORCHARD.z);
  if (orchard < 12) color.lerp(GLASS, (1 - orchard / 12) * 0.4);
  const pool = Math.hypot(x - POOL.x, z - POOL.z);
  if (pool < 14) color.lerp(BRINE, (1 - pool / 14) * 0.35);
  const spire = Math.hypot(x - TOWER.x, z - TOWER.z);
  if (spire < 16 && y > 0) color.lerp(BONE, (1 - spire / 16) * 0.45);
  if (patch > 0.92 && y > 0.45 && slope < 0.5) color.lerp(RUST, 0.4);
}

function tuftGeometry() {
  const positions = [];
  const normals = [];
  const uvs = [];
  const push = (yaw, tilt, reach, width, length, lift) => {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const ct = Math.cos(tilt);
    const st = Math.sin(tilt);
    const local = [
      [-width * 0.35, 0, 0],
      [width * 0.35, 0, 0],
      [width, length * 0.38, 0],
      [-width, length * 0.38, 0],
      [width * 0.55, length * 0.78, 0],
      [-width * 0.55, length * 0.78, 0],
      [0, length, 0],
    ];
    const uv = [[0.35, 0], [0.65, 0], [1, 0.38], [0, 0.38], [0.75, 0.78], [0.25, 0.78], [0.5, 1]];
    const place = (p) => {
      const y = p[1] * ct;
      const z = reach + p[1] * st;
      return [p[0] * cy - z * sy, y + lift, p[0] * sy + z * cy];
    };
    const pts = local.map(place);
    const n = place([0, 0.2, 1]);
    const o = place([0, 0, 0]);
    const nx = n[0] - o[0];
    const ny = n[1] - o[1] + 0.35;
    const nz = n[2] - o[2];
    const nl = Math.hypot(nx, ny, nz) || 1;
    for (const i of [0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5, 5, 4, 6]) {
      positions.push(pts[i][0], pts[i][1], pts[i][2]);
      normals.push(nx / nl, ny / nl, nz / nl);
      uvs.push(uv[i][0], uv[i][1]);
    }
  };
  const leaves = [
    [0.2, 0.85, 0.08, 0.16, 0.42, 0.02],
    [1.0, 0.7, 0.1, 0.14, 0.36, 0.04],
    [1.8, 0.95, 0.07, 0.15, 0.4, 0.01],
    [2.6, 0.62, 0.11, 0.13, 0.32, 0.05],
    [3.4, 0.8, 0.09, 0.15, 0.38, 0.02],
    [4.2, 0.55, 0.12, 0.12, 0.3, 0.06],
    [5.0, 0.9, 0.08, 0.14, 0.34, 0.03],
    [5.7, 0.68, 0.1, 0.13, 0.28, 0.04],
    [0.6, 1.05, 0.04, 0.11, 0.26, 0.08],
    [2.2, 1.1, 0.03, 0.1, 0.24, 0.1],
    [3.9, 1.0, 0.04, 0.11, 0.22, 0.09],
    [5.3, 1.15, 0.02, 0.09, 0.2, 0.11],
  ];
  for (const leaf of leaves) push(...leaf);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

function buildGrass(material) {
  const mesh = new THREE.InstancedMesh(tuftGeometry(), material, PROPS.grasses.length);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  PROPS.grasses.forEach((blade, index) => {
    dummy.position.set(blade.x, blade.y, blade.z);
    dummy.rotation.y = blade.rot;
    dummy.scale.set(blade.w * 9.4, blade.h * 1.55, blade.w * 9.4);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    if (blade.shade > 0.72) tint.setHex(0x6f8a52);
    else if (blade.shade > 0.4) tint.setHex(0x9a7a4c);
    else tint.setHex(0xb89a68);
    mesh.setColorAt(index, tint);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

function buildScrub(material) {
  const spots = [];
  let seed = 29;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let guard = 0;
  while (spots.length < 140 && guard < 7000) {
    guard += 1;
    const x = (rnd() * 2 - 1) * 56;
    const z = (rnd() * 2 - 1) * 58;
    if (pathDistance(x, z) < 3.8) continue;
    const y = heightAt(x, z);
    if (y < 0.6 || y > 3.1) continue;
    if (Math.hypot(x - POOL.x, z - POOL.z) < POOL.radius + 1.5) continue;
    spots.push({ x, z, y, rot: rnd() * Math.PI, h: 0.5 + rnd() * 0.55, w: 0.28 + rnd() * 0.28 });
  }
  const mesh = new THREE.InstancedMesh(tuftGeometry(), material, Math.max(1, spots.length));
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  spots.forEach((spot, index) => {
    dummy.position.set(spot.x, spot.y, spot.z);
    dummy.rotation.y = spot.rot;
    dummy.scale.set(spot.w * 4.1, spot.h * 1.6, spot.w * 4.1);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    tint.setHex(index % 2 ? 0x6a7c48 : 0x8a6840);
    mesh.setColorAt(index, tint);
  });
  mesh.count = spots.length;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

function buildGroundCover(material) {
  const spots = [];
  let seed = 71;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let guard = 0;
  while (spots.length < 560 && guard < 14000) {
    guard += 1;
    const x = (rnd() * 2 - 1) * 54;
    const z = (rnd() * 2 - 1) * 56;
    if (pathDistance(x, z) < 2.4) continue;
    const y = heightAt(x, z);
    if (y < 0.45 || y > 3.2) continue;
    if (Math.hypot(x - POOL.x, z - POOL.z) < POOL.radius + 1.2) continue;
    if (Math.hypot(x - FIRE.x, z - FIRE.z) < 2.2) continue;
    spots.push({
      x,
      z,
      y,
      rot: rnd() * Math.PI,
      h: 0.28 + rnd() * 0.34,
      w: 0.22 + rnd() * 0.22,
      shade: rnd(),
    });
  }
  const mesh = new THREE.InstancedMesh(tuftGeometry(), material, Math.max(1, spots.length));
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  spots.forEach((spot, index) => {
    dummy.position.set(spot.x, spot.y, spot.z);
    dummy.rotation.y = spot.rot;
    dummy.scale.set(spot.w * 4.4, spot.h * 1.55, spot.w * 4.4);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    tint.setHex(spot.shade > 0.55 ? 0x738654 : 0xa88858);
    mesh.setColorAt(index, tint);
  });
  mesh.count = spots.length;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

function buildCarpet(material) {
  const spots = [];
  let seed = 191;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let guard = 0;
  while (spots.length < 1600 && guard < 20000) {
    guard += 1;
    const x = (rnd() * 2 - 1) * 56;
    const z = (rnd() * 2 - 1) * 58;
    if (pathDistance(x, z) < 2.1) continue;
    const y = heightAt(x, z);
    if (y < 0.4 || y > 3.3) continue;
    if (Math.hypot(x - POOL.x, z - POOL.z) < POOL.radius + 0.9) continue;
    if (Math.hypot(x - FIRE.x, z - FIRE.z) < 1.8) continue;
    spots.push({
      x,
      z,
      y,
      rot: rnd() * Math.PI,
      h: 0.22 + rnd() * 0.28,
      w: 0.16 + rnd() * 0.18,
      shade: rnd(),
    });
  }
  const mesh = new THREE.InstancedMesh(tuftGeometry(), material, Math.max(1, spots.length));
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  spots.forEach((spot, index) => {
    dummy.position.set(spot.x, spot.y, spot.z);
    dummy.rotation.y = spot.rot;
    dummy.scale.set(spot.w * 12, spot.h * 2.6, spot.w * 12);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    tint.setHex(spot.shade > 0.62 ? 0x6d844c : spot.shade > 0.32 ? 0x8d7348 : 0xa89062);
    mesh.setColorAt(index, tint);
  });
  mesh.count = spots.length;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

function buildPebbles() {
  const spots = [];
  let seed = 113;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let guard = 0;
  while (spots.length < 220 && guard < 8000) {
    guard += 1;
    const x = (rnd() * 2 - 1) * 52;
    const z = (rnd() * 2 - 1) * 54;
    const y = heightAt(x, z);
    if (y < 0.35 || y > 3.4) continue;
    if (Math.hypot(x - POOL.x, z - POOL.z) < POOL.radius + 0.8) continue;
    spots.push({
      x,
      z,
      y,
      rot: rnd() * Math.PI,
      s: 0.1 + rnd() * 0.22,
      shade: rnd(),
    });
  }
  const material = stoneMaterial(0x6a5c50);
  const mesh = new THREE.InstancedMesh(carvedRock(5.5), material, Math.max(1, spots.length));
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  spots.forEach((spot, index) => {
    dummy.position.set(spot.x, spot.y + spot.s * 0.28, spot.z);
    dummy.rotation.set(spot.rot * 0.2, spot.rot, spot.rot * 0.15);
    dummy.scale.set(spot.s * 1.3, spot.s * 0.55, spot.s);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    tint.setHex(spot.shade > 0.5 ? 0x7a6a58 : 0x9a8268);
    mesh.setColorAt(index, tint);
  });
  mesh.count = spots.length;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

function orchardGlass() {
  return new THREE.MeshStandardMaterial({
    color: 0x4aa8a2,
    roughness: 0.28,
    metalness: 0.04,
    transparent: false,
    opacity: 1,
    emissive: 0x163e40,
    emissiveIntensity: 0.16,
    side: THREE.DoubleSide,
  });
}

function buildShards() {
  const material = sharedGlass();
  const mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 1), material, PROPS.shards.length);
  const dummy = new THREE.Object3D();
  PROPS.shards.forEach((shard, index) => {
    dummy.position.set(shard.x, shard.y + shard.s * 0.4, shard.z);
    dummy.rotation.set(shard.rot, shard.rot * 0.7, shard.rot * 0.3);
    dummy.scale.setScalar(shard.s);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

function glassLeaf(scale) {
  const geo = new THREE.BufferGeometry();
  const w = 0.2 * scale;
  const h = 0.34 * scale;
  const positions = new Float32Array([
    0, 0, 0,
    w, h * 0.45, 0.02 * scale,
    0, h, 0,
    -w, h * 0.45, -0.02 * scale,
    0, h * 0.45, 0.06 * scale,
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([
    0.5, 0,
    1, 0.45,
    0.5, 1,
    0, 0.45,
    0.5, 0.45,
  ], 2));
  geo.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]);
  geo.computeVertexNormals();
  return geo;
}

function addGlassTree(scene, material, x, z, scale) {
  const group = new THREE.Group();
  const y = heightAt(x, z);
  group.position.set(x, y, z);
  const wood = woodMaterial(0x4a382c, 1, 2);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07 * scale, 0.14 * scale, 2.35 * scale, 8),
    wood,
  );
  trunk.position.y = 1.18 * scale;
  trunk.castShadow = true;
  group.add(trunk);
  const shards = [];
  const leafGeo = glassLeaf(scale);
  for (let b = 0; b < 5; b += 1) {
    const ang = b * 1.26;
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022 * scale, 0.042 * scale, 1.15 * scale, 6),
      wood,
    );
    branch.position.set(Math.sin(ang) * 0.38 * scale, (1.35 + (b % 3) * 0.16) * scale, Math.cos(ang) * 0.38 * scale);
    branch.rotation.set(0.85, ang, 0.15);
    branch.castShadow = true;
    group.add(branch);
  }
  for (let i = 0; i < 72; i += 1) {
    const ang = i * 0.29;
    const ring = i % 4;
    const reach = (0.18 + ring * 0.18 + (i % 3) * 0.04) * scale;
    const leaf = new THREE.Mesh(leafGeo, material);
    leaf.position.set(
      Math.sin(ang) * reach,
      (1.48 + ring * 0.22 + (i % 5) * 0.04) * scale,
      Math.cos(ang) * reach,
    );
    leaf.rotation.set(0.55 + ring * 0.1, ang, 0.15);
    leaf.castShadow = true;
    group.add(leaf);
    shards.push(leaf);
  }
  group.userData.shards = shards;
  scene.add(group);
  return group;
}

function buildSnag(snag, material) {
  const group = new THREE.Group();
  group.position.set(snag.x, snag.y, snag.z);
  group.rotation.y = snag.rot;
  const trunk = new THREE.Mesh(knottyTrunk(snag.h, 0.12, 0.26), material);
  trunk.position.y = snag.h * 0.5;
  trunk.rotation.z = Math.sin(snag.rot) * 0.08;
  trunk.castShadow = true;
  group.add(trunk);
  const limbs = [
    [0.55, snag.h * 0.62, 0.08, 0.95, snag.h * 0.48, 0.055, 0.09],
    [-0.48, snag.h * 0.7, -0.1, -1.05, snag.h * 0.42, 0.045, 0.08],
    [0.12, snag.h * 0.78, 0.42, 0.35, snag.h * 0.36, 0.038, 0.07],
    [-0.18, snag.h * 0.84, -0.38, -0.4, snag.h * 0.32, 0.032, 0.06],
    [0.28, snag.h * 0.9, -0.16, 0.7, snag.h * 0.28, 0.026, 0.05],
    [-0.08, snag.h * 0.96, 0.22, -0.25, snag.h * 0.22, 0.02, 0.04],
    [0.16, snag.h * 0.74, 0.3, 1.15, snag.h * 0.2, 0.018, 0.036],
  ];
  for (const [x, y, z, tilt, len, rTop, rBot] of limbs) {
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 7), material);
    limb.position.set(x, y, z);
    limb.rotation.z = tilt;
    limb.rotation.x = z * 0.8;
    limb.castShadow = true;
    group.add(limb);
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(rTop * 0.45, rTop * 0.8, len * 0.42, 6), material);
    fork.position.set(x + Math.sin(tilt) * len * 0.42, y + Math.cos(tilt) * len * 0.38, z + 0.08);
    fork.rotation.z = tilt + 0.7;
    fork.rotation.x = -0.45;
    fork.castShadow = true;
    group.add(fork);
  }
  const root = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.28, 7), material);
  root.position.set(0.16, 0.1, 0.04);
  root.rotation.z = 1.15;
  root.castShadow = true;
  group.add(root);
  return group;
}

function knottyTrunk(height, rTop, rBot) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, height, 10, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    const twist = Math.sin(y * 3.2) * 0.01;
    pos.setX(i, pos.getX(i) + twist);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildBell() {
  const group = new THREE.Group();
  const floor = heightAt(POOL.x, POOL.z);
  group.position.set(POOL.x, 0, POOL.z);
  const postMat = woodMaterial(0x6e5a48, 1, 2);
  const brass = brassMaterial();
  for (const side of [-0.85, 0.85]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.4, 8), postMat);
    post.position.set(side, floor + 2.7, 0);
    post.castShadow = true;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 12), brass);
    band.rotation.x = Math.PI / 2;
    band.position.y = 1.4;
    post.add(band);
    group.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.18), postMat);
  beam.position.set(0, floor + 5.3, 0);
  beam.castShadow = true;
  group.add(beam);
  const pivot = new THREE.Group();
  pivot.position.set(0, floor + 5.15, 0);
  const points = [];
  for (let i = 0; i <= 16; i += 1) {
    const t = i / 16;
    const y = -t * 3.1;
    let radius = 0.18;
    if (t < 0.12) radius = 0.12 + t;
    else if (t < 0.72) radius = 0.55 + Math.sin((t - 0.12) * 5.2) * 0.22;
    else radius = 0.85 + (t - 0.72) * 1.6;
    points.push(new THREE.Vector2(radius, y));
  }
  const bell = new THREE.Mesh(new THREE.LatheGeometry(points, 28), bronzeMaterial());
  bell.castShadow = true;
  const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 6), brass);
  hanger.position.y = 0.08;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.4, 5), brass);
  stem.position.y = -1.2;
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), brass);
  clapper.position.y = -2.5;
  pivot.add(bell, hanger, stem, clapper);
  group.add(pivot);
  return { group, pivot };
}

function flutedColumn(rTop, rBot, height) {
  const ribs = 8;
  const geo = new THREE.CylinderGeometry(rTop, rBot, height, ribs * 2, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const flute = 0.86 + 0.14 * Math.cos(ang * ribs);
    pos.setX(i, x * flute);
    pos.setZ(i, z * flute);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildSpire() {
  const group = new THREE.Group();
  const base = heightAt(TOWER.x, TOWER.z);
  group.position.set(TOWER.x, base, TOWER.z);
  const stone = limestoneMaterial(0xf4efe6);
  const dark = limestoneMaterial(0xcfc6b8);
  const brass = brassMaterial();
  const tiers = [
    [1.55, 4.2],
    [1.15, 3.6],
    [0.78, 3.2],
    [0.42, 2.8],
  ];
  let y = 0;
  for (let i = 0; i < tiers.length; i += 1) {
    const [radius, height] = tiers[i];
    const tier = new THREE.Mesh(flutedColumn(radius * 0.72, radius, height), i % 2 ? dark : stone);
    tier.position.y = y + height / 2;
    tier.castShadow = true;
    tier.receiveShadow = true;
    group.add(tier);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.78, 0.045, 6, 20), i % 2 ? stone : dark);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y + height - 0.02;
    ring.castShadow = true;
    group.add(ring);
    y += height;
  }
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.2, 0.38, 8), dark);
  plinth.position.y = 0.12;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);
  const lamp = new THREE.PointLight(0xfff6e8, 1.15, 18, 2);
  lamp.position.y = y + 0.35;
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfff6e8,
      emissive: new THREE.Color(0xfff1d2),
      emissiveIntensity: 0.85,
      roughness: 0.18,
      metalness: 0.08,
    }),
  );
  gem.position.y = y + 0.2;
  const cage = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), brass);
  cage.material = brass.clone();
  cage.material.wireframe = true;
  cage.position.y = y + 0.2;
  group.add(gem, cage, lamp);
  return { group, lamp, gem };
}

function buildArch() {
  const group = new THREE.Group();
  const y = heightAt(ARCH.x, ARCH.z);
  group.position.set(ARCH.x, y, ARCH.z);
  const stone = limestoneMaterial(0xf3ecdf);
  const dark = limestoneMaterial(0xd5cbb8);
  for (const side of [-2.2, 2.2]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 4.8, 0.85), stone);
    pillar.position.set(side, 2.4, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.4, 0.06), dark);
    panel.position.set(side, 2.2, -0.46);
    const capital = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.2, 0.98), dark);
    capital.position.set(side, 4.72, 0);
    capital.castShadow = true;
    group.add(pillar, panel, capital);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.55, 0.9), stone);
  lintel.position.y = 5.05;
  lintel.castShadow = true;
  group.add(lintel);
  const key = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.2), dark);
  key.position.set(0, 4.78, -0.42);
  group.add(key);
  const salt = saltMaterial();
  for (const x of [-0.7, 0.7]) {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.42, 5), salt);
    fang.position.set(x, 4.55, -0.2);
    fang.rotation.x = Math.PI;
    group.add(fang);
  }
  const runes = [];
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0xc4552a,
    emissive: new THREE.Color(0xffb15a),
    emissiveIntensity: 0,
    roughness: 0.45,
    metalness: 0.12,
  });
  for (const side of [-2.2, 2.2]) {
    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), runeMat);
    rune.scale.set(0.7, 1.6, 0.28);
    rune.position.set(side, 2.3, -0.5);
    group.add(rune);
    runes.push(rune);
  }
  const shaftMat = archShaftMaterial(whiteMap());
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.7, 9, 16, 1, true), shaftMat);
  shaft.position.y = 6.2;
  group.add(shaft);
  const glow = new THREE.PointLight(0xffc48a, 0, 16, 2);
  glow.position.y = 3.4;
  group.add(glow);
  return { group, runes, shaft, glow };
}

function buildPlinth(place) {
  const group = new THREE.Group();
  const y = heightAt(place.x, place.z);
  group.position.set(place.x, y, place.z);
  const stone = limestoneMaterial(0xf6f0e6);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.92, 0.9, 8), stone);
  base.position.y = 0.45;
  base.castShadow = true;
  base.receiveShadow = true;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.12, 8), limestoneMaterial(0xb7aea0));
  cap.position.y = 0.96;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.04, 6, 18), stone);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.9;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.035, 8, 32),
    new THREE.MeshBasicMaterial({ color: place.tint, transparent: true, opacity: 0.4 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  const column = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.7, 7.5, 12, 1, true),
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
    new THREE.OctahedronGeometry(0.18, 1),
    new THREE.MeshBasicMaterial({ color: place.tint }),
  );
  beacon.position.y = 1.7;
  const light = new THREE.PointLight(place.tint, 0.45, 9, 2);
  light.position.y = 1.7;
  group.add(base, cap, lip, ring, column, beacon, light);
  return { group, ring, column, light, beacon, id: place.id, phase: place.x * 0.1 };
}

function buildWhiteRoom(scene, sceneLights) {
  const room = new THREE.Group();
  const floorMat = whiteRoomSurface('floor', 0.03);
  const wallMat = whiteRoomSurface('wall', 0.045);
  const ceilMat = whiteRoomSurface('ceiling', 0.16);
  const trimMat = whiteRoomSurface('wall', 0.02);
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xd9cfc2,
    roughness: 0.42,
    metalness: 0.08,
    fog: false,
  });
  const panelMat = whiteRoomSurface('wall', 0.02);
  const { x, z, floor, ceiling, halfX, halfZ, wall, doorHalf } = WHITE_ROOM;
  const innerH = ceiling - floor;
  const trim = [];
  const steps = [];

  const slab = new THREE.Mesh(new THREE.BoxGeometry(halfX * 2, 0.28, halfZ * 2), floorMat);
  slab.position.set(x, floor - 0.14, z);
  slab.receiveShadow = true;
  room.add(slab);

  const ceilingSlab = new THREE.Mesh(new THREE.BoxGeometry(halfX * 2, 0.24, halfZ * 2), ceilMat);
  ceilingSlab.position.set(x, ceiling + 0.12, z);
  ceilingSlab.receiveShadow = true;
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
  const walls = [south, east, west, left, right, lintel];
  for (const wallMesh of walls) {
    wallMesh.receiveShadow = true;
    wallMesh.castShadow = true;
  }

  const innerSouth = z + halfZ - wall;
  const innerNorth = z - halfZ + wall;
  const innerEast = x + halfX - wall;
  const innerWest = x - halfX + wall;
  const addTrim = (geo, px, py, pz) => {
    const piece = new THREE.Mesh(geo, trimMat);
    piece.position.set(px, py, pz);
    piece.castShadow = true;
    piece.receiveShadow = true;
    room.add(piece);
    trim.push(piece);
    return piece;
  };
  addTrim(new THREE.BoxGeometry(halfX * 2 - wall * 2, 0.16, 0.07), x, floor + 0.08, innerSouth - 0.02);
  addTrim(new THREE.BoxGeometry(0.07, 0.16, halfZ * 2 - wall * 2), innerEast - 0.02, floor + 0.08, z);
  addTrim(new THREE.BoxGeometry(0.07, 0.16, halfZ * 2 - wall * 2), innerWest + 0.02, floor + 0.08, z);
  addTrim(new THREE.BoxGeometry(sideW - 0.04, 0.16, 0.07), x - halfX + sideW / 2, floor + 0.08, innerNorth + 0.02);
  addTrim(new THREE.BoxGeometry(sideW - 0.04, 0.16, 0.07), x + halfX - sideW / 2, floor + 0.08, innerNorth + 0.02);
  addTrim(new THREE.BoxGeometry(halfX * 2 - wall * 2, 0.12, 0.1), x, ceiling - 0.08, innerSouth - 0.03);
  addTrim(new THREE.BoxGeometry(0.1, 0.12, halfZ * 2 - wall * 2), innerEast - 0.03, ceiling - 0.08, z);
  addTrim(new THREE.BoxGeometry(0.1, 0.12, halfZ * 2 - wall * 2), innerWest + 0.03, ceiling - 0.08, z);
  addTrim(new THREE.BoxGeometry(sideW - 0.04, 0.12, 0.1), x - halfX + sideW / 2, ceiling - 0.08, innerNorth + 0.03);
  addTrim(new THREE.BoxGeometry(sideW - 0.04, 0.12, 0.1), x + halfX - sideW / 2, ceiling - 0.08, innerNorth + 0.03);
  addTrim(new THREE.BoxGeometry(0.12, WHITE_ROOM.doorHeight, 0.16), x - doorHalf - 0.04, floor + WHITE_ROOM.doorHeight / 2, innerNorth + 0.02);
  addTrim(new THREE.BoxGeometry(0.12, WHITE_ROOM.doorHeight, 0.16), x + doorHalf + 0.04, floor + WHITE_ROOM.doorHeight / 2, innerNorth + 0.02);
  addTrim(new THREE.BoxGeometry(doorHalf * 2 + 0.28, 0.14, 0.16), x, floor + WHITE_ROOM.doorHeight + 0.05, innerNorth + 0.02);
  addTrim(new THREE.BoxGeometry(halfX * 2 - wall * 2, 0.06, 0.05), x, floor + 1.18, innerSouth - 0.015);
  addTrim(new THREE.BoxGeometry(0.05, 0.06, halfZ * 2 - wall * 2), innerEast - 0.015, floor + 1.18, z);
  addTrim(new THREE.BoxGeometry(0.05, 0.06, halfZ * 2 - wall * 2), innerWest + 0.015, floor + 1.18, z);

  const addPanel = (geo, px, py, pz) => {
    const piece = new THREE.Mesh(geo, panelMat);
    piece.position.set(px, py, pz);
    piece.castShadow = true;
    piece.receiveShadow = true;
    room.add(piece);
    trim.push(piece);
  };
  for (const px of [-3.15, -1.05, 1.05]) {
    addPanel(new THREE.BoxGeometry(1.55, 2.15, 0.045), px, floor + 2.35, innerSouth - 0.03);
  }
  addPanel(new THREE.BoxGeometry(0.95, 2.15, 0.045), 2.48, floor + 2.35, innerSouth - 0.03);
  for (const pz of [15.4, 18.0, 20.6]) {
    addPanel(new THREE.BoxGeometry(0.045, 2.15, 1.7), innerEast - 0.03, floor + 2.35, pz);
    addPanel(new THREE.BoxGeometry(0.045, 2.15, 1.7), innerWest + 0.03, floor + 2.35, pz);
  }

  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.04, 1.35),
    new THREE.MeshBasicMaterial({ color: 0xfff8f1, fog: false }),
  );
  markBloom(lamp.material);
  lamp.position.set(x, ceiling - 0.08, z);
  room.add(lamp);
  addTrim(new THREE.BoxGeometry(2.42, 0.06, 1.62), x, ceiling - 0.05, z);
  const panel = new THREE.RectAreaLight(0xfff4ea, 5.2, 2.2, 1.4);
  panel.position.set(x, ceiling - 0.2, z);
  panel.lookAt(x, floor + 0.2, z);
  room.add(panel);

  const fill = new THREE.PointLight(0xfff6ee, 2.15, 13, 2);
  fill.position.set(x, floor + 2.15, z + 0.4);
  scene.add(fill);
  const door = new THREE.PointLight(0xfff1e4, 2.4, 10, 2);
  door.position.set(STAIR.x, floor + 2.1, STAIR.zTop - 0.2);
  scene.add(door);
  const bounce = new THREE.PointLight(0xf3e2d2, 1.15, 8, 2);
  bounce.position.set(x, floor + 0.55, z + 1.6);
  scene.add(bounce);

  const stepCount = 32;
  const span = STAIR.zTop - STAIR.zBottom;
  for (let i = 0; i < stepCount; i += 1) {
    const t0 = i / stepCount;
    const t1 = (i + 1) / stepCount;
    const z0 = STAIR.zTop - span * t0;
    const z1 = STAIR.zTop - span * t1;
    const y0 = stairFloorAt(STAIR.x, z0);
    const y1 = stairFloorAt(STAIR.x, Math.max(STAIR.zBottom, z1));
    const depth = Math.abs(z0 - z1) + 0.02;
    const rise = Math.max(0.08, y0 - y1);
    const height = rise + 0.12;
    const tread = new THREE.Mesh(new THREE.BoxGeometry(STAIR.halfWidth * 2, height, depth), floorMat);
    tread.position.set(STAIR.x, (y0 + y1) / 2 - height / 2, (z0 + z1) / 2);
    tread.userData.tileSize = { w: STAIR.halfWidth * 2, d: depth, h: height };
    tread.castShadow = true;
    tread.receiveShadow = true;
    room.add(tread);
    steps.push(tread);
    const treadTop = (y0 + y1) / 2;
    const nosing = new THREE.Mesh(new THREE.BoxGeometry(STAIR.halfWidth * 2 + 0.04, 0.035, 0.05), railMat);
    nosing.position.set(STAIR.x, treadTop + 0.0175, z1 + 0.025);
    nosing.castShadow = true;
    nosing.receiveShadow = true;
    room.add(nosing);
  }

  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 1.42, 12), railMat);
    post.position.set(side * STAIR.halfWidth, floor + 0.71, STAIR.zTop - 0.2);
    post.castShadow = true;
    post.receiveShadow = true;
    room.add(post);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), railMat);
    cap.position.set(side * STAIR.halfWidth, floor + 1.46, STAIR.zTop - 0.2);
    cap.castShadow = true;
    room.add(cap);
  }

  const yBot = stairBottomY();
  const railLen = Math.hypot(span, STAIR.yTop - yBot);
  const tilt = -Math.atan2(STAIR.yTop - yBot, span);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, railLen, 10), railMat);
    rail.position.set(side * (STAIR.halfWidth - 0.08), (STAIR.yTop + yBot) / 2 + 0.92, (STAIR.zTop + STAIR.zBottom) / 2);
    rail.rotation.x = tilt + Math.PI / 2;
    rail.castShadow = true;
    rail.receiveShadow = true;
    const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, railLen), railMat);
    stringer.position.set(side * (STAIR.halfWidth - 0.06), (STAIR.yTop + yBot) / 2 - 0.05, (STAIR.zTop + STAIR.zBottom) / 2);
    stringer.rotation.x = tilt;
    stringer.castShadow = true;
    stringer.receiveShadow = true;
    room.add(rail, stringer);
    for (let i = 1; i < 8; i += 1) {
      const t = i / 8;
      const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.86, 8), railMat);
      baluster.position.set(
        side * (STAIR.halfWidth - 0.08),
        STAIR.yTop + (yBot - STAIR.yTop) * t + 0.48,
        STAIR.zTop + (STAIR.zBottom - STAIR.zTop) * t,
      );
      baluster.castShadow = true;
      room.add(baluster);
    }
  }

  const mat = new THREE.Mesh(new THREE.BoxGeometry(STAIR.halfWidth * 2 + 0.4, 0.08, 1.8), floorMat);
  mat.position.set(STAIR.x, heightAt(STAIR.x, STAIR.zBottom) + 0.05, STAIR.zBottom - 0.7);
  mat.userData.tileSize = { w: STAIR.halfWidth * 2 + 0.4, d: 1.8, h: 0.08 };
  mat.receiveShadow = true;
  room.add(mat);
  steps.push(mat);

  scene.add(room);
  const look = createRoomLook(scene, room, {
    floor: slab,
    ceiling: ceilingSlab,
    walls,
    trim,
    steps,
    lamp,
    panel,
    fill,
    door,
    bounce,
  }, sceneLights);
  return { lamp, apply: look.apply, syncIsleLight: look.syncIsleLight };
}

function buildCairn(scene, material) {
  const y = heightAt(FIRE.x, FIRE.z);
  material.color.setHex(0x3f3832);
  for (let i = 0; i < 11; i += 1) {
    const ang = (i / 11) * Math.PI * 2;
    const stone = new THREE.Mesh(carvedRock(2 + i), material);
    stone.scale.set(0.62, 0.34 + (i % 3) * 0.08, 0.5);
    stone.position.set(FIRE.x + Math.cos(ang) * 1.02, y + 0.16, FIRE.z + Math.sin(ang) * 1.02);
    stone.rotation.set(0.1, ang, 0.05);
    stone.castShadow = true;
    stone.receiveShadow = true;
    scene.add(stone);
  }
  const stack = [
    [0.15, 0.28, 0.55, 0.38, 0.42, 0.32],
    [0.08, 0.62, 0.5, 0.28, 0.34, 0.24],
    [0.12, 0.9, 0.48, 0.18, 0.26, 0.16],
  ];
  for (let i = 0; i < stack.length; i += 1) {
    const [ox, oy, oz, sx, sy, sz] = stack[i];
    const stone = new THREE.Mesh(carvedRock(11 + i), material);
    stone.scale.set(sx, sy, sz);
    stone.position.set(FIRE.x + ox, y + oy, FIRE.z + oz);
    stone.rotation.y = i * 0.7;
    stone.castShadow = true;
    stone.receiveShadow = true;
    scene.add(stone);
  }
  const ash = new THREE.Mesh(
    new THREE.CircleGeometry(0.7, 16),
    new THREE.MeshBasicMaterial({ color: 0x1c1612, transparent: true, opacity: 0.7, depthWrite: false }),
  );
  ash.rotation.x = -Math.PI / 2;
  ash.position.set(FIRE.x, y + 0.04, FIRE.z);
  scene.add(ash);
  const flame = new THREE.Group();
  flame.position.set(FIRE.x, y + 0.22, FIRE.z);
  const mat = flameMaterial();
  for (let i = 0; i < 3; i += 1) {
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.95), mat);
    card.rotation.y = (i / 3) * Math.PI;
    card.position.y = 0.42;
    flame.add(card);
  }
  scene.add(flame);
  return { flame };
}

function buildWaymarks(scene) {
  const stone = limestoneMaterial(0xf3ecdf);
  for (const mark of WAYMARKS) {
    const group = new THREE.Group();
    group.position.set(mark.x, mark.y, mark.z);
    for (let i = 0; i < 3; i += 1) {
      const pile = new THREE.Mesh(carvedRock(i + mark.x), stone);
      pile.scale.setScalar(0.16 - i * 0.02);
      pile.position.y = 0.08 + i * 0.1;
      pile.rotation.y = i + mark.x;
      pile.castShadow = true;
      group.add(pile);
    }
    const chip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.1, 0),
      new THREE.MeshBasicMaterial({ color: mark.tint }),
    );
    chip.position.y = 0.46;
    group.add(chip);
    scene.add(group);
  }
}

function buildPool() {
  const group = new THREE.Group();
  const y = heightAt(POOL.x, POOL.z);
  const shade = new THREE.Mesh(
    new THREE.CircleGeometry(POOL.radius * 0.92, 28),
    new THREE.MeshBasicMaterial({
      color: 0x14343a,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.set(POOL.x, y + 0.35, POOL.z);
  const caustic = new THREE.Mesh(
    new THREE.CircleGeometry(POOL.radius * 0.95, 28),
    causticMaterial(),
  );
  caustic.rotation.x = -Math.PI / 2;
  caustic.position.set(POOL.x, -0.4, POOL.z);
  caustic.renderOrder = 3;
  group.add(shade, caustic);
  return group;
}
