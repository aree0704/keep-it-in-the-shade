// What throws the shade: snowy pines and old stone towers, built to exactly the silhouettes the rules use.
import * as THREE from 'three';
import { litByTheSameSun, SHADE_GLSL } from '../sun-and-shade/shade-in-the-shaders.js';
import { cloudyNoise } from '../ice/cloudy-noise.js';
import { snow } from './lie-of-the-land.js';

export function pinesAndTower(casters) {
  const group = new THREE.Group();
  const pines = casters.filter((c) => c.kind === 'pine');
  if (pines.length) group.add(...plantPines(pines));
  for (const c of casters) {
    if (c.kind === 'tower') group.add(oldTower(c));
    if (c.kind === 'hill') group.add(roundHill(c));
  }
  return group;
}

export function plantPines(places) {
  const needles = litByTheSameSun(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }));
  const trees = new THREE.InstancedMesh(pineShape(), needles, places.length);
  const spot = new THREE.Object3D();
  const tint = new THREE.Color();
  places.forEach((p, i) => {
    spot.position.set(p.x, 0, -p.y);
    spot.scale.set(p.radius, p.height, p.radius);
    spot.rotation.y = i * 2.4;
    spot.updateMatrix();
    trees.setMatrixAt(i, spot.matrix);
    trees.setColorAt(i, tint.setHSL(0.4 + 0.03 * Math.sin(i * 7), 0.12, 0.86 + 0.12 * Math.sin(i * 3.7)));
  });
  trees.castShadow = false;
  trees.receiveShadow = false;
  trees.frustumCulled = false;
  return [trees];
}

let pine = null;
// A pine of height 1 and radius 1: tiers of drooping boughs, dark beneath, snow on top.
function pineShape() {
  if (pine) return pine;
  const positions = [];
  const colors = [];
  const faces = [];
  const dark = new THREE.Color('#17352b');
  const green = new THREE.Color('#2c5a43');
  const white = new THREE.Color('#e9f0f4');
  const normals = [];
  const push = (r, a, y, c, dim = 1, lift = 0.6) => {
    positions.push(Math.cos(a) * r, y, Math.sin(a) * r);
    colors.push(c.r * dim, c.g * dim, c.b * dim);
    normals.push(Math.cos(a) * (1 - lift), lift, Math.sin(a) * (1 - lift));
  };
  const chance = (n) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  const tiers = 15;
  let n = 0;
  for (let t = 0; t < tiers; t++) {
    const low = 0.07 + 0.88 * Math.pow(t / tiers, 0.94);
    const wide = Math.min(1, 1.12 * (1 - low));
    const boughs = Math.round(15 - t * 0.55);
    for (let b = 0; b < boughs; b++) {
      n++;
      const a = (b + chance(n) * 0.5) / boughs * Math.PI * 2 + t * 1.1;
      const long = wide * (0.84 + 0.18 * chance(n + 500));
      const spread = 0.34 + 0.12 * chance(n + 90);
      const snowy = chance(n + 200) < 0.72;
      const y = low + (chance(n + 300) - 0.5) * 0.02;
      const base = positions.length / 3;
      // One bough: a ridge that droops, three fingers to each side, white on the ridge and green at the tips.
      const ridge = [[0.02, 0.075], [0.36, 0.06], [0.7, 0.03], [1, 0]];
      ridge.forEach(([out, up], k) => {
        const half = spread * [0.1, 0.9, 0.72, 0.05][k];
        const c = snowy && k < 3 ? white : green;
        push(long * out, a, y + up, c, k === 3 ? 0.9 : 1, 0.75);
        push(long * out * 0.96, a - half, y + up - 0.032, k === 1 && snowy ? white : green, 0.82, 0.35);
        push(long * out * 0.96, a + half, y + up - 0.032, k === 2 && snowy ? white : green, 0.82, 0.35);
        push(long * out * 0.8, a, y + up - 0.05, dark, 0.65, 0.05);
      });
      for (let k = 0; k < 3; k++) {
        const c = base + k * 4;
        faces.push(c, c + 4, c + 1, c + 1, c + 4, c + 5, c, c + 2, c + 4, c + 2, c + 6, c + 4);
        faces.push(c + 1, c + 5, c + 3, c + 3, c + 5, c + 7, c + 2, c + 3, c + 6, c + 3, c + 7, c + 6);
      }
    }
  }
  const core = positions.length / 3;
  for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2; push(0.42, a, 0.1, dark, 0.5, 0.1); push(0.004, a, 0.99, dark, 0.9, 0.5); }
  for (let i = 0; i < 10; i++) { const c = core + i * 2; faces.push(c, c + 1, c + 2, c + 1, c + 3, c + 2); }
  const trunk = positions.length / 3;
  const bark = new THREE.Color('#4a382c');
  for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI * 2; push(0.085, a, 0, bark, 1, 0); push(0.07, a, 0.12, bark, 1, 0); }
  for (let i = 0; i < 8; i++) { const c = trunk + i * 2; faces.push(c, c + 1, c + 2, c + 1, c + 3, c + 2); }
  pine = new THREE.BufferGeometry();
  pine.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  pine.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  pine.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  pine.setIndex(faces);
  return pine;
}

