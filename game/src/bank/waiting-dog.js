// The dog that waits for the last stone: a small collie with a red scarf and a tail that cannot keep still.
import * as THREE from 'three';
import { skinOverBlobs } from '../people/skin-over-blobs.js';
import { furAndKnitting } from '../people/fur-and-knitting.js';
import { plain } from '../people/faces-that-shout.js';

let shapes = null;

export function waitingDog() {
  shapes ??= makeShapes();
  const group = new THREE.Group();
  const fur = furAndKnitting();
  const body = new THREE.Mesh(shapes.body, fur);
  const tail = new THREE.Mesh(shapes.tail, fur);
  tail.position.set(0, 0.16, -0.2);
  body.castShadow = body.receiveShadow = tail.castShadow = true;
  group.add(body, tail);
  const ball = new THREE.SphereGeometry(1, 16, 12);
  const put = (color, at, size) => { const m = new THREE.Mesh(ball, plain(color, 0.2)); m.position.set(...at); m.scale.set(...size); group.add(m); };
  for (const s of [1, -1]) {
    put('#1a1413', [s * 0.058, 0.535, 0.185], [0.022, 0.026, 0.014]);
    put('#ffffff', [s * 0.052, 0.545, 0.197], [0.007, 0.007, 0.005]);
  }
  put('#17110f', [0, 0.485, 0.29], [0.026, 0.02, 0.018]);
  put('#e2717a', [0, 0.425, 0.235], [0.022, 0.034, 0.012]);
  return { group, wag(time) { tail.rotation.set(-0.5, Math.sin(time * 11) * 0.6, 0); } };
}

function makeShapes() {
  const dark = '#2b2627';
  const white = '#f5efe4';
  const both = (b) => [1, -1].map((s) => ({ ...b, ...(b.at ? { at: [b.at[0] * s, b.at[1], b.at[2]] } : { from: [b.from[0] * s, b.from[1], b.from[2]], to: [b.to[0] * s, b.to[1], b.to[2]] }) }));
  const body = skinOverBlobs([
    { at: [0, 0.17, -0.1], size: [0.14, 0.14, 0.15], color: dark },
    { at: [0, 0.27, 0.0], size: [0.12, 0.17, 0.12], color: dark, melt: 0.08 },
    { at: [0, 0.27, 0.085], size: [0.085, 0.13, 0.06], color: white, melt: 0.04 },
    { from: [0, 0.38, 0.03], to: [0, 0.4, 0.05], thick: [0.1, 0.1], color: '#c4161f', cloth: 1, melt: 0.02, edge: 0.003 },
    ...both({ from: [0.07, 0.24, 0.08], to: [0.07, 0.04, 0.11], thick: [0.04, 0.036], color: white }),
    ...both({ at: [0.12, 0.07, 0.0], size: [0.055, 0.06, 0.11], color: dark }),
    { at: [0, 0.52, 0.08], size: [0.125, 0.11, 0.115], color: dark, melt: 0.03 },
    { from: [0, 0.5, 0.15], to: [0, 0.475, 0.26], thick: [0.058, 0.036], color: white, melt: 0.03 },
    { from: [0, 0.6, 0.14], to: [0, 0.52, 0.19], thick: [0.02, 0.03], color: white, melt: 0.02 },
    ...both({ from: [0.09, 0.59, 0.05], to: [0.155, 0.66, 0.04], thick: [0.045, 0.018], color: dark, melt: 0.02 }),
    ...both({ from: [0.155, 0.66, 0.04], to: [0.18, 0.6, 0.08], thick: [0.026, 0.02], color: dark, melt: 0.02 }),
  ], { cell: 0.013 });
  const tail = skinOverBlobs([
    { from: [0, 0, 0], to: [0, 0.03, -0.2], thick: [0.035, 0.055], color: dark },
    { at: [0, 0.05, -0.27], size: [0.045, 0.045, 0.07], color: white, melt: 0.03 },
  ], { cell: 0.014 });
  return { body, tail };
}
