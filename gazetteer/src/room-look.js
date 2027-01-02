/** Procedural white-room finishes and furnishings. Original canvas work, no imported assets. */

import * as THREE from 'three';
import { DESK, collidersFor, setActiveRoomColliders } from './room-style.js';
import { WHITE_ROOM } from './level.js';
import { brassMaterial, clothMaterial, woodMaterial } from './materials.js';

const TEX = 256;

function hash2(ix, iy) {
  let n = Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function canvas() {
  const el = document.createElement('canvas');
  el.width = TEX;
  el.height = TEX;
  return el;
}

function tex(el, rx, ry) {
  const map = new THREE.CanvasTexture(el);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  map.repeat.set(rx, ry);
  return map;
}

function paint(draw) {
  const el = canvas();
  const ctx = el.getContext('2d');
  draw(ctx);
  return el;
}

function plaster(base, fleck) {
  return paint((ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, TEX, TEX);
    for (let i = 0; i < 900; i += 1) {
      const x = hash2(i, 3) * TEX;
      const y = hash2(i, 9) * TEX;
      ctx.fillStyle = fleck;
      ctx.globalAlpha = 0.08 + hash2(i, 1) * 0.12;
      ctx.fillRect(x, y, 1.4, 1.4);
    }
    ctx.globalAlpha = 1;
  });
}

function fade(t) {
  return t * t * (3 - 2 * t);
}

function wrapIndex(i, period) {
  return ((i % period) + period) % period;
}

function vnoise(x, y, periodX, periodY) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = fade(x - x0);
  const fy = fade(y - y0);
  const h = (ix, iy) => hash2(wrapIndex(ix, periodX), wrapIndex(iy, periodY));
  const a = h(x0, y0);
  const b = h(x0 + 1, y0);
  const c = h(x0, y0 + 1);
  const d = h(x0 + 1, y0 + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

function fbm(x, y, period) {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  let span = period;
  for (let i = 0; i < 4; i += 1) {
    sum += vnoise(x * freq, y * freq, span, span) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
    span *= 2;
  }
  return sum / norm;
}

function surfaceMaps(paintPixel) {
  const color = canvas();
  const normal = canvas();
  const colorCtx = color.getContext('2d');
  const normalCtx = normal.getContext('2d');
  const colorImage = colorCtx.createImageData(TEX, TEX);
  const normalImage = normalCtx.createImageData(TEX, TEX);
  const height = new Float32Array(TEX * TEX);
  for (let y = 0; y < TEX; y += 1) {
    for (let x = 0; x < TEX; x += 1) {
      const sample = paintPixel(x, y);
      const i = (y * TEX + x) * 4;
      colorImage.data[i] = sample.r;
      colorImage.data[i + 1] = sample.g;
      colorImage.data[i + 2] = sample.b;
      colorImage.data[i + 3] = 255;
      height[y * TEX + x] = sample.h;
    }
  }
  const at = (x, y) => height[((y + TEX) % TEX) * TEX + ((x + TEX) % TEX)];
  for (let y = 0; y < TEX; y += 1) {
    for (let x = 0; x < TEX; x += 1) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * 2.4;
      const dy = (at(x, y - 1) - at(x, y + 1)) * 2.4;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const i = (y * TEX + x) * 4;
      normalImage.data[i] = (dx * inv * 0.5 + 0.5) * 255;
      normalImage.data[i + 1] = (dy * inv * 0.5 + 0.5) * 255;
      normalImage.data[i + 2] = (inv * 0.5 + 0.5) * 255;
      normalImage.data[i + 3] = 255;
    }
  }
  colorCtx.putImageData(colorImage, 0, 0);
  normalCtx.putImageData(normalImage, 0, 0);
  const map = tex(color, 1, 1);
  const normalMap = new THREE.CanvasTexture(normal);
  normalMap.colorSpace = THREE.LinearSRGBColorSpace;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.anisotropy = 4;
  return { map, normalMap };
}

let whiteWallMaps = null;
let whiteFloorMaps = null;
let whiteCeilMaps = null;

