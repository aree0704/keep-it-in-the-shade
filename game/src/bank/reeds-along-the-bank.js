// Straw-coloured reeds where the ice meets the snow, in loose clumps along both banks.
import * as THREE from 'three';
import { litByTheSameSun } from '../sun-and-shade/shade-in-the-shaders.js';
import { groundHeight } from './lie-of-the-land.js';

export function reedsAlongTheBank() {
  const blade = new THREE.CylinderGeometry(0.004, 0.011, 1, 5).translate(0, 0.5, 0);
  const head = new THREE.CapsuleGeometry(0.02, 0.09, 4, 8).translate(0, 1.0, 0);
  const places = [];
  const chance = (n) => { const v = Math.sin(n * 91.345 + 7.1) * 47453.5453; return v - Math.floor(v); };
  for (let clump = 0; clump < 46; clump++) {
    const side = clump % 2 ? 1 : -1;
    const y = -34 + chance(clump) * 40;
    let x = 3.3;
    while (x < 6 && groundHeight(side * x, y) < -0.02) x += 0.12;
    if (Math.abs(y + 1.2) < 3.2 && chance(clump + 40) < 0.55) continue;
    for (let i = 0; i < 13; i++) {
      places.push({ x: side * (x + 0.1 + (chance(clump * 31 + i) - 0.4) * 0.7), y: y + (chance(clump * 17 + i * 3) - 0.5) * 0.9, tall: 0.45 + chance(i * 7 + clump) * 0.6, lean: (chance(i + clump * 5) - 0.5) * 0.5, turn: chance(i * 11 + clump) * 6.3 });
    }
  }
  const straw = litByTheSameSun(new THREE.MeshStandardMaterial({ color: '#cda55c', roughness: 0.8 }));
  const brown = litByTheSameSun(new THREE.MeshStandardMaterial({ color: '#7a4c28', roughness: 0.9 }));
  const blades = new THREE.InstancedMesh(blade, straw, places.length);
  const heads = new THREE.InstancedMesh(head, brown, places.length);
  const spot = new THREE.Object3D();
  places.forEach((p, i) => {
    spot.position.set(p.x, Math.max(-0.02, groundHeight(p.x, p.y) - 0.03), -p.y);
    spot.rotation.set(p.lean, p.turn, p.lean * 0.5);
    spot.scale.set(1, p.tall, 1);
    spot.updateMatrix();
    blades.setMatrixAt(i, spot.matrix);
    if (i % 3) spot.scale.setScalar(0.0001);
    spot.updateMatrix();
    heads.setMatrixAt(i, spot.matrix);
  });
  blades.castShadow = heads.castShadow = true;
  const group = new THREE.Group();
  group.add(blades, heads);
  return group;
}
