/**
 * Bedding spurs, shale relief, and a stone shelf.
 *
 * Mesh and relief adapted from the BaroviAstra flight engine
 * (src/scree.ts spurGeometry and shale; the value-noise helper those
 * routines sample; src/crossings.ts voussoir courses).
 * Copyright (c) 2026 LazyLuigi, MIT.
 * See gazetteer/licenses/baroviastra-engine.txt.
 *
 * The valley elevation grid, place names, routes, audio, and bundled
 * textures are not included. Sample frequencies are raised so the same
 * bedding reads on a few metres of coast instead of a mountain. Colors
 * are the Isle of Vellum dusk and parchment palette.
 */

import * as THREE from 'three';
import { SHELF, STRATA, heightAt } from './level.js';
import { limestoneMaterial, stoneMaterial } from './materials.js';

const STRATA_SCALE = 28;

function smooth(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const NOISE_VALS = new Float32Array(65536);
let noiseSeed = 746237;
for (let i = 0; i < 65536; i += 1) {
  noiseSeed = (Math.imul(noiseSeed, 1664525) + 1013904223) | 0;
  NOISE_VALS[i] = noiseSeed / 2147483648;
}

function noise(x, z) {
  const u = Math.floor(x);
  const v = Math.floor(z);
  const i = (u & 255) + 256 * (v & 255);
  const j = ((1 + u) & 255) + 256 * (v & 255);
  let fx = x - u;
  let fz = z - v;
  fx *= fx * (3 - 2 * fx);
  fz *= fz * (3 - 2 * fz);
  return (NOISE_VALS[i] * (1 - fx) + NOISE_VALS[j] * fx) * (1 - fz)
    + (NOISE_VALS[(i + 256) & 65535] * (1 - fx) + NOISE_VALS[(j + 256) & 65535] * fx) * fz;
}

let relief = null;

function shaleMap() {
  if (relief) return relief;
  const n = 256;
  const field = new Float32Array(n * n);
  const pixels = new Uint8Array(n * n * 4);
  const { abs, max, min } = Math;
  function sample(x, y) {
    const warp = noise(x * 0.0625, y * 0.09375);
    const f = x + 2.7 * noise(x * 0.046875, y * 0.03125) + 0.69 * noise(x * 0.28125, y * 0.15625);
    const v = y + 1.93 * warp + 0.61 * noise(x * 0.1875, y * 0.125) + 0.21 * noise(x * 0.625, y * 0.5);
    const joint = abs(noise(f * 0.04296875, v * 0.0234375));
    const bed = abs(noise(f * 0.015625, v * 0.0859375));
    const chip = abs(noise((f + v * 0.5) * 0.15625, v * 0.21875));
    const strata = smooth(0.04, 0.44, bed);
    return 0.18 + 0.26 * strata + 0.23 * smooth(0.018, 0.28, joint) + 0.095 * chip
      + 0.102 * warp + 0.07 * noise(f * 0.171875, v * 0.46875) + 0.057 * noise(f * 0.453125, v * 0.58984375);
  }
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const k = x + y * n;
      const fx = smooth(n - 24, n, x);
      const fy = smooth(n - 24, n, y);
      const top = sample(x, y) * (1 - fx) + (fx ? fx * sample(x - n, y) : 0);
      const base = fy ? sample(x, y - n) * (1 - fx) + (fx ? fx * sample(x - n, y - n) : 0) : 0;
      field[k] = top * (1 - fy) + fy * base;
    }
  }
  const at = (x, y) => field[(x & 255) + ((y & 255) << 8)];
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const i = x + y * n;
      const dx = at(x - 1, y) - at(x + 1, y);
      const dy = at(x, y - 1) - at(x, y + 1);
      const strength = 6.9 / Math.sqrt(1 + 47.61 * (dx * dx + dy * dy));
      const occlusion = (at(x - 3, y) + at(x + 3, y) + at(x, y + 3) + at(x, y - 3)) * 0.25 - field[i];
      const byte = (v) => max(0, min(255, Math.round(v)));
      pixels[4 * i] = byte(128 + 127 * dx * strength);
      pixels[4 * i + 1] = byte(128 + 127 * dy * strength);
      pixels[4 * i + 2] = byte(255 * max(0.15, min(0.99, 0.835 - 1.42 * occlusion)));
      pixels[4 * i + 3] = byte(255 * field[i]);
    }
  }
  const map = new THREE.DataTexture(pixels, n, n);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.generateMipmaps = true;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.colorSpace = THREE.NoColorSpace;
  map.needsUpdate = true;
  relief = map;
  return map;
}

