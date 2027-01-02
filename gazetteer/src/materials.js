/** Procedural surfaces for the Isle of Vellum. Every texture is drawn in code. */

import * as THREE from 'three';
import {
  applyFoliageWind,
  applyGroundWetness,
  causticMaterial as causticNodeMaterial,
  flameMaterial as flameNodeMaterial,
  glassMaterial,
} from './nodes.js';

const TEX = 256;

function hash2(ix, iy) {
  let n = Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function fade(t) {
  return t * t * (3 - 2 * t);
}

function vnoise(x, y, px, py) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = fade(x - x0);
  const fy = fade(y - y0);
  const wrap = (i, p) => ((i % p) + p) % p;
  const h = (ix, iy) => hash2(wrap(ix, px), wrap(iy, py));
  const a = h(x0, y0);
  const b = h(x0 + 1, y0);
  const c = h(x0, y0 + 1);
  const d = h(x0 + 1, y0 + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

function fbm(x, y, px, py, octaves = 4) {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  let ppx = px;
  let ppy = py;
  for (let i = 0; i < octaves; i += 1) {
    sum += vnoise(x * freq, y * freq, ppx, ppy) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
    ppx *= 2;
    ppy *= 2;
  }
  return sum / norm;
}

function canvas(size) {
  const el = document.createElement('canvas');
  el.width = size;
  el.height = size;
  return el;
}

function put(el, paint) {
  const ctx = el.getContext('2d', { willReadFrequently: true });
  const image = ctx.createImageData(el.width, el.height);
  const height = new Float32Array(el.width * el.height);
  paint(image.data, height, el.width);
  ctx.putImageData(image, 0, 0);
  return { el, height, ctx };
}

function colorTex(el, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(el);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function dataTex(el) {
  const tex = new THREE.CanvasTexture(el);
  tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function normalsFrom(height, size, strength) {
  const el = canvas(size);
  const ctx = el.getContext('2d');
  const image = ctx.createImageData(size, size);
  const at = (x, y) => height[(((y + size) % size) * size) + ((x + size) % size)];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength;
      const dy = (at(x, y - 1) - at(x, y + 1)) * strength;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      image.data[i] = (dx * inv * 0.5 + 0.5) * 255;
      image.data[i + 1] = (dy * inv * 0.5 + 0.5) * 255;
      image.data[i + 2] = (inv * 0.5 + 0.5) * 255;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return dataTex(el);
}

function field(scale) {
  return (x, y) => {
    const u = (x / TEX) * scale;
    const v = (y / TEX) * scale;
    return fbm(u, v, scale, scale, 4);
  };
}

const library = {};

function buildLibrary() {
  if (library.ready) return library;

  const stoneN = field(8);
  const stone = put(canvas(TEX), (data, height, size) => {
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const n = stoneN(x, y);
        const ridge = 1 - Math.abs(fbm((x / size) * 16, (y / size) * 16, 16, 16, 3) * 2 - 1);
        const crack = Math.min(1, Math.max(0, (ridge - 0.72) / 0.2));
        const pit = Math.min(1, Math.max(0, (0.28 - n) / 0.18));
        const lichen = fbm((x / size) * 5 + 3, (y / size) * 5 + 1.2, 5, 5, 2);
        const salt = hash2(x, y) > 0.988;
        let r = 168 + n * 48;
        let g = 158 + n * 42;
        let b = 146 + n * 34;
        r = r * (1 - crack * 0.62) - pit * 28;
        g = g * (1 - crack * 0.58) - pit * 24;
        b = b * (1 - crack * 0.5) - pit * 18;
        if (lichen > 0.68) {
          const k = (lichen - 0.68) / 0.32;
          r = r * (1 - k) + 118 * k;
          g = g * (1 - k) + 132 * k;
          b = b * (1 - k) + 96 * k;
        }
        if (salt) {
          r = 236;
          g = 230;
          b = 214;
        }
        const i = (y * size + x) * 4;
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
        height[y * size + x] = n * 0.65 + crack * 0.35 - pit * 0.25 + (salt ? 0.4 : 0);
      }
    }
  });

  const lime = put(canvas(TEX), (data, height, size) => {
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const n = fbm((x / size) * 7, (y / size) * 7, 7, 7, 4);
        const pore = hash2(x * 3 + 1, y * 5) > 0.97;
        const vein = Math.abs(Math.sin((x * 0.08) + n * 6 + y * 0.02));
        let r = 214 + n * 28 - vein * 18;
        let g = 206 + n * 26 - vein * 16;
        let b = 190 + n * 22 - vein * 12;
        if (pore) {
          r -= 40;
          g -= 36;
          b -= 28;
        }
        const i = (y * size + x) * 4;
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
        height[y * size + x] = n * 0.4 + (1 - vein) * 0.25 - (pore ? 0.45 : 0);
      }
    }
  });

  const salt = put(canvas(TEX), (data, height, size) => {
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const n = fbm((x / size) * 10, (y / size) * 10, 10, 10, 3);
        const cell = Math.abs(Math.sin(x * 0.31 + n * 4) * Math.sin(y * 0.28 + n * 3));
        const facet = Math.min(1, Math.max(0, (cell - 0.35) / 0.55));
        let r = 214 + facet * 36;
        let g = 206 + facet * 28 + n * 10;
        let b = 196 + n * 16;
        if (hash2(x, y) > 0.96) {
          r = 255;
          g = 250;
          b = 240;
        }
        const i = (y * size + x) * 4;
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
        height[y * size + x] = facet * 0.85 + n * 0.15;
      }
    }
  });

  const bark = put(canvas(TEX), (data, height, size) => {
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const n = fbm((x / size) * 4, (y / size) * 10, 4, 10, 3);
        const groove = Math.pow(Math.abs(Math.sin(x * 0.22 + n * 5)), 1.4);
        let r = 92 - groove * 48 + n * 18;
        let g = 74 - groove * 36 + n * 12;
        let b = 58 - groove * 24 + n * 8;
        const i = (y * size + x) * 4;
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
        height[y * size + x] = (1 - groove) * 0.8 + n * 0.2;
      }
    }
  });

  const wood = put(canvas(TEX), (data, height, size) => {
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const n = fbm((x / size) * 2, (y / size) * 7, 2, 7, 4);
        const grain = 0.55 + 0.45 * Math.sin(y * 0.22 + n * 5);
        let r = 132 + grain * 28 + n * 18;
        let g = 96 + grain * 16 + n * 10;
        let b = 64 + grain * 8;
        const i = (y * size + x) * 4;
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
        height[y * size + x] = grain * 0.35 + n * 0.2;
      }
    }
  });

  const cloth = put(canvas(TEX), (data, height, size) => {
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const n = fbm((x / size) * 5, (y / size) * 5, 5, 5, 4);
        const nap = fbm((x / size) * 18, (y / size) * 14, 18, 14, 2);
        const tone = 196 + n * 22 + (nap - 0.5) * 16;
        const i = (y * size + x) * 4;
        data[i] = tone;
        data[i + 1] = tone - 3;
        data[i + 2] = tone - 8;
        data[i + 3] = 255;
        height[y * size + x] = n * 0.35 + nap * 0.15;
      }
    }
  });

  const leather = put(canvas(TEX), (data, height, size) => {
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const n = fbm((x / size) * 8, (y / size) * 8, 8, 8, 4);
        const crease = Math.pow(Math.abs(Math.sin(y * 0.09 + n * 5)), 6);
        let r = 92 + n * 36 - crease * 30;
        let g = 62 + n * 18 - crease * 20;
        let b = 44 + n * 10 - crease * 12;
        const i = (y * size + x) * 4;
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
        height[y * size + x] = n * 0.45 + crease * 0.4;
      }
    }
  });

  const skin = put(canvas(TEX), (data, height, size) => {
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const n = fbm((x / size) * 6, (y / size) * 6, 6, 6, 3);
        const r = 206 + n * 18;
        const g = 164 + n * 14;
        const b = 128 + n * 10;
        const i = (y * size + x) * 4;
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
        height[y * size + x] = n * 0.25;
      }
    }
  });

  const bronze = put(canvas(TEX), (data, height, size) => {
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const n = fbm((x / size) * 5, (y / size) * 5, 5, 5, 4);
        const verdigris = fbm((x / size) * 3 + 4, (y / size) * 3, 3, 3, 3);
        const scratch = Math.abs(Math.sin(x * 0.7 + y * 0.15 + n * 8)) > 0.92;
        let r = 150 + n * 40;
        let g = 96 + n * 24;
        let b = 58 + n * 16;
        if (verdigris > 0.62) {
          const k = (verdigris - 0.62) / 0.38;
          r = r * (1 - k) + 62 * k;
          g = g * (1 - k) + 112 * k;
          b = b * (1 - k) + 96 * k;
        }
        if (scratch) {
          r = 196;
          g = 154;
          b = 96;
        }
        const i = (y * size + x) * 4;
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
        height[y * size + x] = n * 0.35 + (verdigris > 0.62 ? 0.25 : 0) + (scratch ? 0.2 : 0);
      }
    }
  });

  const grit = put(canvas(TEX), (data, height, size) => {
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const n = fbm((x / size) * 14, (y / size) * 14, 14, 14, 4);
        const grain = fbm((x / size) * 36, (y / size) * 36, 36, 36, 2);
        const pebble = hash2(Math.floor(x / 3), Math.floor(y / 3));
        const fleck = hash2(x * 7, y * 11);
        let tone = 132 + n * 26 + grain * 12;
        if (pebble > 0.86) tone -= 18 + pebble * 8;
        if (fleck > 0.97) tone += 10;
        if (fleck < 0.03) tone -= 8;
        const i = (y * size + x) * 4;
        data[i] = Math.min(255, tone + 14);
        data[i + 1] = Math.min(255, tone + 4);
        data[i + 2] = Math.max(0, tone - 18);
        data[i + 3] = 255;
        height[y * size + x] = n * 0.35 + grain * 0.4 + (pebble > 0.82 ? 0.45 : 0);
      }
    }
  });

  library.stone = { map: colorTex(stone.el), normal: normalsFrom(stone.height, TEX, 3.2) };
  library.lime = { map: colorTex(lime.el), normal: normalsFrom(lime.height, TEX, 2.4) };
  library.salt = { map: colorTex(salt.el), normal: normalsFrom(salt.height, TEX, 3.6) };
  library.bark = { map: colorTex(bark.el), normal: normalsFrom(bark.height, TEX, 2.8) };
  library.wood = { map: colorTex(wood.el), normal: normalsFrom(wood.height, TEX, 1.8) };
  library.cloth = { map: colorTex(cloth.el), normal: normalsFrom(cloth.height, TEX, 2.2) };
  library.leather = { map: colorTex(leather.el), normal: normalsFrom(leather.height, TEX, 2.2) };
  library.skin = { map: colorTex(skin.el), normal: normalsFrom(skin.height, TEX, 1.1) };
  library.bronze = { map: colorTex(bronze.el), normal: normalsFrom(bronze.height, TEX, 2.1) };
  library.grit = { map: colorTex(grit.el), normal: normalsFrom(grit.height, TEX, 2.6) };
  library.ready = true;
  return library;
}