function mapsForWhite(kind) {
  if (kind === 'floor') {
    if (!whiteFloorMaps) {
      whiteFloorMaps = surfaceMaps((x, y) => {
        const n = fbm((x / TEX) * 8, (y / TEX) * 8, 8);
        const tileX = x % 64;
        const tileY = y % 64;
        const grout = tileX < 3 || tileY < 3;
        const shade = grout ? 196 : 232 + n * 16;
        return {
          r: shade,
          g: shade - (grout ? 4 : 1),
          b: shade - (grout ? 10 : 4),
          h: grout ? 0.18 : 0.55 + n * 0.2,
        };
      });
      whiteFloorMaps.map.repeat.set(3.2, 3.4);
      whiteFloorMaps.normalMap.repeat.set(3.2, 3.4);
    }
    return whiteFloorMaps;
  }
  if (kind === 'ceiling') {
    if (!whiteCeilMaps) {
      whiteCeilMaps = surfaceMaps((x, y) => {
        const n = fbm((x / TEX) * 12, (y / TEX) * 12, 12);
        const shade = 242 + n * 10;
        return { r: shade, g: shade - 1, b: shade - 4, h: 0.42 + n * 0.18 };
      });
      whiteCeilMaps.map.repeat.set(2.4, 2.6);
      whiteCeilMaps.normalMap.repeat.set(2.4, 2.6);
    }
    return whiteCeilMaps;
  }
  if (!whiteWallMaps) {
    whiteWallMaps = surfaceMaps((x, y) => {
      const n = fbm((x / TEX) * 10, (y / TEX) * 10, 10);
      const fleck = hash2(x % TEX, y % TEX) > 0.985 ? -10 : 0;
      const shade = 238 + n * 12 + fleck;
      return { r: shade, g: shade - 1, b: shade - 3, h: 0.4 + n * 0.28 };
    });
    whiteWallMaps.map.repeat.set(2.2, 1.6);
    whiteWallMaps.normalMap.repeat.set(2.2, 1.6);
  }
  return whiteWallMaps;
}

export function whiteRoomSurface(kind, emissiveIntensity) {
  const maps = mapsForWhite(kind);
  const mat = new THREE.MeshStandardMaterial({
    map: maps.map,
    normalMap: maps.normalMap,
    normalScale: new THREE.Vector2(kind === 'floor' ? 0.42 : 0.28, kind === 'floor' ? 0.42 : 0.28),
    color: 0xffffff,
    roughness: kind === 'floor' ? 0.62 : 0.84,
    metalness: 0.02,
    emissive: kind === 'ceiling' ? 0xfff6ee : 0xfffaf6,
    emissiveIntensity,
    fog: false,
  });
  mat.userData.roomSurface = kind;
  return mat;
}

function boards(base, line, gap) {
  return paint((ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, TEX, TEX);
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.2;
    for (let y = 0; y < TEX; y += gap) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(TEX, y + 0.5);
      ctx.stroke();
      const shift = ((y / gap) % 2) * 28;
      for (let x = shift; x < TEX; x += 56) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + gap);
        ctx.stroke();
      }
    }
  });
}

function herringbone(a, b) {
  return paint((ctx) => {
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, TEX, TEX);
    const w = 18;
    const h = 8;
    for (let row = -2; row < TEX / h + 2; row += 1) {
      for (let col = -2; col < TEX / w + 2; col += 1) {
        const odd = (row + col) & 1;
        ctx.save();
        ctx.translate(col * w, row * h);
        ctx.rotate(odd ? 0.7 : -0.7);
        ctx.fillStyle = odd ? b : a;
        ctx.fillRect(-w * 0.45, -h * 0.35, w * 0.9, h * 0.7);
        ctx.restore();
      }
    }
  });
}

function tiles(base, grout) {
  return paint((ctx) => {
    ctx.fillStyle = grout;
    ctx.fillRect(0, 0, TEX, TEX);
    const n = 8;
    const s = TEX / n;
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        const shade = 210 + Math.floor(hash2(x, y) * 28);
        ctx.fillStyle = `rgb(${shade},${shade - 8},${shade - 18})`;
        ctx.fillRect(x * s + 1.5, y * s + 1.5, s - 3, s - 3);
      }
    }
    ctx.fillStyle = base;
    ctx.globalAlpha = 0.18;
    ctx.fillRect(0, 0, TEX, TEX);
    ctx.globalAlpha = 1;
  });
}