const WEATHER = `
 uniform sampler2D shaleMap;
 uniform float uStrataScale;
 vec3 strataPerturb;
 vec3 weatherRock(vec3 p, vec3 n, float r) {
   vec3 wt = n * n;
   wt *= wt;
   wt /= dot(wt, vec3(1.0));
   vec3 q = p + vec3(0.11 * p.z, 0.14 * p.x - 0.21 * p.z, -0.29 * p.x);
   float lift = texture2D(shaleMap, vec2(0.73 * q.x - 0.54 * q.z, q.y) * 0.00186 * uStrataScale).a;
   float fault = texture2D(shaleMap, vec2(q.x * 0.38 + 0.65 * q.z, q.y - 0.48 * q.x) * 0.00314 * uStrataScale).a;
   q += vec3(0.77 * lift + fault, 0.48 * lift + 0.25 * fault, fault - 0.4 * lift) * 9.0;
   vec3 uv = q * vec3(0.0104, 0.0128, 0.0095) * uStrataScale;
   vec4 a = texture2D(shaleMap, uv.zy);
   vec4 b = texture2D(shaleMap, uv.xz);
   vec4 c = texture2D(shaleMap, uv.xy);
   vec4 block = a * wt.x + b * wt.y + c * wt.z;
   vec3 g = wt.x * vec3(0.0, a.g - 0.5, a.r - 0.5)
     + wt.y * vec3(b.r - 0.5, 0.0, b.g - 0.5)
     + wt.z * vec3(c.r - 0.5, c.g - 0.5, 0.0);
   float detail = 1.0 - smoothstep(70.0, 555.0, r);
   vec3 uv2 = vec3(q.x - 0.17 * q.y, q.y - 0.15 * q.x + 0.46 * q.z, q.z + 0.19 * q.y) * 0.067 * uStrataScale;
   a = texture2D(shaleMap, uv2.zy);
   b = texture2D(shaleMap, uv2.xz);
   c = texture2D(shaleMap, uv2.xy);
   vec4 chips = a * wt.x + b * wt.y + c * wt.z;
   g += detail * 0.76 * (
     wt.x * vec3(0.0, a.g - 0.5, a.r - 0.5)
     + wt.y * vec3(b.r - 0.5, 0.0, b.g - 0.5)
     + wt.z * vec3(c.r - 0.5, c.g - 0.5, 0.0)
   );
   strataPerturb = (g - n * dot(n, g)) * 1.56;
   float recess = block.b * (0.65 + 0.54 * chips.b);
   float strata = (0.35 + 1.12 * block.a) * (0.56 + 0.84 * chips.a);
   float ao = clamp(0.05 + strata * (0.26 + recess) * (0.68 + 0.7 * lift), 0.14, 1.48);
   return vec3(ao, 0.66 * block.a + 0.34 * chips.a, fault);
 }
`;

