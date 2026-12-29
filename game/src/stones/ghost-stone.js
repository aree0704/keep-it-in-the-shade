// The stone that never was: a pale see-through stone that stands where the shot would have stopped without the brushes.
import * as THREE from 'three';
import { graniteStone } from './granite-stone.js';

const looks = new Map();

export function ghostStone(side) {
  const ghost = graniteStone(side);
  ghost.traverse((o) => {
    if (!o.isMesh) return;
    o.material = breathOf(o.material);
    o.castShadow = false;
    o.receiveShadow = false;
    o.renderOrder = 5;
  });
  ghost.userData.notMirrored = true;
  return ghost;
}

function breathOf(material) {
  if (!looks.has(material)) {
    const paint = material.type === 'MeshPhysicalMaterial';
    looks.set(material, new THREE.MeshLambertMaterial({
      color: paint ? material.color.clone().lerp(new THREE.Color('#ffffff'), 0.25) : '#f4fbff',
      emissive: paint ? material.color : '#9fc4e0', emissiveIntensity: paint ? 0.25 : 0.35, transparent: true, opacity: paint ? 0.62 : 0.55,
    }));
  }
  return looks.get(material);
}