function weave(base, thread) {
  return paint((ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, TEX, TEX);
    ctx.strokeStyle = thread;
    ctx.lineWidth = 1;
    for (let i = 0; i < TEX; i += 4) {
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, TEX);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(TEX, i);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
}

function panels(base, frame, inset) {
  return paint((ctx) => {
    ctx.fillStyle = frame;
    ctx.fillRect(0, 0, TEX, TEX);
    const cols = 2;
    const rows = 2;
    const gap = 14;
    const w = (TEX - gap * (cols + 1)) / cols;
    const h = (TEX - gap * (rows + 1)) / rows;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const x = gap + col * (w + gap);
        const y = gap + row * (h + gap);
        ctx.fillStyle = base;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = inset;
        ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
        ctx.strokeStyle = frame;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 8.5, y + 8.5, w - 17, h - 17);
        ctx.strokeStyle = 'rgba(255, 236, 210, 0.18)';
        ctx.beginPath();
        ctx.moveTo(x + 12, y + h - 14);
        ctx.lineTo(x + w - 12, y + 14);
        ctx.stroke();
      }
    }
  });
}

const MAPS = {
  whiteWall: () => plaster('#f4f4f4', '#d8d8d8'),
  limeWall: () => plaster('#efe2cc', '#d8c4a4'),
  sageWall: () => plaster('#c5cbb4', '#9aa388'),
  inkWall: () => plaster('#4a5868', '#2c3848'),
  oakWall: () => panels('#c4a574', '#8a6840', '#d4b888'),
  whiteFloor: () => plaster('#f4f4f4', '#e0e0e0'),
  oakFloor: () => boards('#d2b48c', '#b08960', 22),
  walnutFloor: () => herringbone('#6b4630', '#543624'),
  limeFloor: () => tiles('#d8d0c2', '#b8b0a4'),
  rushFloor: () => weave('#c4b07a', '#9a8450'),
};

function finishMat(map, color, roughness, emit, emitI, rx, ry) {
  return new THREE.MeshStandardMaterial({
    map: tex(map, rx, ry),
    color,
    roughness,
    metalness: 0,
    emissive: emit,
    emissiveIntensity: emitI,
    fog: false,
  });
}

const WALL_FINISH = {
  white: () => whiteRoomSurface('wall', 0.045),
  limewash: () => finishMat(MAPS.limeWall(), 0xffffff, 0.9, 0xf3e6cf, 0.08, 2, 2),
  sage: () => finishMat(MAPS.sageWall(), 0xffffff, 0.88, 0xdde4cc, 0.05, 2, 2),
  ink: () => finishMat(MAPS.inkWall(), 0xffffff, 0.78, 0x1a2430, 0.04, 2, 2),
  oak: () => finishMat(MAPS.oakWall(), 0xffffff, 0.7, 0x3a2818, 0.03, 2, 1.4),
};

const FLOOR_FINISH = {
  white: () => whiteRoomSurface('floor', 0.03),
  oak: () => finishMat(MAPS.oakFloor(), 0xffffff, 0.62, 0x3a2810, 0.04, 4, 4),
  walnut: () => finishMat(MAPS.walnutFloor(), 0xffffff, 0.55, 0x1a1008, 0.03, 3, 3),
  limestone: () => finishMat(MAPS.limeFloor(), 0xffffff, 0.74, 0x2a2820, 0.04, 3, 3),
  rush: () => finishMat(MAPS.rushFloor(), 0xffffff, 0.92, 0x3a3018, 0.04, 5, 5),
};

const CEIL_FINISH = {
  white: () => whiteRoomSurface('ceiling', 0.16),
  limewash: () => finishMat(MAPS.limeWall(), 0xfff6ea, 0.9, 0xfff1dc, 0.22, 2, 2),
  sage: () => finishMat(MAPS.sageWall(), 0xf4f6ee, 0.88, 0xe8eedc, 0.18, 2, 2),
  ink: () => finishMat(MAPS.inkWall(), 0xd8dee6, 0.82, 0xc8d0dc, 0.16, 2, 2),
  oak: () => finishMat(MAPS.oakWall(), 0xf0e2cc, 0.78, 0xfff4e4, 0.18, 2, 2),
};

