import * as THREE from 'three';
import { CSM } from 'three/addons/csm/CSM.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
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
  RectAreaLightUniformsLib.init();
  const sunDirection = SUN_OFFSET.clone().negate().normalize();
  const csm = new CSM({
    camera,
    parent: scene,
    cascades: 3,
    maxFar: 128,
    mode: 'practical',
    shadowMapSize: 2048,
    shadowBias: -0.00018,
    lightDirection: sunDirection,
    lightIntensity: 2.75,
    lightNear: 1,
    lightFar: 2000,
    lightMargin: 200,
  });
  csm.fade = true;
  for (const light of csm.lights) {
    light.color.set(0xffe0c2);
    light.shadow.normalBias = 0.045;
  }
  csm.updateFrustums();
  const highlights = [];
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.62;
  pmrem.dispose();

  scene.fog = new THREE.FogExp2(PALETTE.fog, 0.0082);
  scene.background = new THREE.Color(PALETTE.fog);
  const sky = buildSky();
  scene.add(sky);

  const sea = buildSea();
  scene.add(sea.mesh);

  const terrain = buildTerrain();
  scene.add(terrain);

  const rockMats = [
    stoneMaterial(0xb3a79a),
    stoneMaterial(0x9aabae),
    stoneMaterial(0xc2a090),
  ];
  rockMats[1].flatShading = true;
  const rockGeos = [carvedRock(1.7), carvedRock(4.2), carvedRock(8.1)];
  for (const rock of PROPS.rocks) {
    const mesh = new THREE.Mesh(rockGeos[rock.variant], rockMats[rock.variant]);
    mesh.position.set(rock.x, rock.y + rock.s * 0.35, rock.z);
    if (rock.variant === 2) mesh.scale.set(rock.s * 1.12, rock.s * 0.62, rock.s * 0.95);
    else mesh.scale.setScalar(rock.s);
    mesh.rotation.set(rock.tilt, rock.rot, rock.tilt * 0.4);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  const bark = barkMaterial(0xc8b4a4);
  for (const snag of PROPS.snags) {
    scene.add(buildSnag(snag, bark));
  }

  const foliage = foliageMaterial();
  const grass = buildGrass(foliage.material);
  scene.add(grass);
  scene.add(buildScrub(foliage.material));
  const shards = buildShards();
  scene.add(shards);

  const glassMat = sharedGlass();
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
  for (const tree of trees) highlights.push(...tree.userData.bright);

  const bell = buildBell();
  scene.add(bell.group);
  const spire = buildSpire();
  scene.add(spire.group);
  highlights.push(spire.gem);
  const arch = buildArch();
  scene.add(arch.group);
  highlights.push(arch.shaft, ...arch.runes);
  const plinths = PLACES.map((place) => {
    const plinth = buildPlinth(place);
    scene.add(plinth.group);
    highlights.push(plinth.beacon);
    return plinth;
  });
  const cairn = buildCairn(scene, stoneMaterial(0x6a5c52));
  cairn.flame.traverse((obj) => {
    if (obj.isMesh) highlights.push(obj);
  });
  buildWaymarks(scene);
  highlights.push(buildWhiteRoom(scene));
  scene.add(buildPool());
  buildStrata(scene);
  buildCoast(scene);

  const hemi = new THREE.HemisphereLight(0xfff1e4, 0x6e5344, 0.92);
  scene.add(hemi);
  const rim = new THREE.DirectionalLight(0x8eb4c9, 0.42);
  scene.add(rim);
  scene.add(rim.target);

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
  const flame = flameMaterial();
  const caustic = causticMaterial();

  function update(dt, state) {
    const time = state.time;
    sky.material.uniforms.uTime.value = time;
    sea.uniforms.uTime.value = time;
    glassMat.uniforms.uTime.value = time;
    flame.uniforms.uTime.value = time;
    caustic.uniforms.uTime.value = time;
    foliage.uniforms.uTime.value = time;
    if (arch.shaft.userData.shader) arch.shaft.userData.shader.uniforms.uTime.value = time;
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

  function bindShadows(root) {
    root.traverse((obj) => {
      const listed = obj.material;
      if (!listed) return;
      const materials = Array.isArray(listed) ? listed : [listed];
      for (const material of materials) {
        if (!material.isMeshStandardMaterial || material.userData.csmBound) continue;
        material.userData.csmBound = true;
        const previous = material.onBeforeCompile;
        csm.setupMaterial(material);
        if (previous) {
          const csmHook = material.onBeforeCompile;
          material.onBeforeCompile = (shader, gl) => {
            previous(shader, gl);
            csmHook(shader, gl);
          };
        }
      }
    });
  }

  return { update, plinths, csm, highlights, bindShadows };
}

function buildSky() {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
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
      uniform float uTime;
      uniform vec3 uSun;
      uniform vec3 uHorizon;
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uBelow;
      void main() {
        vec3 dir = normalize(vDir);
        float h = dir.y;
        vec3 col = mix(uHorizon, uMid, smoothstep(-0.02, 0.22, h));
        col = mix(col, uZenith, smoothstep(0.05, 0.78, h));
        col = mix(uBelow, col, smoothstep(-0.22, 0.03, h));
        float sunDot = max(dot(dir, uSun), 0.0);
        col += vec3(1.0, 0.9, 0.7) * pow(sunDot, 420.0) * 1.7;
        col += vec3(1.0, 0.72, 0.42) * pow(sunDot, 36.0) * 0.5;
        col += vec3(0.86, 0.4, 0.26) * pow(sunDot, 5.0) * 0.4;
        vec3 moonDir = normalize(vec3(0.42, 0.36, -0.58));
        float moonDot = max(dot(dir, moonDir), 0.0);
        col += vec3(0.86, 0.9, 1.0) * pow(moonDot, 480.0) * 1.15;
        col += vec3(0.55, 0.62, 0.78) * pow(moonDot, 10.0) * 0.1;
        vec3 cell = floor(dir * 210.0);
        float n = fract(sin(dot(cell, vec3(127.1, 311.7, 74.7))) * 43758.5453);
        float star = step(0.993, n) * smoothstep(0.16, 0.5, h) * (1.0 - smoothstep(0.15, 0.8, sunDot));
        col += vec3(0.9, 0.93, 1.0) * star * (0.4 + 0.6 * fract(n * 19.0));
        vec2 cuv = dir.xz / max(dir.y, 0.08);
        float c1 = sin(cuv.x * 1.6 + uTime * 0.018) * sin(cuv.y * 1.25 - uTime * 0.012);
        float c2 = sin((cuv.x + cuv.y) * 3.1 + uTime * 0.02);
        float bands = c1 * 0.55 + c2 * 0.35 + sin(cuv.x * 0.4 - cuv.y * 0.55) * 0.3;
        float cloud = smoothstep(0.22, 0.82, bands);
        cloud *= smoothstep(0.01, 0.12, h) * smoothstep(0.58, 0.2, h);
        vec3 cloudCol = mix(vec3(0.98, 0.8, 0.68), vec3(0.62, 0.56, 0.66), smoothstep(0.12, 0.45, h));
        col = mix(col, cloudCol, cloud * 0.4);
        float haze = pow(1.0 - clamp(abs(h), 0.0, 1.0), 7.0);
        col = mix(col, uHorizon, haze * 0.28);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), material);
  sky.frustumCulled = false;
  return sky;
}

