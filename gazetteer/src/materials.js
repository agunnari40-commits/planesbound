import * as THREE from 'three';

let gradient = null;

export function toonGradient() {
  if (gradient) return gradient;
  const canvas = document.createElement('canvas');
  canvas.width = 5;
  canvas.height = 1;
  const context = canvas.getContext('2d');
  const stops = ['#2c2824', '#5a534a', '#8c8374', '#c9bba6', '#f3ecdf'];
  for (let i = 0; i < stops.length; i += 1) {
    context.fillStyle = stops[i];
    context.fillRect(i, 0, 1, 1);
  }
  gradient = new THREE.CanvasTexture(canvas);
  gradient.magFilter = THREE.NearestFilter;
  gradient.minFilter = THREE.NearestFilter;
  gradient.colorSpace = THREE.SRGBColorSpace;
  return gradient;
}

export function toon(color) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: toonGradient(),
  });
}

export function clay(color) {
  return new THREE.MeshLambertMaterial({ color });
}
