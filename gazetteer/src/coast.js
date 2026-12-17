/**
 * Limestone stacks and a natural arch.
 *
 * The stack waist, the arch opening, and the bedding shader are adapted
 * from Bottle Sea (src/world/island.js stacks and arch; src/world/rock.js
 * limestone beds, streaks, and joints).
 * Copyright (c) 2026 Prasenjit (StarKnightt), MIT.
 * See gazetteer/licenses/bottle-sea.txt.
 *
 * The island, cave, lagoon, village, bottle, and soundtrack are not included.
 * Sample rates are raised so the beds read on a few metres of shore.
 * Colors are bone, shale, dusk, and sage.
 */

import * as THREE from 'three';
import { COAST_STACKS, LIMESTONE_ARCH, heightAt } from './level.js';

const ARCH_SHAPE = { half: 4.2, thick: 1.15, height: 4.4, holeW: 1.65, holeH: 2.55 };

function clamp(v, lo = 0, hi = 1) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smooth(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function hash1(i) {
  let n = Math.imul(i | 0, 374761393);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

const NOISE_N = 64;
const NOISE = new Float32Array(NOISE_N * NOISE_N);
let noiseSeed = 9157;
for (let i = 0; i < NOISE.length; i += 1) {
  noiseSeed = (Math.imul(noiseSeed, 1664525) + 1013904223) | 0;
  NOISE[i] = (noiseSeed >>> 0) / 4294967296;
}

function noise2(x, z) {
  const x0 = Math.floor(x);
  const z0 = Math.floor(z);
  const fx = x - x0;
  const fz = z - z0;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const at = (ix, iz) => NOISE[(((ix % NOISE_N) + NOISE_N) % NOISE_N) + NOISE_N * ((((iz % NOISE_N) + NOISE_N) % NOISE_N))];
  return lerp(lerp(at(x0, z0), at(x0 + 1, z0), ux), lerp(at(x0, z0 + 1), at(x0 + 1, z0 + 1), ux), uz);
}

/** Layered ledges. The bottle-sea strata(), packed so a few metres still show the beds. */
function strata(x, y, z) {
  const warp = noise2(x * 0.08 + 3.1, z * 0.08 + 7.7) * 1.6;
  const s = (y + warp) / 0.85;
  const i = Math.floor(s);
  const f = s - i;
  const ledge = lerp(hash1(i), hash1(i + 1), smooth(0.8, 0.97, f));
  const s2 = (y + warp * 0.6) / 0.32;
  const j = Math.floor(s2);
  const g = s2 - j;
  const thin = lerp(hash1(j + 57), hash1(j + 58), smooth(0.7, 0.95, g));
  return (ledge - 0.5) * 0.72 + (thin - 0.5) * 0.22;
}

function smax(a, b, k) {
  const h = clamp(0.5 - (0.5 * (b - a)) / k);
  return lerp(b, a, h) + k * h * (1 - h);
}

function stackSdf(x, y, z, radius, height, salt) {
  const t = clamp(y / height);
  const waist = Math.exp(-(((y - 0.55) / 0.7) ** 2));
  const rr = radius * (1.3 - 0.55 * t - 0.2 * waist) + strata(x + salt, y, z) * 0.22 * Math.min(1, radius / 2.2);
  const radial = Math.hypot(x + Math.sin(y * 0.7 + salt) * radius * 0.12, z) - rr - Math.max(0, -y) * 0.35;
  const top = y - height * (0.86 + 0.28 * noise2(x * 0.8 + salt, z * 0.8));
  return smax(radial, top, Math.min(1.1, radius * 0.35));
}

function archSdf(u, y, v) {
  const { half, thick, height, holeW, holeH } = ARCH_SHAPE;
  const ledge = strata(u, y, v);
  const end = smooth(half * 0.3, half * 0.95, Math.abs(v));
  const body = thick * (1 + 0.45 * end) + ledge * 0.28 + Math.max(0, 1.2 - y) * 0.2;
  const crown = height * (1 - 0.22 * end) + (noise2(v * 0.4, u * 0.4) - 0.5) * 0.6;
  let s = smax(Math.abs(u) - body, Math.abs(v) - half - ledge * 0.35, 0.7);
  s = smax(s, y - crown, 0.55);
  if (y < 0) s -= -y * 0.4;
  const hole = (Math.hypot(v / holeW, Math.max(0, y - 0.35) / holeH) - 1) * Math.min(holeW, holeH) - ledge * 0.12;
  return smax(s, -hole, 0.35);
}

function gradient(sdf, x, y, z) {
  const e = 0.07;
  return [
    sdf(x + e, y, z) - sdf(x - e, y, z),
    sdf(x, y + e, z) - sdf(x, y - e, z),
    sdf(x, y, z + e) - sdf(x, y, z - e),
  ];
}

const CORNERS = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
const CELL_EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

function surfaceNet(sdf, min, max, step) {
  const nx = Math.max(2, Math.round((max[0] - min[0]) / step));
  const ny = Math.max(2, Math.round((max[1] - min[1]) / step));
  const nz = Math.max(2, Math.round((max[2] - min[2]) / step));
  const si = (i, j, k) => i + (nx + 1) * (j + (ny + 1) * k);
  const samp = new Float32Array((nx + 1) * (ny + 1) * (nz + 1));
  for (let k = 0; k <= nz; k += 1) {
    for (let j = 0; j <= ny; j += 1) {
      for (let i = 0; i <= nx; i += 1) {
        samp[si(i, j, k)] = sdf(min[0] + i * step, min[1] + j * step, min[2] + k * step);
      }
    }
  }
  const ci = (i, j, k) => i + nx * (j + ny * k);
  const vindex = new Int32Array(nx * ny * nz).fill(-1);
  const positions = [];
  const normals = [];
  for (let k = 0; k < nz; k += 1) {
    for (let j = 0; j < ny; j += 1) {
      for (let i = 0; i < nx; i += 1) {
        const vals = CORNERS.map(([di, dj, dk]) => samp[si(i + di, j + dj, k + dk)]);
        let neg = 0;
        for (const value of vals) if (value < 0) neg += 1;
        if (neg === 0 || neg === 8) continue;
        let x = 0;
        let y = 0;
        let z = 0;
        let count = 0;
        for (const [a, b] of CELL_EDGES) {
          const va = vals[a];
          const vb = vals[b];
          if ((va < 0) === (vb < 0)) continue;
          const t = va / (va - vb);
          const pa = CORNERS[a];
          const pb = CORNERS[b];
          x += min[0] + (i + pa[0] + (pb[0] - pa[0]) * t) * step;
          y += min[1] + (j + pa[1] + (pb[1] - pa[1]) * t) * step;
          z += min[2] + (k + pa[2] + (pb[2] - pa[2]) * t) * step;
          count += 1;
        }
        if (!count) continue;
        x /= count;
        y /= count;
        z /= count;
        const g = gradient(sdf, x, y, z);
        const len = Math.hypot(g[0], g[1], g[2]) || 1;
        vindex[ci(i, j, k)] = positions.length / 3;
        positions.push(x, y, z);
        normals.push(g[0] / len, g[1] / len, g[2] / len);
      }
    }
  }
  const indices = [];
  const pushQuad = (ids) => {
    if (ids.some((id) => id < 0)) return;
    const [a, b, c] = ids;
    const ax = positions[a * 3];
    const ay = positions[a * 3 + 1];
    const az = positions[a * 3 + 2];
    const abx = positions[b * 3] - ax;
    const aby = positions[b * 3 + 1] - ay;
    const abz = positions[b * 3 + 2] - az;
    const acx = positions[c * 3] - ax;
    const acy = positions[c * 3 + 1] - ay;
    const acz = positions[c * 3 + 2] - az;
    const nx = aby * acz - abz * acy;
    const nyFace = abz * acx - abx * acz;
    const nzFace = abx * acy - aby * acx;
    const outward = nx * normals[a * 3] + nyFace * normals[a * 3 + 1] + nzFace * normals[a * 3 + 2];
    const [i0, i1, i2, i3] = outward >= 0 ? ids : [ids[0], ids[3], ids[2], ids[1]];
    indices.push(i0, i1, i2, i0, i2, i3);
  };
  const vid = (i, j, k) => {
    if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return -1;
    return vindex[ci(i, j, k)];
  };
  const crosses = (i0, j0, k0, i1, j1, k1) => {
    if (i0 < 0 || j0 < 0 || k0 < 0 || i1 < 0 || j1 < 0 || k1 < 0) return false;
    if (i0 > nx || j0 > ny || k0 > nz || i1 > nx || j1 > ny || k1 > nz) return false;
    return (samp[si(i0, j0, k0)] < 0) !== (samp[si(i1, j1, k1)] < 0);
  };
  for (let k = 0; k <= nz; k += 1) {
    for (let j = 0; j <= ny; j += 1) {
      for (let i = 0; i < nx; i += 1) {
        if (!crosses(i, j, k, i + 1, j, k)) continue;
        pushQuad([vid(i, j - 1, k - 1), vid(i, j, k - 1), vid(i, j, k), vid(i, j - 1, k)]);
      }
    }
  }
  for (let k = 0; k <= nz; k += 1) {
    for (let j = 0; j < ny; j += 1) {
      for (let i = 0; i <= nx; i += 1) {
        if (!crosses(i, j, k, i, j + 1, k)) continue;
        pushQuad([vid(i - 1, j, k - 1), vid(i, j, k - 1), vid(i, j, k), vid(i - 1, j, k)]);
      }
    }
  }
  for (let k = 0; k < nz; k += 1) {
    for (let j = 0; j <= ny; j += 1) {
      for (let i = 0; i <= nx; i += 1) {
        if (!crosses(i, j, k, i, j, k + 1)) continue;
        pushQuad([vid(i - 1, j - 1, k), vid(i, j - 1, k), vid(i, j, k), vid(i - 1, j, k)]);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  return geometry;
}

let grain = null;

function grainMap() {
  if (grain) return grain;
  const n = 128;
  const data = new Uint8Array(n * n * 4);
  const byte = (v) => Math.max(0, Math.min(255, Math.round(v)));
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const u = x / n;
      const v = y / n;
      const r = noise2(u * 5, v * 5) * 0.65 + noise2(u * 11 + 2, v * 11) * 0.35;
      const g = noise2(u * 7 + 4, v * 3) * 0.6 + noise2(u * 15, v * 9 + 1) * 0.4;
      const b = noise2(u * 4 + 1, v * 8) * 0.55 + noise2(u * 13, v * 13 + 3) * 0.45;
      const a = noise2(u * 9 + 6, v * 6) * 0.7 + noise2(u * 18, v * 12) * 0.3;
      const i = (y * n + x) * 4;
      data[i] = byte(r * 255);
      data[i + 1] = byte(g * 255);
      data[i + 2] = byte(b * 255);
      data[i + 3] = byte(a * 255);
    }
  }
  const map = new THREE.DataTexture(data, n, n);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.colorSpace = THREE.NoColorSpace;
  map.needsUpdate = true;
  grain = map;
  return map;
}

function limestoneMaterial() {
  const material = new THREE.MeshStandardMaterial({
    color: 0xf3ecdf,
    roughness: 0.84,
    metalness: 0.03,
  });
  material.customProgramCacheKey = () => 'vellum-limestone-coast';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grainMap = { value: grainMap() };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLimeP;\nvarying vec3 vLimeN;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vLimeP = (modelMatrix * vec4(position, 1.0)).xyz;
        vLimeN = mat3(modelMatrix) * normal;`,
      );
    shader.fragmentShader = `varying vec3 vLimeP;\nvarying vec3 vLimeN;\nuniform sampler2D grainMap;\n${shader.fragmentShader}`
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 n0 = normalize(vLimeN);
        vec3 w = pow(abs(n0), vec3(4.0));
        w /= (w.x + w.y + w.z);
        vec3 p = vLimeP;
        vec4 tx = texture2D(grainMap, p.zy * 0.22);
        vec4 ty = texture2D(grainMap, p.xz * 0.22);
        vec4 tz = texture2D(grainMap, p.xy * 0.22);
        vec4 big = tx * w.x + ty * w.y + tz * w.z;
        vec4 fx = texture2D(grainMap, p.zy * vec2(0.9, 1.15));
        vec4 fy = texture2D(grainMap, p.xz * 1.0);
        vec4 fz = texture2D(grainMap, p.xy * vec2(0.9, 1.15));
        vec4 fine = fx * w.x + fy * w.y + fz * w.z;
        float side = w.x / (w.x + w.z + 0.0001);
        vec4 streak = mix(
          texture2D(grainMap, vec2(p.x * 0.31, p.y * 0.05)),
          texture2D(grainMap, vec2(p.z * 0.31, p.y * 0.05)),
          side
        );
        float ys = p.y + (big.r - 0.5) * 1.4 + (p.x + p.z) * 0.02;
        float bedA = texture2D(grainMap, vec2(0.31, ys * 0.11)).r;
        float bedB = texture2D(grainMap, vec2(0.67, ys * 0.24)).r;
        vec3 bone = vec3(0.93, 0.88, 0.78);
        vec3 shale = vec3(0.40, 0.44, 0.49);
        vec3 dusk = vec3(0.62, 0.40, 0.32);
        vec3 sage = vec3(0.46, 0.50, 0.36);
        vec3 col = mix(shale, bone, smoothstep(0.52, 0.66, bedB));
        col = mix(col, dusk, smoothstep(0.44, 0.6, bedA) * 0.55);
        col = mix(col, shale * 0.72, smoothstep(0.62, 0.78, big.r) * 0.45);
        col = mix(col, dusk, smoothstep(0.55, 0.8, streak.r) * 0.5);
        col *= 1.0 - smoothstep(0.52, 0.74, streak.g) * 0.28;
        float seam = abs(fract(ys / 0.55 + fine.r * 0.35) - 0.5);
        col *= 1.0 - (1.0 - smoothstep(0.02, 0.09, seam)) * 0.38 * (1.0 - w.y);
        col *= 0.78 + 0.4 * fine.r;
        float ledge = smoothstep(0.62, 0.9, n0.y);
        col = mix(col, sage, ledge * 0.42 * fine.a);
        diffuseColor.rgb *= col;`,
      );
  };
  return material;
}

export function buildCoast(scene) {
  const material = limestoneMaterial();
  for (const stack of COAST_STACKS) {
    const reach = stack.radius * 2.1;
    const geometry = surfaceNet(
      (x, y, z) => stackSdf(x, y, z, stack.radius, stack.height, stack.seed),
      [-reach, -0.45, -reach],
      [reach, stack.height * 1.2, reach],
      0.22,
    );
    const mesh = new THREE.Mesh(geometry, material);
    const ground = heightAt(stack.x, stack.z);
    mesh.position.set(stack.x, Math.min(ground, 0.02), stack.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  const { half, thick, height } = ARCH_SHAPE;
  const arch = new THREE.Mesh(
    surfaceNet(
      (u, y, v) => archSdf(u, y, v),
      [-(thick + 1.3), -0.35, -(half + 1.1)],
      [thick + 1.3, height + 0.7, half + 1.1],
      0.2,
    ),
    material,
  );
  arch.position.set(LIMESTONE_ARCH.x, heightAt(LIMESTONE_ARCH.x, LIMESTONE_ARCH.z) - 0.12, LIMESTONE_ARCH.z);
  arch.rotation.y = LIMESTONE_ARCH.yaw;
  arch.castShadow = true;
  arch.receiveShadow = true;
  scene.add(arch);
}
