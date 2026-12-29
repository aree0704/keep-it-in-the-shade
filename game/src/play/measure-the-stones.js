// Lays the measuring stick from the tee over the two closest stones, and a bright ring around every stone that counts.
import * as THREE from 'three';
import { closestCall } from '../rules/score-the-end-nearest-stones-count.js';
import { plain } from '../people/faces-that-shout.js';

export function measureOverTheStones(scene, count, inWords = true) {
  const group = new THREE.Group();
  count.counting.forEach((s, i) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.19, 0.235, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    ring.position.set(s.x, 0.008, -s.y);
    group.add(ring, numberOver(i + 1, s));
  });
  const close = closestCall(count);
  if (close) for (const { stone, distance } of [close.near, close.far]) {
    const stick = new THREE.Mesh(new THREE.BoxGeometry(distance, 0.012, 0.035), plain('#b9793f', 0.6));
    stick.position.set(stone.x / 2, 0.215, -stone.y / 2);
    stick.rotation.y = Math.atan2(stone.y, stone.x);
    stick.castShadow = true;
    group.add(stick);
  }
  // What the stick found stands beside the farther of the two stones: so much is it from beating the other.
  if (inWords && close && close.by < 0.3) group.add(foundBeside(close.far.stone, `${Math.max(1, Math.round(close.by * 100))}\u00a0cm TOO FAR`));
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 12), plain('#d9a441', 0.3));
  pin.position.y = 0.12;
  group.add(pin);
  scene.add(group);
  return () => scene.remove(group);
}

function foundBeside(stone, words) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [640, 128];
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#ffffff'; pen.strokeStyle = '#16323b'; pen.lineWidth = 9;
  pen.beginPath(); pen.roundRect(6, 6, 628, 116, 26); pen.fill(); pen.stroke();
  pen.fillStyle = '#16323b'; pen.font = '400 74px Slab'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillText(words, 320, 69, 600);
  // It hangs outside the stone, seen from the tee, so that the counting stones and the stick stay free.
  const out = 1 + 0.42 / (Math.hypot(stone.x, stone.y) || 1);
  return signOver(canvas, stone.x * out, stone.y * out, 1.5, 0.3);
}

function numberOver(number, stone) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d');
  pen.beginPath(); pen.arc(64, 64, 58, 0, 7); pen.fillStyle = '#ffffff'; pen.fill();
  pen.lineWidth = 9; pen.strokeStyle = stone.side === 'red' ? '#c9141f' : '#d9a400'; pen.stroke();
  pen.fillStyle = '#16323b'; pen.font = '400 78px Slab'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillText(`${number}`, 64, 69);
  return signOver(canvas, stone.x, stone.y, 0.24, 0.24);
}

function signOver(canvas, x, y, wide, high) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, toneMapped: false }));
  sign.position.set(x, 0.42, -y);
  sign.scale.set(wide, high, 1);
  sign.renderOrder = 6;
  sign.userData.notMirrored = true;
  return sign;
}
