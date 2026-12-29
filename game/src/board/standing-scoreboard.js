// The painted scoreboard that stands on the bank: the same board as on the screen, on real wood.
import * as THREE from 'three';
import { litByTheSameSun } from '../sun-and-shade/shade-in-the-shaders.js';
import { plain } from '../people/faces-that-shout.js';
import { roundedBlock } from '../people/brush-in-the-hands.js';
import { BOARD_SIZE, paintTheClubScoreboard } from './paint-the-club-scoreboard.js';

export function standingScoreboard() {
  const group = new THREE.Group();
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = BOARD_SIZE;
  const pen = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2 * BOARD_SIZE[1] / BOARD_SIZE[0]), litByTheSameSun(new THREE.MeshStandardMaterial({ map: texture, roughness: 0.75 }), undefined, 0.6));
  face.position.set(0, HANGS, 0.11);
  const back = new THREE.Mesh(roundedBlock(3.4, 1.53, 0.09, 0.03), plain('#7c4a25', 0.8));
  back.position.set(0, HANGS, 0);
  const roof = new THREE.Mesh(roundedBlock(3.65, 0.1, 0.42, 0.04), plain('#f3f6f8', 0.95));
  roof.position.set(0, HANGS + 0.83, 0.04);
  group.add(face, back, roof);
  for (const s of [1, -1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, HANGS + 0.75, 0.12), plain('#6b3f1f', 0.85));
    post.position.set(s * 1.55, (HANGS + 0.65) / 2, -0.08);
    group.add(post);
  }
  group.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  let shown = '';
  return {
    group,
    show(match, newest = 0, names = { red: 'OTTERS', gold: 'RIVALS' }) {
      const now = `${match.card.length}/${match.hammer}/${newest}/${match.score.red}/${match.score.gold}/${match.end}/${names.gold}`;
      if (now === shown) return;
      shown = now;
      paintTheClubScoreboard(pen, match, names, newest);
      texture.needsUpdate = true;
    },
  };
}

// The board hangs high enough for everybody who stands before it to be seen below the numbers.
const HANGS = 1.74;