export const LIGHT_MOODS = {
  day: {
    lamp: 0xfff8f1,
    panel: 0xfff4ea,
    panelI: 6.1,
    fill: 0xfff6ee,
    fillI: 2.15,
    door: 0xfff1e4,
    doorI: 2.4,
    bounce: 0xf3e2d2,
    bounceI: 1.15,
    hearth: 0,
    sun: 0xffe0c2,
    sunI: 2.75,
    hemi: 0xfff1e4,
    hemiGround: 0x6e5344,
    hemiI: 0.92,
    rim: 0x8eb4c9,
    rimI: 0.42,
    envI: 0.62,
    emit: 0xfffaf6,
    emitI: 0.045,
    floorEmitI: 0.03,
    ceilEmit: 0xfff6ee,
    ceilEmitI: 0.16,
  },
  warm: {
    lamp: 0xffe2b8,
    panel: 0xffd7a8,
    panelI: 5.2,
    fill: 0xffe0c0,
    fillI: 4.2,
    door: 0xffd4a0,
    doorI: 2.4,
    bounce: 0xffe0c0,
    bounceI: 0.95,
    hearth: 0,
    sun: 0xffd8b0,
    sunI: 2.45,
    hemi: 0xffe0c4,
    hemiGround: 0x6e5344,
    hemiI: 0.84,
    rim: 0xc8b49a,
    rimI: 0.36,
    envI: 0.52,
    emit: 0xfff0dc,
    emitI: 0.04,
    floorEmitI: 0.026,
    ceilEmit: 0xffe8cc,
    ceilEmitI: 0.14,
  },
  dusk: {
    lamp: 0xffc48a,
    panel: 0xffb070,
    panelI: 3.4,
    fill: 0xe8a070,
    fillI: 2.8,
    door: 0xffc090,
    doorI: 1.8,
    bounce: 0xe8a070,
    bounceI: 0.7,
    hearth: 0,
    sun: 0xffb080,
    sunI: 1.15,
    hemi: 0xe8a070,
    hemiGround: 0x3a2a22,
    hemiI: 0.42,
    rim: 0xc88860,
    rimI: 0.22,
    envI: 0.26,
    emit: 0xf0c8a4,
    emitI: 0.028,
    floorEmitI: 0.016,
    ceilEmit: 0xf6d0b0,
    ceilEmitI: 0.08,
  },
  moon: {
    lamp: 0xd4e4ff,
    panel: 0xc5d8f0,
    panelI: 1.15,
    fill: 0xb8cce8,
    fillI: 0.85,
    door: 0xc8d8f0,
    doorI: 0.55,
    bounce: 0xb8cce8,
    bounceI: 0.22,
    hearth: 0,
    sun: 0xb7c8e4,
    sunI: 0.48,
    hemi: 0xa9c0e2,
    hemiGround: 0x1c2836,
    hemiI: 0.24,
    rim: 0x7e9cc6,
    rimI: 0.16,
    envI: 0.12,
    emit: 0xc8d6ee,
    emitI: 0.018,
    floorEmitI: 0.01,
    ceilEmit: 0xd4def2,
    ceilEmitI: 0.05,
  },
  hearth: {
    lamp: 0xffd0a0,
    panel: 0xffc090,
    panelI: 2.2,
    fill: 0xffb070,
    fillI: 2.0,
    door: 0xffc8a0,
    doorI: 1.4,
    bounce: 0xffb070,
    bounceI: 0.85,
    hearth: 4.6,
    sun: 0xffc090,
    sunI: 1.55,
    hemi: 0xffb070,
    hemiGround: 0x4a3020,
    hemiI: 0.5,
    rim: 0xd89868,
    rimI: 0.24,
    envI: 0.32,
    emit: 0xffd8b0,
    emitI: 0.03,
    floorEmitI: 0.018,
    ceilEmit: 0xffe0c0,
    ceilEmitI: 0.09,
  },
};