function buildSea() {
  const uniforms = {
    uTime: { value: 0 },
    uSun: { value: SUN_OFFSET.clone().normalize() },
  };
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: `
      #include <common>
      #include <fog_pars_vertex>
      uniform float uTime;
      varying float vWave;
      varying vec3 vPos;
      varying vec3 vNormalW;
      void main() {
        vec3 p = position;
        float w = sin(p.x * 0.16 + uTime * 0.72) * 0.12;
        w += cos(p.z * 0.13 - uTime * 0.52) * 0.09;
        w += sin((p.x + p.z) * 0.31 + uTime * 1.15) * 0.04;
        w += sin(p.x * 0.045 + p.z * 0.04 - uTime * 0.22) * 0.16;
        float dx = cos(p.x * 0.16 + uTime * 0.72) * 0.16 * 0.12;
        dx += cos((p.x + p.z) * 0.31 + uTime * 1.15) * 0.31 * 0.04;
        float dz = -sin(p.z * 0.13 - uTime * 0.52) * 0.13 * 0.09;
        dz += cos((p.x + p.z) * 0.31 + uTime * 1.15) * 0.31 * 0.04;
        p.y += w;
        vWave = w;
        vNormalW = normalize(vec3(-dx, 1.0, -dz));
        vec4 world = modelMatrix * vec4(p, 1.0);
        vPos = world.xyz;
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform vec3 uSun;
      varying float vWave;
      varying vec3 vPos;
      varying vec3 vNormalW;
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 viewDir = normalize(cameraPosition - vPos);
        float fres = pow(1.0 - max(dot(N, viewDir), 0.0), 2.6);
        float isle = length(vPos.xz);
        float deepK = smoothstep(22.0, 88.0, isle);
        vec3 deep = vec3(0.05, 0.15, 0.19);
        vec3 shallow = vec3(0.32, 0.5, 0.5);
        vec3 col = mix(shallow, deep, deepK);
        float shore = smoothstep(82.0, 64.0, isle) * smoothstep(46.0, 60.0, isle);
        float foam = shore * smoothstep(0.0, 0.14, vWave + 0.06);
        col = mix(col, vec3(0.94, 0.89, 0.8), foam * 0.8);
        col = mix(col, vec3(0.92, 0.86, 0.76), smoothstep(0.1, 0.2, vWave) * 0.45);
        vec3 halfV = normalize(uSun + viewDir);
        float spec = pow(max(dot(N, halfV), 0.0), 160.0);
        col += vec3(1.0, 0.86, 0.68) * spec * 0.55;
        col = mix(col, vec3(0.9, 0.74, 0.64), fres * 0.32);
        float alpha = mix(0.72, 0.92, deepK);
        gl_FragColor = vec4(col, alpha);
        #include <fog_fragment>
      }
    `,
  });
  const geometry = new THREE.PlaneGeometry(900, 900, 48, 48);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = -0.48;
  mesh.renderOrder = 2;
  return { mesh, uniforms };
}