function tiled(tex, rx, ry) {
  const copy = tex.clone();
  copy.wrapS = THREE.RepeatWrapping;
  copy.wrapT = THREE.RepeatWrapping;
  copy.repeat.set(rx, ry);
  copy.needsUpdate = true;
  return copy;
}

function standard(map, normal, color, roughness, metalness, rx = 1, ry = 1) {
  buildLibrary();
  return new THREE.MeshStandardMaterial({
    color,
    map: tiled(map, rx, ry),
    normalMap: tiled(normal, rx, ry),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness,
    metalness,
  });
}

export function stoneMaterial(color = 0xffffff) {
  const maps = buildLibrary();
  return standard(maps.stone.map, maps.stone.normal, color, 0.92, 0.04, 1.4, 1.4);
}

export function limestoneMaterial(color = 0xffffff) {
  const maps = buildLibrary();
  return standard(maps.lime.map, maps.lime.normal, color, 0.86, 0.02, 1.2, 1.2);
}

export function saltMaterial(color = 0xfff6ea) {
  const maps = buildLibrary();
  const mat = standard(maps.salt.map, maps.salt.normal, color, 0.42, 0.06, 1.6, 1.6);
  mat.emissive = new THREE.Color(0xf0e2cc);
  mat.emissiveIntensity = 0.08;
  return mat;
}