function paintSurface(material, mood, kind) {
  if (!material?.userData?.roomSurface) return;
  if (kind === 'ceiling') {
    material.emissive.setHex(mood.ceilEmit);
    material.emissiveIntensity = mood.ceilEmitI;
    return;
  }
  material.emissive.setHex(mood.emit);
  material.emissiveIntensity = kind === 'floor' ? mood.floorEmitI : mood.emitI;
}

function mesh(geo, mat, x, y, z) {
  const item = new THREE.Mesh(geo, mat);
  item.position.set(x, y, z);
  item.castShadow = true;
  item.receiveShadow = true;
  return item;
}

function roomWood(color, rx, ry) {
  const mat = woodMaterial(color, rx, ry);
  mat.fog = false;
  return mat;
}

function roomCloth(color) {
  const mat = clothMaterial(color);
  mat.fog = false;
  return mat;
}

function roomBrass() {
  const mat = brassMaterial();
  mat.fog = false;
  return mat;
}

function buildDesk(group) {
  const wood = roomWood(0xc4a070, 1, 2);
  const brass = roomBrass();
  const paper = new THREE.MeshStandardMaterial({ color: 0xf3e6cf, roughness: 0.9, fog: false });
  const floor = WHITE_ROOM.floor;
  const top = mesh(new THREE.BoxGeometry(1.15, 0.07, 0.58), wood, DESK.x, floor + 0.78, DESK.z);
  const legGeo = new THREE.BoxGeometry(0.07, 0.74, 0.07);
  group.add(
    top,
    mesh(legGeo, wood, DESK.x - 0.48, floor + 0.37, DESK.z - 0.22),
    mesh(legGeo, wood, DESK.x + 0.48, floor + 0.37, DESK.z - 0.22),
    mesh(legGeo, wood, DESK.x - 0.48, floor + 0.37, DESK.z + 0.22),
    mesh(legGeo, wood, DESK.x + 0.48, floor + 0.37, DESK.z + 0.22),
    mesh(new THREE.BoxGeometry(0.42, 0.012, 0.3), paper, DESK.x + 0.12, floor + 0.825, DESK.z),
    mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.12, 8), brass, DESK.x - 0.32, floor + 0.88, DESK.z + 0.08),
  );
}

function addStudy(group) {
  const wood = roomWood(0xb08960, 1, 2);
  const cloth = roomCloth(0x6a5344);
  const brass = roomBrass();
  const floor = WHITE_ROOM.floor;
  const books = [
    [0x6a3a32, 3.34, floor + 1.4, 22.86],
    [0x3d4a5c, 3.34, floor + 1.4, 23.08],
    [0xc4a574, 3.34, floor + 1.84, 23.22],
  ];
  group.add(
    mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.46, 10), wood, -3.42, floor + 0.23, 20.85),
    mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 10), cloth, -3.42, floor + 0.48, 20.85),
    mesh(new THREE.BoxGeometry(0.85, 0.48, 0.52), wood, 4.32, floor + 0.24, 21.15),
    mesh(new THREE.BoxGeometry(0.88, 0.06, 0.55), brass, 4.32, floor + 0.5, 21.15),
    mesh(new THREE.BoxGeometry(0.12, 0.7, 1.15), wood, 3.15, floor + 1.55, 23.12),
    mesh(new THREE.BoxGeometry(0.28, 0.08, 1.05), wood, 3.28, floor + 1.28, 23.12),
    mesh(new THREE.BoxGeometry(0.28, 0.08, 1.05), wood, 3.28, floor + 1.72, 23.12),
  );
  for (const [color, x, y, z] of books) {
    group.add(mesh(new THREE.BoxGeometry(0.08, 0.22, 0.16), roomCloth(color), x, y, z));
  }
}

function addParlor(group) {
  const wood = roomWood(0x8a6844, 1, 2);
  const cloth = roomCloth(0x7a3d32);
  const leaf = roomCloth(0x4d6a48);
  const pot = new THREE.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.7, fog: false });
  const floor = WHITE_ROOM.floor;
  group.add(
    mesh(new THREE.BoxGeometry(0.48, 0.42, 1.35), wood, 4.22, floor + 0.21, 18.35),
    mesh(new THREE.BoxGeometry(0.5, 0.08, 1.38), cloth, 4.22, floor + 0.46, 18.35),
    mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.42, 10), wood, 4.28, floor + 0.21, 16.45),
    mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.28, 8), pot, -4.32, floor + 0.14, 16.55),
    mesh(new THREE.SphereGeometry(0.28, 8, 6), leaf, -4.32, floor + 0.48, 16.55),
  );
}

