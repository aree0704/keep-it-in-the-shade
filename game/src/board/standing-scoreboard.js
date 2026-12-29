// The painted scoreboard that stands on the bank: the same cards as on the screen, hung on real wood.
import * as THREE from 'three';
import { hangTheCards, pointsAlongTheMiddle } from '../rules/club-scoreboard-hangs-the-end-number.js';
import { litByTheSameSun } from '../sun-and-shade/shade-in-the-shaders.js';
import { plain } from '../people/faces-that-shout.js';
import { roundedBlock } from '../people/brush-in-the-hands.js';

export function standingScoreboard() {
  const group = new THREE.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 440;
  const pen = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.12), litByTheSameSun(new THREE.MeshStandardMaterial({ map: texture, roughness: 0.75 }), undefined, 0.6));
  face.position.set(0, 1.35, 0.11);
  const back = new THREE.Mesh(roundedBlock(2.8, 1.32, 0.09, 0.03), plain('#7c4a25', 0.8));
  back.position.set(0, 1.35, 0);
  const roof = new THREE.Mesh(roundedBlock(3.05, 0.1, 0.42, 0.04), plain('#f3f6f8', 0.95));
  roof.position.set(0, 2.08, 0.04);
  group.add(face, back, roof);
  for (const s of [1, -1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.12), plain('#6b3f1f', 0.85));
    post.position.set(s * 1.28, 1.0, -0.08);
    group.add(post);
  }
  group.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  let shown = '';
  return {
    group,
    show(match, newest = 0) {
      const now = `${match.card.length}/${match.hammer}/${newest}/${match.score.red}/${match.score.gold}/${match.end}`;
      if (now === shown) return;
      shown = now;
      paint(pen, match, newest);
      texture.needsUpdate = true;
    },
  };
}

function paint(pen, match) {
  const board = hangTheCards(match.card);
  const points = pointsAlongTheMiddle(board, 9);
  pen.fillStyle = '#fbf5e6';
  pen.fillRect(0, 0, 1024, 440);
  const left = 215;
  const wide = (1024 - left - 14) / points.length;
  pen.fillStyle = '#16323b';
  pen.fillRect(0, 176, 1024, 88);
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.font = '400 58px Slab';
  pen.fillStyle = '#fbf5e6';
  points.forEach((p, i) => pen.fillText(String(p), left + wide * (i + 0.5), 224));
  pen.font = '400 40px Slab';
  pen.fillText(`END ${match.end}`, left / 2, 224);
  for (const [side, y] of [['red', 88], ['gold', 352]]) {
    pen.fillStyle = side === 'red' ? '#c9141f' : '#ffcc00';
    pen.fillRect(12, y - 74, left - 24, 148);
    pen.fillStyle = side === 'red' ? '#ffffff' : '#2a2100';
    pen.font = '400 88px Slab';
    pen.fillText(String(match.score[side]), left / 2, y + 6);
    points.forEach((p, i) => {
      const x = left + wide * (i + 0.5);
      pen.strokeStyle = '#c4a878';
      pen.lineWidth = 3;
      pen.strokeRect(x - wide / 2 + 5, y - 74, wide - 10, 148);
      const card = board[side].find((c) => c.under === p);
      if (!card) return;
      pen.fillStyle = side === 'red' ? '#c9141f' : '#ffcc00';
      pen.fillRect(x - wide / 2 + 9, y - 60, wide - 18, 128);
      pen.fillStyle = side === 'red' ? '#ffffff' : '#2a2100';
      pen.font = '400 66px Slab';
      pen.fillText(String(card.end), x, y + 8);
    });
    if (match.hammer === side) {
      pen.save();
      pen.translate(left / 2 + 66, y - 40);
      pen.rotate(0.35);
      pen.fillStyle = '#8a5426'; pen.fillRect(-7, -4, 14, 74);
      pen.fillStyle = '#c98b4c'; pen.fillRect(-32, -26, 64, 30);
      pen.strokeStyle = '#5b3514'; pen.lineWidth = 4; pen.strokeRect(-32, -26, 64, 30);
      pen.restore();
    }
  }
}