function oldTower({ x, y, radius, height }) {
  const tower = new THREE.Group();
  const wall = rubble();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.97, radius, height - 0.9, 40), wall);
  shaft.position.y = (height - 0.9) / 2;
  const ledge = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.06, radius * 0.98, 0.35, 40), wall);
  ledge.position.y = height - 1.05;
  tower.add(shaft, ledge);
  const teeth = Math.round(radius * 5);
  for (let i = 0; i < teeth; i++) {
    const a = i / teeth * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.72, i % 5 === 2 ? 0.5 : 0.9, 0.34), wall);
    tooth.position.set(Math.cos(a) * radius * 0.92, height - 0.45, Math.sin(a) * radius * 0.92);
    tooth.rotation.y = Math.PI / 2 - a;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.74, 0.09, 0.37), snow());
    cap.position.set(tooth.position.x, tooth.position.y + (i % 5 === 2 ? 0.27 : 0.48), tooth.position.z);
    cap.rotation.y = tooth.rotation.y;
    tower.add(tooth, cap);
  }
  const night = litByTheSameSun(new THREE.MeshStandardMaterial({ color: '#241f1d', roughness: 1 }));
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + (i % 3 - 1) * 0.8;
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.16), night);
    slit.position.set(Math.cos(a) * radius * 0.97, 2.6 + i * height * 0.12, Math.sin(a) * radius * 0.97);
    slit.rotation.y = -a;
    tower.add(slit);
  }
  tower.position.set(x, 0, -y);
  return tower;
}

let stoneWall = null;
function rubble() {
  if (stoneWall) return stoneWall;
  stoneWall = litByTheSameSun(new THREE.MeshStandardMaterial({ color: '#c3a686', roughness: 0.92 }), function rubbleWall(shader) {
    shader.uniforms.wallNoise = { value: cloudyNoise() };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWall;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWall = vec2( atan( position.x, position.z ) * 3.2, position.y );');
    shader.fragmentShader = shader.fragmentShader
      .replace(SHADE_GLSL, `${SHADE_GLSL}\nvarying vec2 vWall; uniform sampler2D wallNoise;`)
      .replace('#include <color_fragment>', `
        vec2 q = vWall * vec2( 1.7, 2.6 );
        q.x += 0.5 * mod( floor( q.y ), 2.0 ) + texture2D( wallNoise, vec2( floor( q.y ) * 0.13, 0.4 ) ).r * 0.8;
        vec2 cellAt = floor( q ), inside = abs( fract( q ) - 0.5 );
        vec4 each = texture2D( wallNoise, cellAt * 0.173 + 0.21 );
        float joint = smoothstep( 0.40, 0.47, max( inside.x, inside.y ) );
        float rough = texture2D( wallNoise, vWall * 0.7 ).g;
        diffuseColor.rgb *= ( 0.62 + 0.62 * each.r ) * ( 0.82 + 0.36 * rough );
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.86, 0.95, 1.05 ), each.g );
        diffuseColor.rgb *= 1.0 - joint * 0.5;`);
  });
  return stoneWall;
}

function roundHill({ x, y, radius, height }) {
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), snow());
  mound.scale.set(radius, height, radius);
  mound.position.set(x, 0, -y);
  return mound;
}