function addChart(group) {
  const wood = roomWood(0x6b4a32, 1, 3);
  const brass = roomBrass();
  const paper = new THREE.MeshStandardMaterial({ color: 0xefe2cc, roughness: 0.88, fog: false });
  const floor = WHITE_ROOM.floor;
  const table = mesh(new THREE.BoxGeometry(1.35, 0.08, 0.85), wood, 4.18, floor + 0.82, 20.45);
  table.rotation.z = -0.12;
  group.add(
    table,
    mesh(new THREE.BoxGeometry(0.08, 0.78, 0.08), wood, 3.62, floor + 0.39, 20.15),
    mesh(new THREE.BoxGeometry(0.08, 0.78, 0.08), wood, 4.72, floor + 0.39, 20.15),
    mesh(new THREE.BoxGeometry(0.08, 0.78, 0.08), wood, 3.62, floor + 0.39, 20.75),
    mesh(new THREE.BoxGeometry(0.08, 0.78, 0.08), wood, 4.72, floor + 0.39, 20.75),
    mesh(new THREE.BoxGeometry(0.7, 0.01, 0.5), paper, 4.18, floor + 0.87, 20.45),
    mesh(new THREE.BoxGeometry(0.42, 1.55, 0.95), wood, -4.28, floor + 0.78, 16.15),
    mesh(new THREE.BoxGeometry(0.36, 0.04, 0.88), wood, -4.22, floor + 0.42, 16.15),
    mesh(new THREE.BoxGeometry(0.36, 0.04, 0.88), wood, -4.22, floor + 0.86, 16.15),
    mesh(new THREE.BoxGeometry(0.36, 0.04, 0.88), wood, -4.22, floor + 1.28, 16.15),
    mesh(new THREE.SphereGeometry(0.2, 12, 10), brass, 3.85, floor + 1.12, 22.55),
    mesh(new THREE.CylinderGeometry(0.04, 0.12, 0.28, 8), wood, 3.85, floor + 0.86, 22.55),
  );
  const spines = [0x6a3a32, 0x3d4a5c, 0xc4a574, 0x4d6a48];
  spines.forEach((color, i) => {
    group.add(mesh(new THREE.BoxGeometry(0.08, 0.28, 0.14), roomCloth(color), -4.18, floor + 1.04, 15.86 + i * 0.18));
  });
}

const BUILDERS = {
  bare: () => {},
  study: addStudy,
  parlor: addParlor,
  chart: addChart,
};

