// Faces: eyes with a spark, brows that mean it, and mouths that shout, grit, smile or groan.
import * as THREE from 'three';
import { litByTheSameSun } from '../sun-and-shade/shade-in-the-shaders.js';

const stuff = new Map();
export function plain(color, roughness = 0.5, name = '') {
  const place = `${color}/${roughness}/${name}`;
  if (!stuff.has(place)) stuff.set(place, litByTheSameSun(new THREE.MeshStandardMaterial({ color, roughness }), undefined, 0.6));
  return stuff.get(place);
}

const ball = new THREE.SphereGeometry(1, 24, 18);
const half = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);

// All six whiskers in one shape, drawn in one go and shared by every face that has them.
let whiskers = null;
function sixWhiskers() {
  if (whiskers) return whiskers;
  const hair = new THREE.CylinderGeometry(0.0022, 0.0012, 0.17, 5);
  const positions = [];
  const normals = [];
  const faces = [];
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) {
    const one = hair.clone().rotateZ(s * (1.45 + i * 0.17)).translate(s * 0.165, 0.985 - i * 0.022, 0.175);
    faces.push(...Array.from(one.index.array, (n) => n + positions.length / 3));
    positions.push(...one.attributes.position.array);
    normals.push(...one.attributes.normal.array);
  }
  whiskers = new THREE.BufferGeometry();
  whiskers.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  whiskers.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  whiskers.setIndex(faces);
  return whiskers;
}

// Everything is placed in the resting animal's space and hung on the head bone, whose pivot is the neck.
export function faceOf(kind, neck) {
  const face = new THREE.Group();
  face.position.set(-neck.x, -neck.y, -neck.z);
  const add = (geometry, material, at, size, turn = [0, 0, 0], to = face) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    mesh.scale.set(...size);
    mesh.rotation.set(...turn);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    to.add(mesh);
    return mesh;
  };
  const big = kind.eyes === 'big';
  const lids = [];
  for (const side of [1, -1]) {
    const x = 0.083 * side;
    const y = 1.062;
    const z = 0.152;
    const r = big ? 0.054 : 0.05;
    add(ball, plain(big ? '#1a1718' : kind.eyes === 'gold' ? '#f4b521' : '#fffdf6', 0.22), [x, y, z], [r, r * 1.12, r * 0.72], [0, side * 0.28, 0]);
    if (!big) add(ball, plain('#17110f', 0.12), [x * 0.95, y - 0.002, z + 0.026], [0.029, 0.034, 0.016], [0, side * 0.28, 0]);
    add(ball, plain('#ffffff', 0.05, 'spark'), [x * 0.95 + 0.011, y + 0.016, z + 0.041], [0.0095, 0.0095, 0.006]).userData.notMirrored = true;
    lids.push(add(new THREE.CapsuleGeometry(0.0125, 0.062, 4, 10), plain(kind.brow ?? '#2a1a14', 0.8), [x, y + 0.068, z + 0.022], [1, 1, 1], [0, 0, Math.PI / 2]));
  }
  if (kind.nose) add(ball, plain(kind.nose, 0.2), [0, 1.008, kind.noseAt ?? 0.215], [0.04, 0.029, 0.026]);
  if (kind.nostrils) for (const s of [1, -1]) add(ball, plain('#7a4a3a', 0.6), [s * 0.045, 0.965, 0.228], [0.018, 0.013, 0.01]);
  if (kind.beak) beakOf(kind.beak, add);
  if (kind.whiskers) add(sixWhiskers(), plain('#fff8ea', 0.6), [0, 0, 0], [1, 1, 1]).userData.notMirrored = true;
  const mouths = {};
  const beaked = Boolean(kind.beak);
  const [low, front] = kind.mouth ?? [0, 0.04];
  const mouth = (name, build) => {
    const g = new THREE.Group();
    g.position.set(0, low, front);
    mouths[name] = g;
    face.add(g);
    if (!beaked) build(g);
  };
  mouth('shout', (g) => {
    add(ball, plain('#5a1418', 0.5), [0, 0.905, 0.165], [0.062, 0.058, 0.03], [0.25, 0, 0], g);
    add(ball, plain('#e2717a', 0.45), [0, 0.878, 0.18], [0.038, 0.024, 0.02], [0.25, 0, 0], g);
    add(half, plain('#fffaf0', 0.3), [0, 0.938, 0.172], [0.04, 0.012, 0.022], [Math.PI, 0, 0], g);
  });
  mouth('grit', (g) => {
    add(ball, plain('#5a1418', 0.5), [0, 0.918, 0.165], [0.064, 0.027, 0.028], [0.2, 0, 0], g);
    add(ball, plain('#fffaf0', 0.3), [0, 0.92, 0.174], [0.054, 0.018, 0.024], [0.2, 0, 0], g);
  });
  mouth('smile', (g) => {
    const arc = new THREE.TorusGeometry(0.05, 0.0085, 8, 18, Math.PI * 0.86);
    add(arc, plain('#3a1b18', 0.6), [0, 0.945, 0.182], [1, 0.75, 1], [0.2, 0, Math.PI + 0.22], g);
  });
  mouth('groan', (g) => {
    const arc = new THREE.TorusGeometry(0.036, 0.0085, 8, 16, Math.PI * 0.86);
    add(arc, plain('#3a1b18', 0.6), [0, 0.905, 0.17], [1, 0.8, 1], [0.2, 0, 0.22], g);
  });
  const BROWS = { shout: [0.3, 0.012], grit: [-0.42, -0.012], smile: [0.12, 0.012], groan: [0.45, 0.006] };
  const show = (name) => {
    for (const [n, g] of Object.entries(mouths)) g.visible = n === name;
    const [lean, up] = BROWS[name] ?? BROWS.smile;
    lids.forEach((lid, i) => {
      const side = i === 0 ? 1 : -1;
      lid.rotation.z = Math.PI / 2 - side * lean;
      lid.position.y = 1.13 + up;
    });
    if (face.userData.jaw) face.userData.jaw.rotation.x = name === 'shout' ? 0.5 : name === 'grit' ? 0.12 : 0.04;
  };
  show('smile');
  return { group: face, show };

  function beakOf(which, put) {
    const jaw = new THREE.Group();
    jaw.position.set(0, 0.975, 0.13);
    face.add(jaw);
    face.userData.jaw = jaw;
    if (which === 'puffin') {
      put(ball, plain('#4d6a80', 0.35), [0, 1.0, 0.17], [0.05, 0.068, 0.06]);
      put(ball, plain('#f6cf57', 0.35), [0, 1.0, 0.195], [0.046, 0.062, 0.05]);
      put(ball, plain('#f0642a', 0.3), [0, 0.997, 0.225], [0.04, 0.054, 0.068]);
      put(ball, plain('#e4531f', 0.3), [0, -0.025, 0.075], [0.032, 0.022, 0.07], [0, 0, 0], jaw);
      for (const s of [1, -1]) put(ball, plain('#f59a2d', 0.5), [s * 0.066, 0.968, 0.178], [0.018, 0.018, 0.012]);
    } else {
      put(new THREE.ConeGeometry(0.034, 0.09, 12), plain('#e0a32e', 0.35), [0, 0.985, 0.182], [1, 1, 0.8], [Math.PI * 0.94, 0, 0]);
      put(new THREE.ConeGeometry(0.022, 0.04, 10), plain('#b97f1d', 0.4), [0, -0.035, 0.03], [1, 1, 0.8], [Math.PI * 0.8, 0, 0], jaw);
    }
  }
}
