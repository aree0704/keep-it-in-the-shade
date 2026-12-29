// Little numbered posts beside the sheet: post 5 stands where the edge of the shade will lie at end 5.
import * as THREE from 'three';
import { shadeAtEnd, shadedStretches } from '../rules/where-the-shade-will-be-next-end.js';
import { litByTheSameSun } from '../sun-and-shade/shade-in-the-shaders.js';
import { roundedBlock } from '../people/brush-in-the-hands.js';

export function shadePostsOnTheBank(day) {
  const group = new THREE.Group();
  const sunny = Math.sign(day.loch.casters.reduce((sum, c) => sum + c.x, 0)) || 1;
  const x = -sunny * 2.95;
  const wood = litByTheSameSun(new THREE.MeshStandardMaterial({ color: '#8a5a32', roughness: 0.85 }));
  const placed = [];
  for (let end = 1; end <= day.ends; end++) {
    const edges = shadedStretches(shadeAtEnd(day, end), -sunny * 2.45).flat().filter((y) => y > -29.5 && y < 1.9);
    if (!edges.length) continue;
    let y = edges.reduce((a, b) => (Math.abs(b + 4) < Math.abs(a + 4) ? b : a));
    while (placed.some((p) => Math.abs(p - y) < 0.42)) y += 0.42;
    placed.push(y);
    const post = new THREE.Group();
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.62, 10).translate(0, 0.31, 0), wood);
    const plate = new THREE.Mesh(roundedBlock(0.36, 0.05, 0.36, 0.06), [painted(end, day.ends), wood]);
    plate.rotation.x = 0.95;
    plate.position.y = 0.62;
    post.add(stick, plate);
    post.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    post.position.set(x, 0, -y);
    post.rotation.y = Math.PI;
    post.userData = { end, y };
    group.add(post);
  }
  return group;
}

function painted(number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#fbf5e6';
  pen.fillRect(0, 0, 128, 128);
  pen.fillStyle = '#16323b';
  pen.font = '400 96px Slab';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(String(number), 64, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.repeat.set(1 / 0.36, 1 / 0.36);
  texture.offset.set(0.5, 0.5);
  texture.anisotropy = 8;
  return litByTheSameSun(new THREE.MeshStandardMaterial({ map: texture, roughness: 0.7 }), undefined, 0.7);
}