function buildTerrain() {
  const geometry = new THREE.PlaneGeometry(200, 200, 128, 128);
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

function tuftGeometry() {
  const positions = [];
  const normals = [];
  const uvs = [];
  const push = (yaw) => {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const corners = [
      [-0.5, 0, 0],
      [0.5, 0, 0],
      [0.08, 1, 0.22],
      [-0.08, 1, 0.22],
    ];
    const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const rot = (p) => [p[0] * c - p[2] * s, p[1], p[0] * s + p[2] * c];
    const pts = corners.map(rot);
    const n = rot([0, 0.08, 1]);
    const nl = Math.hypot(n[0], n[1], n[2]);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      positions.push(pts[i][0], pts[i][1], pts[i][2]);
      normals.push(n[0] / nl, n[1] / nl, n[2] / nl);
      uvs.push(uv[i][0], uv[i][1]);
    }
  };
  push(0);
  push(Math.PI / 2);
  push(Math.PI / 5);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

function buildGrass(material) {
  const mesh = new THREE.InstancedMesh(tuftGeometry(), material, PROPS.grasses.length);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  PROPS.grasses.forEach((blade, index) => {
    dummy.position.set(blade.x, blade.y, blade.z);
    dummy.rotation.y = blade.rot;
    dummy.scale.set(blade.w * 2.6, blade.h * 1.15, blade.w * 2.6);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    if (blade.shade > 0.72) tint.setHex(0x7d8b62);
    else if (blade.shade > 0.4) tint.setHex(0xc6b48a);
    else tint.setHex(0xe4d7bc);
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
  while (spots.length < 40 && guard < 4000) {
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
    dummy.scale.set(spot.w, spot.h, spot.w);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    tint.setHex(index % 2 ? 0x6e7c58 : 0x8a6848);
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

function addGlassTree(scene, material, x, z, scale) {
  const group = new THREE.Group();
  const y = heightAt(x, z);
  group.position.set(x, y, z);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07 * scale, 0.11 * scale, 1.2 * scale, 7),
    woodMaterial(0x8a7564, 1, 2),
  );
  trunk.position.y = 0.6 * scale;
  trunk.castShadow = true;
  group.add(trunk);
  const shards = [];
  const bright = [];
  for (let i = 0; i < 3; i += 1) {
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.52 * scale * (1 - i * 0.18), 1), material);
    shard.position.set(Math.sin(i * 2.2) * 0.18, (1.45 + i * 0.78) * scale, Math.cos(i * 1.7) * 0.12);
    group.add(shard);
    shards.push(shard);
    bright.push(shard);
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.7 * scale, 0.28 * scale), material);
    leaf.position.copy(shard.position);
    leaf.rotation.y = i;
    leaf.rotation.z = 0.4;
    group.add(leaf);
    bright.push(leaf);
  }
  group.userData.shards = shards;
  group.userData.bright = bright;
  scene.add(group);
  return group;
}

