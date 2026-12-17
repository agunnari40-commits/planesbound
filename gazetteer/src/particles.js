import * as THREE from 'three';

function softTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 30);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.4, 'rgba(255,255,255,0.55)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createParticles(scene) {
  const max = 700;
  const positions = new Float32Array(max * 3);
  const colors = new Float32Array(max * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: 0.18,
    map: softTexture(),
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  const pool = Array.from({ length: max }, (_, index) => ({
    index,
    life: 0,
    max: 1,
    x: 0,
    y: -999,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    r: 1,
    g: 1,
    b: 1,
    gravity: 0,
  }));
  let cursor = 0;

  function spawn(x, y, z, vx, vy, vz, life, color, gravity = 0) {
    const particle = pool[cursor];
    cursor = (cursor + 1) % max;
    particle.life = life;
    particle.max = life;
    particle.x = x;
    particle.y = y;
    particle.z = z;
    particle.vx = vx;
    particle.vy = vy;
    particle.vz = vz;
    particle.r = color.r;
    particle.g = color.g;
    particle.b = color.b;
    particle.gravity = gravity;
  }

  function burst(x, y, z, color, count, speed, life) {
    for (let i = 0; i < count; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const up = 0.4 + Math.random() * speed;
      spawn(
        x,
        y,
        z,
        Math.cos(ang) * speed * Math.random(),
        up,
        Math.sin(ang) * speed * Math.random(),
        life * (0.6 + Math.random() * 0.6),
        color,
        1.4,
      );
    }
  }

  function update(dt) {
    for (const particle of pool) {
      const i3 = particle.index * 3;
      if (particle.life <= 0) {
        positions[i3 + 1] = -999;
        colors[i3] = 0;
        colors[i3 + 1] = 0;
        colors[i3 + 2] = 0;
        continue;
      }
      particle.life -= dt;
      particle.vy -= particle.gravity * dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.z += particle.vz * dt;
      const fade = Math.max(0, particle.life / particle.max);
      positions[i3] = particle.x;
      positions[i3 + 1] = particle.y;
      positions[i3 + 2] = particle.z;
      colors[i3] = particle.r * fade;
      colors[i3 + 1] = particle.g * fade;
      colors[i3 + 2] = particle.b * fade;
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
  }

  return { spawn, burst, update };
}