export function createRoomLook(scene, room, parts, sceneLights) {
  const wallCache = {};
  const floorCache = {};
  const ceilCache = {};
  const stepCache = {};
  const furniture = new THREE.Group();
  let currentMood = LIGHT_MOODS.day;
  furniture.name = 'room-furniture';
  room.add(furniture);
  const desk = new THREE.Group();
  desk.name = 'writing-desk';
  buildDesk(desk);
  furniture.add(desk);
  const sets = {};

  const hearth = new THREE.PointLight(0xffb070, 0, 9, 2);
  hearth.position.set(0, WHITE_ROOM.floor + 1.4, WHITE_ROOM.z + WHITE_ROOM.halfZ - 1.1);
  scene.add(hearth);

  function wallMat(id) {
    if (!wallCache[id]) wallCache[id] = (WALL_FINISH[id] || WALL_FINISH.white)();
    return wallCache[id];
  }
  function floorMat(id) {
    if (!floorCache[id]) floorCache[id] = (FLOOR_FINISH[id] || FLOOR_FINISH.white)();
    return floorCache[id];
  }
  function ceilMat(id) {
    if (!ceilCache[id]) ceilCache[id] = (CEIL_FINISH[id] || CEIL_FINISH.white)();
    return ceilCache[id];
  }
  function scaledFloor(floor, repeatX, repeatY) {
    const mat = floor.clone();
    const scaleMap = (src) => {
      if (!src) return src;
      const map = src.clone();
      map.repeat.set(repeatX, repeatY);
      map.needsUpdate = true;
      return map;
    };
    mat.map = scaleMap(floor.map);
    mat.normalMap = scaleMap(floor.normalMap);
    return mat;
  }
  function stepMat(id, floor, width, depth, height) {
    const key = `${id}:${width.toFixed(3)}:${depth.toFixed(3)}:${height.toFixed(3)}`;
    if (!stepCache[key]) {
      const roomW = WHITE_ROOM.halfX * 2;
      const roomD = WHITE_ROOM.halfZ * 2;
      const repeatX = floor.map ? floor.map.repeat.x : 1;
      const repeatY = floor.map ? floor.map.repeat.y : 1;
      const perX = repeatX / roomW;
      const perZ = repeatY / roomD;
      const perY = (perX + perZ) / 2;
      const top = scaledFloor(floor, perX * width, perZ * depth);
      const sideX = scaledFloor(floor, perZ * depth, perY * height);
      const sideZ = scaledFloor(floor, perX * width, perY * height);
      // BoxGeometry faces: +x, -x, +y, -y, +z, -z.
      stepCache[key] = [sideX, sideX, top, top, sideZ, sideZ];
    }
    return stepCache[key];
  }

  function apply(style) {
    const wall = wallMat(style.wall);
    const floor = floorMat(style.floor);
    const ceil = ceilMat(style.wall);
    parts.floor.material = floor;
    parts.ceiling.material = ceil;
    for (const wallMesh of parts.walls) wallMesh.material = wall;
    for (const trimMesh of parts.trim || []) trimMesh.material = wall;
    const mood = LIGHT_MOODS[style.light] || LIGHT_MOODS.day;
    for (const stepMesh of parts.steps || []) {
      const size = stepMesh.userData.tileSize;
      stepMesh.material = size ? stepMat(style.floor, floor, size.w, size.d, size.h || 0.2) : floor;
      const stepMats = Array.isArray(stepMesh.material) ? stepMesh.material : [stepMesh.material];
      for (const stepMatItem of stepMats) paintSurface(stepMatItem, mood, 'floor');
    }
    parts.lamp.material.color.setHex(mood.lamp);
    parts.panel.color.setHex(mood.panel);
    parts.panel.intensity = mood.panelI;
    parts.fill.color.setHex(mood.fill);
    parts.fill.intensity = mood.fillI;
    parts.door.color.setHex(mood.door);
    parts.door.intensity = mood.doorI;
    if (parts.bounce) {
      parts.bounce.color.setHex(mood.bounce);
      parts.bounce.intensity = mood.bounceI;
    }
    hearth.intensity = mood.hearth;
    hearth.visible = mood.hearth > 0;
    paintSurface(wall, mood, 'wall');
    paintSurface(floor, mood, 'floor');
    paintSurface(ceil, mood, 'ceiling');
    for (const trimMesh of parts.trim || []) paintSurface(trimMesh.material, mood, 'wall');
    currentMood = mood;

    const furnish = BUILDERS[style.furnish] ? style.furnish : 'bare';
    if (!sets[furnish]) {
      const group = new THREE.Group();
      group.name = `furnish-${furnish}`;
      (BUILDERS[furnish] || BUILDERS.bare)(group);
      furniture.add(group);
      sets[furnish] = group;
    }
    for (const [id, group] of Object.entries(sets)) group.visible = id === furnish;
    setActiveRoomColliders(collidersFor(furnish));
  }

  function syncIsleLight(useMood) {
    const light = useMood ? currentMood : LIGHT_MOODS.day;
    if (sceneLights?.sun) {
      sceneLights.sun.color.setHex(light.sun);
      sceneLights.sun.intensity = light.sunI;
    }
    if (sceneLights?.hemi) {
      sceneLights.hemi.color.setHex(light.hemi);
      sceneLights.hemi.groundColor.setHex(light.hemiGround);
      sceneLights.hemi.intensity = light.hemiI;
    }
    if (sceneLights?.rim) {
      sceneLights.rim.color.setHex(light.rim);
      sceneLights.rim.intensity = light.rimI;
    }
    if (scene) scene.environmentIntensity = light.envI;
  }

  return { apply, syncIsleLight, furniture, hearth };
}