export function barkMaterial(color = 0xffffff) {
  const maps = buildLibrary();
  return standard(maps.bark.map, maps.bark.normal, color, 0.94, 0.02, 1, 2);
}

export function woodMaterial(color = 0xffffff, rx = 1, ry = 3) {
  const maps = buildLibrary();
  const mat = standard(maps.wood.map, maps.wood.normal, color, 0.72, 0.04, rx, ry);
  mat.normalScale.set(0.35, 0.35);
  return mat;
}

export function clothMaterial(color) {
  const maps = buildLibrary();
  const mat = standard(maps.cloth.map, maps.cloth.normal, color, 0.92, 0.0, 2, 2);
  mat.normalScale.set(0.28, 0.28);
  mat.emissive = new THREE.Color(0x6a1c14);
  mat.emissiveIntensity = 0;
  return mat;
}

export function leatherMaterial(color = 0xffffff) {
  const maps = buildLibrary();
  return standard(maps.leather.map, maps.leather.normal, color, 0.68, 0.06, 2, 2);
}

export function skinMaterial() {
  const maps = buildLibrary();
  return standard(maps.skin.map, maps.skin.normal, 0xfff4ea, 0.58, 0.02, 1, 1);
}

export function brassMaterial() {
  return new THREE.MeshStandardMaterial({
    color: 0xc6a15a,
    roughness: 0.32,
    metalness: 0.86,
  });
}