function shaleMaterial() {
  const material = new THREE.MeshStandardMaterial({
    color: 0xf3ecdf,
    roughness: 0.88,
    metalness: 0.04,
    vertexColors: true,
  });
  material.customProgramCacheKey = () => 'vellum-shale-spur';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.shaleMap = { value: shaleMap() };
    shader.uniforms.uStrataScale = { value: STRATA_SCALE };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vStrataP;\nvarying vec3 vStrataN;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vStrataP = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
          mat3 strataIm = mat3(instanceMatrix);
          vec3 spurN = normal / vec3(dot(strataIm[0], strataIm[0]), dot(strataIm[1], strataIm[1]), dot(strataIm[2], strataIm[2]));
          vStrataN = mat3(modelMatrix) * strataIm * spurN;
        #else
          vStrataP = (modelMatrix * vec4(position, 1.0)).xyz;
          vStrataN = mat3(modelMatrix) * normal;
        #endif`,
      );
    shader.fragmentShader = `varying vec3 vStrataP;\nvarying vec3 vStrataN;\n${WEATHER}\n${shader.fragmentShader}`
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 rockN = normalize(vStrataN);
        vec3 rock = weatherRock(vStrataP, rockN, length(cameraPosition - vStrataP));
        vec3 bone = vec3(0.93, 0.88, 0.78);
        vec3 shale = vec3(0.40, 0.44, 0.48);
        vec3 dusk = vec3(0.62, 0.42, 0.34);
        vec3 sage = vec3(0.50, 0.52, 0.40);
        vec3 worn = mix(shale, bone, clamp(rock.y, 0.0, 1.0));
        worn = mix(worn, dusk, smoothstep(0.42, 0.8, rock.z) * 0.62);
        worn = mix(worn, sage, smoothstep(0.58, 0.9, rock.y) * 0.22);
        worn *= clamp(rock.x, 0.42, 1.3);
        worn = mix(worn, dusk * 0.72, clamp(length(strataPerturb) * 0.35, 0.0, 0.45));
        diffuseColor.rgb *= worn;`,
      );
  };
  return material;
}

function spurGeometry(seed) {
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  const { sin, cos, PI, abs, sign, max } = Math;
  const p = [];
  const tri = [];
  const tones = [];
  const count = 12;
  const rings = [
    [-2.49, 0.47], [-1.28, 0.97], [-0.59, 0.78], [-0.43, 1.03], [-0.14, 1.06], [-0.02, 0.72],
    [0.08, 0.95], [0.42, 0.97], [0.54, 0.76], [0.59, 0.88], [0.84, 0.85], [0.97, 0.59], [1.08, 0.14],
  ];
  const curve = (x) => sign(x) * abs(x) ** 0.63;
  const cut = Array.from({ length: count }, () => 0.68 + random() * 0.49);
  const warp = Array.from({ length: count }, () => random() * 0.24 - 0.11);
  rings.forEach(([y, s], k) => {
    const shift = random() * 0.18 - 0.05;
    for (let j = 0; j < count; j += 1) {
      const a = (j + 0.26 + random() * 0.22) * 2 * PI / count;
      const r = s * (0.87 + 0.22 * random()) * cut[j];
      const x = curve(cos(a)) * r;
      const z = curve(sin(a)) * r;
      p.push(
        x + 0.09 + shift - 0.34 * y - 0.24 * max(0, -y - 1),
        y + warp[j] + 0.048 * random() - 0.11 * x,
        z + 0.09 * y,
      );
      const shade = 0.96 + random() * 0.095 - (k === 5 || k === 2 || k === 8 ? 0.29 : 0);
      tones.push(shade, shade * 0.97, shade * 0.9);
      const v = k * count + j;
      const next = k * count + ((j + 1) % count);
      if (k) tri.push(v - count, v, next, next, next - count, v - count);
    }
  });
  const tail = p.length / 3 - count;
  for (let j = 2; j < count; j += 1) tri.push(0, j - 1, j, tail, tail + j, tail + j - 1);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  geometry.setIndex(tri);
  geometry.computeVertexNormals();
  return geometry;
}

function buildShelf() {
  const group = new THREE.Group();
  const y = heightAt(SHELF.x, SHELF.z);
  group.position.set(SHELF.x, y - 0.06, SHELF.z);
  group.rotation.y = SHELF.yaw;
  const bone = limestoneMaterial(0xf4efe4);
  const dusk = stoneMaterial(0xc4b5a4);
  const span = 2.15;
  // Crown stays above the surveyor's hood (about 1.8 above the feet).
  const rise = 2.5;
  const depth = 1.15;
  for (const side of [-1, 1]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.62, rise + 0.4, depth + 0.22), bone);
    pier.position.set(side * SHELF.pierX, (rise + 0.4) / 2 - 0.12, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.16, depth + 0.36), dusk);
    cap.position.set(side * SHELF.pierX, rise + 0.02, 0);
    cap.castShadow = true;
    group.add(cap);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 1.55, 0.28, depth + 0.38), bone);
  deck.position.y = rise + 0.22;
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);
  for (let k = 0; k < 11; k += 1) {
    const a = ((k + 0.5) / 11) * Math.PI;
    const voussoir = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, depth + 0.06), k % 2 ? dusk : bone);
    voussoir.position.set(-Math.cos(a) * span, Math.sin(a) * (rise - 0.12), 0);
    voussoir.rotation.z = a - Math.PI / 2;
    voussoir.castShadow = true;
    voussoir.receiveShadow = true;
    group.add(voussoir);
  }
  const key = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, depth + 0.16), dusk);
  key.position.set(0, rise - 0.08, 0);
  key.castShadow = true;
  group.add(key);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 1.35, 0.38, 0.14), dusk);
    rail.position.set(0, rise + 0.52, side * (depth * 0.55));
    rail.castShadow = true;
    group.add(rail);
  }
  return group;
}

export function buildStrata(scene) {
  const material = shaleMaterial();
  const shapes = [spurGeometry(9852), spurGeometry(14383), spurGeometry(20165)];
  const groups = [[], [], []];
  for (const spur of STRATA) groups[spur.variant].push(spur);
  const dummy = new THREE.Object3D();
  groups.forEach((group, index) => {
    if (!group.length) return;
    const mesh = new THREE.InstancedMesh(shapes[index], material, group.length);
    group.forEach((spur, i) => {
      dummy.position.set(spur.x, spur.y - spur.s * 0.55, spur.z);
      dummy.rotation.set(spur.tilt, spur.yaw, -0.04, 'YXZ');
      dummy.scale.set(spur.s * 1.15, spur.s * 0.72, spur.s * 1.05);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    scene.add(mesh);
  });
  scene.add(buildShelf());
}
