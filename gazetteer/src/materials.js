/** Procedural surfaces for the Isle of Vellum. Every texture is drawn in code. */

import * as THREE from 'three';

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
        const n = fbm((x / size) * 10, (y / size) * 10, 10, 10, 4);
        const pebble = hash2(x * 2, y * 3) > 0.985;
        let tone = 214 + n * 28;
        if (pebble) tone -= 36;
        if (hash2(x, y) > 0.992) tone = 248;
        const i = (y * size + x) * 4;
        data[i] = tone;
        data[i + 1] = tone - 2;
        data[i + 2] = tone - 8;
        data[i + 3] = 255;
        height[y * size + x] = n * 0.55 + (pebble ? 0.45 : 0);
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
    map: tiled(maps.grit.map, 42, 42),
    normalMap: tiled(maps.grit.normal, 42, 42),
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.94,
    metalness: 0.02,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vGroundY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGroundY = position.y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGroundY;')
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float vellumWet = 1.0 - smoothstep(-0.05, 0.85, vGroundY);
        roughnessFactor = mix(roughnessFactor, 0.2, vellumWet);`,
      );
  };
  mat.customProgramCacheKey = () => 'vellum-ground';
  return mat;
}

export function foliageMaterial() {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const uniforms = { uTime: { value: 0 } };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = `uniform float uTime;\n${shader.vertexShader.replace(
      '#include <begin_vertex>',
      `vec3 transformed = vec3(position);
      float tip = clamp(position.y, 0.0, 1.0);
      float gust = sin(uTime * 1.55 + instanceMatrix[3].x * 0.57 + instanceMatrix[3].z * 0.41);
      transformed.x += gust * tip * tip * 0.2;
      transformed.z += cos(uTime * 1.15 + instanceMatrix[3].z * 0.33) * tip * tip * 0.1;`,
    )}`;
  };
  mat.customProgramCacheKey = () => 'vellum-foliage';
  return { material: mat, uniforms };
}

let glassMat = null;

export function sharedGlass() {
  if (glassMat) return glassMat;
  glassMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xd8f6fb) },
      uGlow: { value: new THREE.Color(0x1c6d78) },
      uSun: { value: new THREE.Vector3(-38, 30, 16).normalize() },
    },
    vertexShader: `
      #include <common>
      #include <fog_pars_vertex>
      varying vec3 vWorld;
      varying vec3 vNormalW;
      void main() {
        #ifdef USE_INSTANCING
          vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        #else
          vec4 world = modelMatrix * vec4(position, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
        #endif
        vWorld = world.xyz;
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <common>
      #include <fog_pars_fragment>
      varying vec3 vWorld;
      varying vec3 vNormalW;
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uGlow;
      uniform vec3 uSun;
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - max(dot(N, V), 0.0), 2.15);
        float film = sin(dot(N, vec3(0.4, 1.0, 0.2)) * 14.0 + vWorld.y * 2.4 + uTime * 0.55);
        vec3 irid = mix(vec3(0.55, 0.9, 0.95), vec3(0.95, 0.75, 0.9), film * 0.5 + 0.5);
        float ndl = max(dot(N, uSun), 0.0);
        float vein = smoothstep(0.72, 0.98, sin(vWorld.y * 7.0 + N.x * 10.0 + uTime * 0.35));
        vec3 col = mix(uGlow, uColor, 0.35 + fres * 0.65);
        col = mix(col, irid, fres * 0.55);
        col += uColor * ndl * 0.28;
        col += vec3(0.85, 0.97, 1.0) * vein * 0.22;
        col += vec3(1.0, 0.98, 0.94) * pow(fres, 5.0) * 0.45;
        float alpha = 0.22 + fres * 0.62;
        gl_FragColor = vec4(col, alpha);
        #include <fog_fragment>
      }
    `,
  });
  return glassMat;
}

let flameMat = null;

export function flameMaterial() {
  if (flameMat) return flameMat;
  flameMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      #include <common>
      #include <fog_pars_vertex>
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 transformed = position;
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <fog_pars_fragment>
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        float n = sin(vUv.x * 18.0 + uTime * 7.0) * sin(vUv.y * 10.0 - uTime * 9.0);
        float tongue = smoothstep(0.52, 0.12, abs(vUv.x - 0.5) + n * 0.07 * vUv.y);
        float body = smoothstep(0.02, 0.18, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
        float mask = tongue * body;
        vec3 hot = mix(vec3(0.85, 0.22, 0.05), vec3(1.0, 0.78, 0.35), smoothstep(0.15, 0.85, vUv.y));
        hot = mix(hot, vec3(1.0, 0.95, 0.8), smoothstep(0.45, 0.9, vUv.y) * 0.7);
        gl_FragColor = vec4(hot, mask);
        #include <fog_fragment>
      }
    `,
  });
  return flameMat;
}

let causticMat = null;

export function causticMaterial() {
  if (causticMat) return causticMat;
  causticMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      #include <common>
      #include <fog_pars_vertex>
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <fog_pars_fragment>
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float rip = sin(r * 28.0 - uTime * 2.4) * sin(p.x * 16.0 + uTime) * sin(p.y * 14.0 - uTime * 0.8);
        float mask = smoothstep(1.0, 0.2, r) * smoothstep(0.35, 0.7, rip * 0.5 + 0.5);
        vec3 col = vec3(0.65, 0.85, 0.8) * mask;
        gl_FragColor = vec4(col, mask * 0.55);
        #include <fog_fragment>
      }
    `,
  });
  return causticMat;
}

export function carvedRock(seed) {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = fbm(x * 2.4 + seed, y * 2.1 + seed * 0.3, 8, 8, 3);
    const chip = (n - 0.55) * 0.38;
    const len = Math.hypot(x, y, z) || 1;
    const s = Math.min(1.02, Math.max(0.58, 1 + chip));
    pos.setXYZ(i, (x / len) * s, (y / len) * s * 0.82, (z / len) * s);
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
