// Signs beside the sheet: where the sun will lie at the next end, in words, and small numbered plates for the ends after it.
import * as THREE from 'three';
import { shadeAtEnd, shadedStretches } from '../rules/where-the-shade-will-be-next-end.js';
import { litByTheSameSun } from '../sun-and-shade/shade-in-the-shaders.js';
import { roundedBlock } from '../people/brush-in-the-hands.js';

export function shadePostsOnTheBank(day) {
  const group = new THREE.Group();
  const sunny = Math.sign(day.loch.casters.reduce((sum, c) => sum + c.x, 0)) || 1;
  const x = -sunny * 3.0;
  const wood = litByTheSameSun(new THREE.MeshStandardMaterial({ color: '#8a5a32', roughness: 0.85 }));
  const placed = [];
  for (let end = 2; end <= day.ends; end++) {
    const y = whereTheSunBegins(shadeAtEnd(day, end), -sunny * 2.45);
    if (y === null) continue;
    let at = y;
    while (placed.some((p) => Math.abs(p - at) < 0.42)) at += 0.42;
    placed.push(at);
    const sign = post(wood, [1.12, 0.56], inWords(end));
    const plate = post(wood, [0.42, 0.36], inShort(end));
    const both = new THREE.Group();
    both.add(sign, plate);
    both.position.set(x, 0, -at);
    both.rotation.y = Math.PI;
    // Seen from the house the sign must not hang over the ice: it stands a little farther out than the plates.
    sign.position.x = -Math.sign(x) * 0.42;
    both.userData = { end, y, sign, plate };
    group.add(both);
  }
  return group;
}

// The posts of the ends that are over have been pulled out; the next end is said in words.
export function showThePosts(posts, end, onlyNext = false) {
  for (const post of posts.children) {
    const isNext = post.userData.end === end + 1;
    post.visible = isNext || (!onlyNext && post.userData.end > end);
    post.userData.sign.visible = isNext;
    post.userData.plate.visible = !isNext;
  }
}

// The edge of the shade that lies nearest to the house, and a step from it into the sun.
export function whereTheSunBegins(shade, x) {
  const edges = shadedStretches(shade, x).flat().filter((y) => y > -29.5 && y < 1.9);
  if (!edges.length) return null;
  const edge = edges.reduce((a, b) => (Math.abs(b + 4) < Math.abs(a + 4) ? b : a));
  return edge + (shade.sunAt(x, edge + 0.6) > 0.5 ? 0.4 : -0.4);
}

function post(wood, [wide, high], face) {
  const one = new THREE.Group();
  const tall = 0.42 + high * 0.4;
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, tall, 10).translate(0, tall / 2, 0), wood);
  const plate = new THREE.Mesh(roundedBlock(wide, 0.05, high, 0.06), [painted(face, wide, high), wood]);
  plate.rotation.x = 0.95;
  plate.position.y = tall;
  one.add(stick, plate);
  one.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return one;
}

const inWords = (end) => (pen, wide, high) => {
  smallSun(pen, 62, 66, 25);
  pen.font = '400 66px Slab';
  pen.fillText('SUN HERE', wide / 2 + 48, 70, wide - 130);
  pen.fillStyle = '#c8461b';
  pen.fillText(`AT END ${end}`, wide / 2, high - 60, wide - 40);
};

const inShort = (end) => (pen, wide, high) => {
  smallSun(pen, 44, high / 2, 18);
  pen.font = '400 88px Slab';
  pen.fillText(String(end), wide / 2 + 32, high / 2 + 5);
};

function smallSun(pen, x, y, r) {
  pen.save();
  pen.fillStyle = pen.strokeStyle = '#f08a00';
  pen.lineWidth = r * 0.34;
  pen.beginPath();
  pen.arc(x, y, r * 0.72, 0, 7);
  pen.fill();
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    pen.beginPath();
    pen.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    pen.lineTo(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.5);
    pen.stroke();
  }
  pen.restore();
}

function painted(face, wide, high) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(wide * 400);
  canvas.height = Math.round(high * 400);
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#fbf5e6';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = '#16323b';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  face(pen, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.repeat.set(1 / wide, 1 / high);
  texture.offset.set(0.5, 0.5);
  texture.anisotropy = 8;
  return litByTheSameSun(new THREE.MeshStandardMaterial({ map: texture, roughness: 0.7 }), undefined, 0.7);
}