function buildSnag(snag, material) {
  const trunk = new THREE.Mesh(knottyTrunk(snag.h, 0.08, 0.14), material);
  trunk.position.set(snag.x, snag.y + snag.h * 0.45, snag.z);
  trunk.rotation.z = Math.sin(snag.rot) * 0.12;
  trunk.rotation.y = snag.rot;
  trunk.castShadow = true;
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, snag.h * 0.45, 5), material);
  arm.position.set(0.2, snag.h * 0.25, 0);
  arm.rotation.z = 0.9;
  arm.castShadow = true;
  const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.028, snag.h * 0.28, 4), material);
  twig.position.set(-0.05, snag.h * 0.15, 0.08);
  twig.rotation.z = -0.7;
  twig.rotation.x = 0.4;
  trunk.add(arm, twig);
  return trunk;
}

function knottyTrunk(height, rTop, rBot) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, height, 7, 6);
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
  const shaftMat = new THREE.MeshBasicMaterial({
    color: 0xffc48a,
    map: whiteMap(),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  shaftMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.fragmentShader = `uniform float uTime;\n${shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float streak = 0.82 + 0.18 * sin(vMapUv.y * 36.0 - uTime * 2.2);
      diffuseColor.rgb *= streak;`,
    )}`;
    shaft.userData.shader = shader;
  };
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
  const panel = new THREE.RectAreaLight(0xfff7ef, 4, 2.4, 1.6);
  panel.position.set(x, ceiling - 0.18, z);
  panel.lookAt(x, floor + 0.2, z);
  room.add(panel);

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
  return lamp;
}

function buildCairn(scene, material) {
  const y = heightAt(FIRE.x, FIRE.z);
  for (let i = 0; i < 7; i += 1) {
    const ang = (i / 7) * Math.PI * 2;
    const stone = new THREE.Mesh(carvedRock(2 + i), material);
    stone.scale.setScalar(0.28);
    stone.position.set(FIRE.x + Math.cos(ang) * 0.82, y + 0.14, FIRE.z + Math.sin(ang) * 0.82);
    stone.rotation.y = ang;
    stone.castShadow = true;
    stone.receiveShadow = true;
    scene.add(stone);
  }
  const ash = new THREE.Mesh(
    new THREE.CircleGeometry(0.7, 16),
    new THREE.MeshBasicMaterial({ color: 0x2a211c, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  ash.rotation.x = -Math.PI / 2;
  ash.position.set(FIRE.x, y + 0.04, FIRE.z);
  scene.add(ash);
  const flame = new THREE.Group();
  flame.position.set(FIRE.x, y + 0.15, FIRE.z);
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