export function bronzeMaterial() {
  const maps = buildLibrary();
  return new THREE.MeshPhysicalMaterial({
    map: tiled(maps.bronze.map, 1.5, 1.2),
    normalMap: tiled(maps.bronze.normal, 1.5, 1.2),
    normalScale: new THREE.Vector2(0.22, 0.22),
    color: 0xffffff,
    roughness: 0.38,
    metalness: 0.82,
    clearcoat: 0.28,
    clearcoatRoughness: 0.42,
  });
}

export function groundMaterial() {
  const maps = buildLibrary();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: tiled(maps.grit.map, 36, 36),
    normalMap: tiled(maps.grit.normal, 36, 36),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.9,
    metalness: 0.02,
  });
  return applyGroundWetness(mat);
}

export function foliageMaterial() {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  applyFoliageWind(mat);
  return { material: mat };
}

let glassMat = null;

export function sharedGlass() {
  if (glassMat) return glassMat;
  glassMat = glassMaterial();
  return glassMat;
}

let flameMat = null;

export function flameMaterial() {
  if (flameMat) return flameMat;
  flameMat = flameNodeMaterial();
  return flameMat;
}

let causticMat = null;

export function causticMaterial() {
  if (causticMat) return causticMat;
  causticMat = causticNodeMaterial();
  return causticMat;
}

export function carvedRock(seed) {
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = fbm(x * 2.6 + seed, y * 2.2 + seed * 0.3, 8, 8, 4);
    const ridge = fbm(z * 3.4 - seed, x * 1.8 + seed * 0.7, 8, 8, 2);
    const chip = (n - 0.52) * 0.46 + (ridge - 0.5) * 0.18;
    const len = Math.hypot(x, y, z) || 1;
    const s = Math.min(1.08, Math.max(0.52, 1 + chip));
    const squat = y < -0.15 ? 0.62 : 0.78;
    pos.setXYZ(i, (x / len) * s * (1.04 + ridge * 0.08), (y / len) * s * squat, (z / len) * s);
  }
  geo.computeVertexNormals();
  return geo;
}

let blank = null;

export function whiteMap() {
  if (blank) return blank;
  const el = canvas(2);
  const ctx = el.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 2, 2);
  blank = colorTex(el);
  return blank;
}

export function toon(color) {
  return clothMaterial(color);
}

export function clay(color) {
  return stoneMaterial(color);
}
