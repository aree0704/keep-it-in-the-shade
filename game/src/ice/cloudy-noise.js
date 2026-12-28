// One small tiling noise picture, four different clouds in its four channels, made once and shared by ice, snow and stone.
import * as THREE from 'three';

let shared = null;

export function cloudyNoise(size = 256) {
  if (shared) return shared;
  const data = new Uint8Array(size * size * 4);
  for (let channel = 0; channel < 4; channel++) {
    const field = new Float32Array(size * size);
    let low = Infinity;
    let high = -Infinity;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let sum = 0;
        let weight = 0.5;
        for (let cells = 8; cells <= 128; cells *= 2) {
          sum += weight * tilingValue(x / size * cells, y / size * cells, cells, channel * 57 + cells);
          weight *= 0.55;
        }
        field[y * size + x] = sum;
        low = Math.min(low, sum);
        high = Math.max(high, sum);
      }
    }
    for (let i = 0; i < field.length; i++) data[i * 4 + channel] = (field[i] - low) / (high - low) * 255;
  }
  shared = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  shared.wrapS = shared.wrapT = THREE.RepeatWrapping;
  shared.magFilter = THREE.LinearFilter;
  shared.minFilter = THREE.LinearMipmapLinearFilter;
  shared.generateMipmaps = true;
  shared.anisotropy = 8;
  shared.needsUpdate = true;
  return shared;
}

function tilingValue(x, y, cells, salt) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smooth(x - x0);
  const fy = smooth(y - y0);
  const a = speck(x0 % cells, y0 % cells, salt);
  const b = speck((x0 + 1) % cells, y0 % cells, salt);
  const c = speck(x0 % cells, (y0 + 1) % cells, salt);
  const d = speck((x0 + 1) % cells, (y0 + 1) % cells, salt);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

function smooth(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function speck(x, y, salt) {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(salt + 1, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
