/** TSL materials for the Isle of Vellum. These replace the old GLSL shaders. */

import * as THREE from 'three';
import {
  Fn,
  abs,
  cameraPosition,
  clamp,
  color,
  cos,
  dot,
  float,
  floor,
  fract,
  length,
  materialColor,
  max,
  mix,
  mrt,
  normalLocal,
  normalWorld,
  normalize,
  positionGeometry,
  positionLocal,
  positionWorld,
  referenceAttribute,
  pow,
  sin,
  smoothstep,
  step,
  texture,
  time,
  uv,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';

const SUN = new THREE.Vector3(-38, 30, 16).normalize();

export function markBloom(material, intensity = 1) {
  material.mrtNode = mrt({ bloomIntensity: float(intensity) });
  return material;
}

export function skyMaterial(palette) {
  const material = new THREE.MeshBasicNodeMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const sun = vec3(SUN.x, SUN.y, SUN.z);
  material.colorNode = Fn(() => {
    const dir = normalize(positionWorld);
    const h = dir.y;
    const col = mix(color(palette.horizon), color(palette.midSky), smoothstep(-0.02, 0.22, h)).toVar();
    col.assign(mix(col, color(palette.zenith), smoothstep(0.05, 0.78, h)));
    col.assign(mix(color(palette.below), col, smoothstep(-0.22, 0.03, h)));
    const sunDot = max(dot(dir, sun), 0);
    col.addAssign(vec3(1, 0.9, 0.7).mul(pow(sunDot, 420)).mul(1.7));
    col.addAssign(vec3(1, 0.72, 0.42).mul(pow(sunDot, 36)).mul(0.5));
    col.addAssign(vec3(0.86, 0.4, 0.26).mul(pow(sunDot, 5)).mul(0.4));
    const moonDir = normalize(vec3(0.42, 0.36, -0.58));
    const moonDot = max(dot(dir, moonDir), 0);
    col.addAssign(vec3(0.86, 0.9, 1).mul(pow(moonDot, 480)).mul(1.15));
    col.addAssign(vec3(0.55, 0.62, 0.78).mul(pow(moonDot, 10)).mul(0.1));
    const cell = floor(dir.mul(210));
    const n = fract(sin(dot(cell, vec3(127.1, 311.7, 74.7))).mul(43758.5453));
    const star = step(0.993, n).mul(smoothstep(0.16, 0.5, h)).mul(smoothstep(0.15, 0.8, sunDot).oneMinus());
    col.addAssign(vec3(0.9, 0.93, 1).mul(star).mul(fract(n.mul(19)).mul(0.6).add(0.4)));
    const cuv = dir.xz.div(max(dir.y, 0.08));
    const c1 = sin(cuv.x.mul(1.6).add(time.mul(0.018))).mul(sin(cuv.y.mul(1.25).sub(time.mul(0.012))));
    const c2 = sin(cuv.x.add(cuv.y).mul(3.1).add(time.mul(0.02)));
    const bands = c1.mul(0.55).add(c2.mul(0.35)).add(sin(cuv.x.mul(0.4).sub(cuv.y.mul(0.55))).mul(0.3));
    const cloud = smoothstep(0.22, 0.82, bands)
      .mul(smoothstep(0.01, 0.12, h))
      .mul(smoothstep(0.2, 0.58, h).oneMinus());
    const cloudCol = mix(vec3(0.98, 0.8, 0.68), vec3(0.62, 0.56, 0.66), smoothstep(0.12, 0.45, h));
    col.assign(mix(col, cloudCol, cloud.mul(0.4)));
    const haze = pow(clamp(abs(h), 0, 1).oneMinus(), 7);
    col.assign(mix(col, color(palette.horizon), haze.mul(0.28)));
    return col;
  })();
  return material;
}

export function seaMaterial() {
  const material = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const waveAt = Fn(([p]) => {
    const w = sin(p.x.mul(0.16).add(time.mul(0.72))).mul(0.12).toVar();
    w.addAssign(cos(p.z.mul(0.13).sub(time.mul(0.52))).mul(0.09));
    w.addAssign(sin(p.x.add(p.z).mul(0.31).add(time.mul(1.15))).mul(0.04));
    w.addAssign(sin(p.x.mul(0.045).add(p.z.mul(0.04)).sub(time.mul(0.22))).mul(0.16));
    return w;
  });
  material.positionNode = Fn(() => {
    const p = positionLocal.toVar();
    p.y.addAssign(waveAt(p));
    return p;
  })();
  const sun = vec3(SUN.x, SUN.y, SUN.z);
  material.colorNode = Fn(() => {
    const p = positionLocal;
    const w = waveAt(p).toVar();
    const dx = cos(p.x.mul(0.16).add(time.mul(0.72))).mul(0.16).mul(0.12)
      .add(cos(p.x.add(p.z).mul(0.31).add(time.mul(1.15))).mul(0.31).mul(0.04));
    const dz = sin(p.z.mul(0.13).sub(time.mul(0.52))).mul(-0.13).mul(0.09)
      .add(cos(p.x.add(p.z).mul(0.31).add(time.mul(1.15))).mul(0.31).mul(0.04));
    const n = normalize(vec3(dx.negate(), 1, dz.negate()));
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const fres = pow(max(dot(n, viewDir), 0).oneMinus(), 2.6);
    const isle = length(positionWorld.xz);
    const deepK = smoothstep(22, 88, isle);
    const col = mix(color(0x527f7f), color(0x0d2630), deepK).toVar();
    const shore = smoothstep(64, 82, isle).oneMinus().mul(smoothstep(46, 60, isle));
    const foam = shore.mul(smoothstep(0, 0.14, w.add(0.06)));
    col.assign(mix(col, color(0xf0e3cc), foam.mul(0.8)));
    col.assign(mix(col, color(0xebdcc2), smoothstep(0.1, 0.2, w).mul(0.45)));
    const halfV = normalize(sun.add(viewDir));
    const spec = pow(max(dot(n, halfV), 0), 160);
    col.addAssign(vec3(1, 0.86, 0.68).mul(spec).mul(0.55));
    col.assign(mix(col, color(0xe6bda3), fres.mul(0.32)));
    return col;
  })();
  material.opacityNode = Fn(() => {
    const isle = length(positionWorld.xz);
    return mix(0.72, 0.92, smoothstep(22, 88, isle));
  })();
  return material;
}

export function glassMaterial() {
  const material = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const sun = vec3(SUN.x, SUN.y, SUN.z);
  const glow = color(0x1c6d78);
  const tint = color(0xd8f6fb);
  material.colorNode = Fn(() => {
    const n = normalize(normalWorld);
    const view = normalize(cameraPosition.sub(positionWorld));
    const fres = pow(max(dot(n, view), 0).oneMinus(), 2.15);
    const film = sin(dot(n, vec3(0.4, 1, 0.2)).mul(14).add(positionWorld.y.mul(2.4)).add(time.mul(0.55)));
    const irid = mix(vec3(0.55, 0.9, 0.95), vec3(0.95, 0.75, 0.9), film.mul(0.5).add(0.5));
    const ndl = max(dot(n, sun), 0);
    const vein = smoothstep(0.72, 0.98, sin(positionWorld.y.mul(7).add(n.x.mul(10)).add(time.mul(0.35))));
    const col = mix(glow, tint, fres.mul(0.65).add(0.35)).toVar();
    col.assign(mix(col, irid, fres.mul(0.55)));
    col.addAssign(tint.mul(ndl).mul(0.28));
    col.addAssign(vec3(0.85, 0.97, 1).mul(vein).mul(0.22));
    col.addAssign(vec3(1, 0.98, 0.94).mul(pow(fres, 5)).mul(0.45));
    return col;
  })();
  material.opacityNode = Fn(() => {
    const n = normalize(normalWorld);
    const view = normalize(cameraPosition.sub(positionWorld));
    const fres = pow(max(dot(n, view), 0).oneMinus(), 2.15);
    return fres.mul(0.62).add(0.22);
  })();
  return markBloom(material);
}

export function flameMaterial() {
  const material = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  material.colorNode = Fn(() => {
    const vUv = uv();
    const hot = mix(vec3(0.85, 0.22, 0.05), vec3(1, 0.78, 0.35), smoothstep(0.15, 0.85, vUv.y)).toVar();
    hot.assign(mix(hot, vec3(1, 0.95, 0.8), smoothstep(0.45, 0.9, vUv.y).mul(0.7)));
    return hot;
  })();
  material.opacityNode = Fn(() => {
    const vUv = uv();
    const n = sin(vUv.x.mul(18).add(time.mul(7))).mul(sin(vUv.y.mul(10).sub(time.mul(9))));
    const tongue = smoothstep(0.12, 0.52, abs(vUv.x.sub(0.5)).add(n.mul(0.07).mul(vUv.y))).oneMinus();
    const body = smoothstep(0.02, 0.18, vUv.y).mul(smoothstep(0.55, 1, vUv.y).oneMinus());
    return tongue.mul(body);
  })();
  return markBloom(material);
}

export function causticMaterial() {
  const material = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  material.colorNode = Fn(() => {
    const p = uv().mul(2).sub(1);
    const r = length(p);
    const rip = sin(r.mul(28).sub(time.mul(2.4))).mul(sin(p.x.mul(16).add(time))).mul(sin(p.y.mul(14).sub(time.mul(0.8))));
    const mask = smoothstep(0.2, 1, r).oneMinus().mul(smoothstep(0.35, 0.7, rip.mul(0.5).add(0.5)));
    return vec3(0.65, 0.85, 0.8).mul(mask);
  })();
  material.opacityNode = Fn(() => {
    const p = uv().mul(2).sub(1);
    const r = length(p);
    const rip = sin(r.mul(28).sub(time.mul(2.4))).mul(sin(p.x.mul(16).add(time))).mul(sin(p.y.mul(14).sub(time.mul(0.8))));
    const mask = smoothstep(0.2, 1, r).oneMinus().mul(smoothstep(0.35, 0.7, rip.mul(0.5).add(0.5)));
    return mask.mul(0.55);
  })();
  return material;
}

export function applyGroundWetness(material) {
  material.roughnessNode = Fn(() => {
    const wet = smoothstep(-0.05, 0.85, positionWorld.y).oneMinus();
    return mix(material.roughness, 0.2, wet);
  })();
  return material;
}

export function applyFoliageWind(material) {
  material.positionNode = Fn(() => {
    const tip = clamp(positionGeometry.y, 0, 1);
    const instance = referenceAttribute('instanceMatrix', 'mat4');
    const origin = instance.mul(vec4(0, 0, 0, 1));
    const gust = sin(time.mul(1.55).add(origin.x.mul(0.57)).add(origin.z.mul(0.41)));
    const sway = cos(time.mul(1.15).add(origin.z.mul(0.33)));
    const bent = positionGeometry.add(vec3(gust.mul(tip).mul(tip).mul(0.2), 0, sway.mul(tip).mul(tip).mul(0.1)));
    return instance.mul(vec4(bent, 1)).xyz;
  })();
  return material;
}

export function applyShaleWeather(material, shaleMap, strataScale) {
  const scale = float(strataScale);
  material.colorNode = Fn(() => {
    const n = normalize(normalWorld);
    const p = positionWorld;
    const wt = n.mul(n).toVar();
    wt.mulAssign(wt);
    wt.divAssign(dot(wt, vec3(1)));
    const q = p.add(vec3(p.z.mul(0.11), p.x.mul(0.14).sub(p.z.mul(0.21)), p.x.mul(-0.29))).toVar();
    const lift = texture(shaleMap, vec2(q.x.mul(0.73).sub(q.z.mul(0.54)), q.y).mul(0.00186).mul(scale)).a;
    const fault = texture(shaleMap, vec2(q.x.mul(0.38).add(q.z.mul(0.65)), q.y.sub(q.x.mul(0.48))).mul(0.00314).mul(scale)).a;
    q.addAssign(vec3(lift.mul(0.77).add(fault), lift.mul(0.48).add(fault.mul(0.25)), fault.sub(lift.mul(0.4))).mul(9));
    const uvw = q.mul(vec3(0.0104, 0.0128, 0.0095)).mul(scale);
    const a = texture(shaleMap, uvw.zy);
    const b = texture(shaleMap, uvw.xz);
    const c = texture(shaleMap, uvw.xy);
    const block = a.mul(wt.x).add(b.mul(wt.y)).add(c.mul(wt.z));
    const g = wt.x.mul(vec3(0, a.g.sub(0.5), a.r.sub(0.5)))
      .add(wt.y.mul(vec3(b.r.sub(0.5), 0, b.g.sub(0.5))))
      .add(wt.z.mul(vec3(c.r.sub(0.5), c.g.sub(0.5), 0)))
      .toVar();
    const detail = smoothstep(70, 555, length(cameraPosition.sub(p))).oneMinus();
    const uv2 = vec3(
      q.x.sub(q.y.mul(0.17)),
      q.y.sub(q.x.mul(0.15)).add(q.z.mul(0.46)),
      q.z.add(q.y.mul(0.19)),
    ).mul(0.067).mul(scale);
    const a2 = texture(shaleMap, uv2.zy);
    const b2 = texture(shaleMap, uv2.xz);
    const c2 = texture(shaleMap, uv2.xy);
    const chips = a2.mul(wt.x).add(b2.mul(wt.y)).add(c2.mul(wt.z));
    g.addAssign(detail.mul(0.76).mul(
      wt.x.mul(vec3(0, a2.g.sub(0.5), a2.r.sub(0.5)))
        .add(wt.y.mul(vec3(b2.r.sub(0.5), 0, b2.g.sub(0.5))))
        .add(wt.z.mul(vec3(c2.r.sub(0.5), c2.g.sub(0.5), 0))),
    ));
    const strataPerturb = g.sub(n.mul(dot(n, g))).mul(1.56);
    const recess = block.b.mul(chips.b.mul(0.54).add(0.65));
    const strata = block.a.mul(1.12).add(0.35).mul(chips.a.mul(0.84).add(0.56));
    const rockAo = clamp(strata.mul(recess.add(0.26)).mul(lift.mul(0.7).add(0.68)).add(0.05), 0.14, 1.48);
    const rockY = block.a.mul(0.66).add(chips.a.mul(0.34));
    const bone = vec3(0.93, 0.88, 0.78);
    const shale = vec3(0.4, 0.44, 0.48);
    const dusk = vec3(0.62, 0.42, 0.34);
    const sage = vec3(0.5, 0.52, 0.4);
    const worn = mix(shale, bone, clamp(rockY, 0, 1)).toVar();
    worn.assign(mix(worn, dusk, smoothstep(0.42, 0.8, fault).mul(0.62)));
    worn.assign(mix(worn, sage, smoothstep(0.58, 0.9, rockY).mul(0.22)));
    worn.mulAssign(clamp(rockAo, 0.42, 1.3));
    worn.assign(mix(worn, dusk.mul(0.72), clamp(length(strataPerturb).mul(0.35), 0, 0.45)));
    return materialColor.mul(worn);
  })();
  return material;
}

export function applyCoastBedding(material, grainMap) {
  material.colorNode = Fn(() => {
    const n0 = normalize(normalWorld);
    const w = pow(abs(n0), vec3(4)).toVar();
    w.divAssign(w.x.add(w.y).add(w.z));
    const p = positionWorld;
    const tx = texture(grainMap, p.zy.mul(0.22));
    const ty = texture(grainMap, p.xz.mul(0.22));
    const tz = texture(grainMap, p.xy.mul(0.22));
    const big = tx.mul(w.x).add(ty.mul(w.y)).add(tz.mul(w.z));
    const fx = texture(grainMap, p.zy.mul(vec2(0.9, 1.15)));
    const fy = texture(grainMap, p.xz);
    const fz = texture(grainMap, p.xy.mul(vec2(0.9, 1.15)));
    const fine = fx.mul(w.x).add(fy.mul(w.y)).add(fz.mul(w.z));
    const side = w.x.div(w.x.add(w.z).add(0.0001));
    const streak = mix(
      texture(grainMap, vec2(p.x.mul(0.31), p.y.mul(0.05))),
      texture(grainMap, vec2(p.z.mul(0.31), p.y.mul(0.05))),
      side,
    );
    const ys = p.y.add(big.r.sub(0.5).mul(1.4)).add(p.x.add(p.z).mul(0.02));
    const bedA = texture(grainMap, vec2(0.31, ys.mul(0.11))).r;
    const bedB = texture(grainMap, vec2(0.67, ys.mul(0.24))).r;
    const bone = vec3(0.93, 0.88, 0.78);
    const shale = vec3(0.4, 0.44, 0.49);
    const dusk = vec3(0.62, 0.4, 0.32);
    const sage = vec3(0.46, 0.5, 0.36);
    const col = mix(shale, bone, smoothstep(0.52, 0.66, bedB)).toVar();
    col.assign(mix(col, dusk, smoothstep(0.44, 0.6, bedA).mul(0.55)));
    col.assign(mix(col, shale.mul(0.72), smoothstep(0.62, 0.78, big.r).mul(0.45)));
    col.assign(mix(col, dusk, smoothstep(0.55, 0.8, streak.r).mul(0.5)));
    col.mulAssign(smoothstep(0.52, 0.74, streak.g).mul(0.28).oneMinus());
    const seam = abs(fract(ys.div(0.55).add(fine.r.mul(0.35))).sub(0.5));
    col.mulAssign(smoothstep(0.02, 0.09, seam).oneMinus().mul(0.38).mul(w.y.oneMinus()).oneMinus());
    col.mulAssign(fine.r.mul(0.4).add(0.78));
    const ledge = smoothstep(0.62, 0.9, n0.y);
    col.assign(mix(col, sage, ledge.mul(0.42).mul(fine.a)));
    return materialColor.mul(col);
  })();
  return material;
}

export function archShaftMaterial(map) {
  const material = new THREE.MeshBasicNodeMaterial({
    color: 0xffc48a,
    map,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  material.colorNode = Fn(() => {
    const streak = sin(uv().y.mul(36).sub(time.mul(2.2))).mul(0.18).add(0.82);
    return materialColor.mul(streak);
  })();
  return markBloom(material);
}

export function wispShellMaterial(phase) {
  const material = new THREE.MeshBasicNodeMaterial({
    color: 0xd9fff0,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const phaseNode = float(phase);
  material.positionNode = Fn(() => {
    const wobble = sin(time.mul(2.4).add(positionLocal.y.mul(7)).add(phaseNode)).mul(0.07)
      .add(sin(time.mul(3.1).add(positionLocal.x.mul(8))).mul(0.035));
    return positionLocal.add(normalLocal.mul(wobble));
  })();
  return material;
}

export function ventColumnMaterial(map) {
  const material = new THREE.MeshBasicNodeMaterial({
    color: 0xffb27a,
    map,
    transparent: true,
    opacity: 0.05,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  material.colorNode = Fn(() => {
    const heat = sin(uv().y.mul(22).sub(time.mul(5))).mul(sin(uv().x.mul(18).add(time.mul(2)))).mul(0.25).add(0.75);
    return materialColor.mul(heat);
  })();
  return material;
}
