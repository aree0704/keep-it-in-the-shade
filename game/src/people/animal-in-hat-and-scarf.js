// One curler: a skin over bones, a face, a knitted hat with a bobble, a scarf in the club's colour.
import * as THREE from 'three';
import { BONE, REST, boneSet, strikePose } from './bones-and-reach.js';
import { blobsOf } from './nine-kinds-of-animals.js';
import { skinOverBlobs } from './skin-over-blobs.js';
import { furAndKnitting } from './fur-and-knitting.js';
import { furThatStandsUp } from './fur-that-stands-up.js';
import { faceOf, plain } from './faces-that-shout.js';

export const CLUB_COLORS = {
  red: { main: '#c4161f', deep: '#8c0f1a', pale: '#fff3ea' },
  gold: { main: '#ffcf0a', deep: '#c98f00', pale: '#fffbea' },
};
const HEAD_SIZE = 1.24;
// Nearer than this, in metres, fur and wool stand up from the body.
const STANDING_FUR = 9.5;
const skins = new Map();
const wool = new Map();

export function animalInHatAndScarf(kindName, side) {
  const colors = CLUB_COLORS[side];
  const place = `${kindName}/${side}`;
  if (!skins.has(place)) {
    const { blobs, paint, kind } = blobsOf(kindName, colors.main);
    skins.set(place, { geometry: skinOverBlobs(blobs, { paint, cell: 0.02 }), plainer: skinOverBlobs(blobs, { paint, cell: 0.036 }), kind });
  }
  const { geometry, plainer, kind } = skins.get(place);
  const { bones, skeleton } = boneSet();
  const root = new THREE.Group();
  const body = new THREE.SkinnedMesh(geometry, furry());
  body.castShadow = body.receiveShadow = true;
  body.frustumCulled = false;
  for (const bone of bones) root.add(bone);
  root.add(body);
  body.bind(skeleton, new THREE.Matrix4());
  const neck = new THREE.Vector3(...REST.neck);
  const face = faceOf(kind, neck);
  bones[BONE.head].add(face.group);
  const onHead = new THREE.Group();
  onHead.position.copy(face.group.position);
  bones[BONE.head].add(onHead);
  const hat = bobbleHat(colors, side);
  onHead.add(hat);
  if (kind.horns) onHead.add(...horns());
  if (kind.spines) onHead.add(spines());
  const scarf = new THREE.Mesh(scarfShape(colors, side), furry());
  scarf.castShadow = scarf.receiveShadow = true;
  scarf.position.set(-REST.chest[0], -REST.chest[1], -REST.chest[2]);
  bones[BONE.chest].add(scarf);
  bones[BONE.head].scale.setScalar(HEAD_SIZE);
  strikePose(bones, {});
  const dressed = [[body, skeleton], [scarf, null], ...hat.children.map((mesh) => [mesh, null])];
  let coats = null;
  let shown = 0;
  const whole = new THREE.Sphere(new THREE.Vector3(), 1.1);
  return {
    root, bones, side, kind: kindName, face: face.show, pose: (p) => strikePose(bones, p),
    // Far from the eye a plainer skin does, and nobody sees the difference.
    seenFrom(eye, window_) {
      const away = root.position.distanceTo(eye);
      const wanted = away > 11 ? plainer : geometry;
      if (body.geometry !== wanted) body.geometry = wanted;
      body.castShadow = away < 24;
      whole.center.copy(root.position).y += 0.75;
      const near = window_.intersectsSphere(whole) && away < STANDING_FUR;
      if (near) coats ??= dressed.map(([mesh, bonesOf]) => [mesh, furThatStandsUp(mesh, bonesOf)]);
      const thick = !near ? 0 : away < STANDING_FUR * 0.48 ? 7 : 3;
      if (coats && thick !== shown) for (const [mesh, coat] of coats) coat.show(thick, mesh === body ? plainer : mesh.geometry);
      shown = thick;
    },
  };
}

let fur = null;
function furry() {
  fur ??= furAndKnitting();
  return fur;
}

export function knitted(geometry, color) {
  const count = geometry.attributes.position.count;
  const c = new THREE.Color(color);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([c.r, c.g, c.b], i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('cloth', new THREE.BufferAttribute(new Float32Array(count).fill(1), 1));
  return geometry;
}

function bobbleHat(colors, side) {
  const hat = new THREE.Group();
  if (!wool.has(side)) {
    const dome = [];
    for (let i = 0; i <= 14; i++) {
      const a = i / 14 * Math.PI / 2;
      dome.push(new THREE.Vector2(Math.max(0.0001, 0.212 * Math.pow(Math.cos(a), 0.72)), 1.1 + 0.19 * Math.sin(a)));
    }
    const cap = knitted(new THREE.LatheGeometry(dome, 40), colors.main);
    const brim = knitted(new THREE.TorusGeometry(0.2, 0.036, 14, 44).rotateX(Math.PI / 2).scale(1, 1.35, 1).translate(0, 1.115, 0), colors.pale);
    const bobble = knitted(new THREE.IcosahedronGeometry(0.07, 5), colors.pale);
    const p = bobble.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const s = 1 + 0.16 * Math.sin(p.getX(i) * 190) * Math.sin(p.getY(i) * 170 + 1) * Math.sin(p.getZ(i) * 180 + 2);
      p.setXYZ(i, p.getX(i) * s, p.getY(i) * s + 1.325, p.getZ(i) * s);
    }
    bobble.computeVertexNormals();
    wool.set(side, [cap, brim, bobble]);
  }
  for (const geometry of wool.get(side)) {
    const mesh = new THREE.Mesh(geometry, furry());
    mesh.castShadow = mesh.receiveShadow = true;
    hat.add(mesh);
  }
  hat.rotation.x = -0.36;
  hat.position.set(0, 0.098, 0.33);
  return hat;
}

const scarves = new Map();
function scarfShape(colors, side) {
  if (scarves.has(side)) return scarves.get(side);
  const blobs = [];
  const ring = 12;
  const at = (i) => { const a = i / ring * Math.PI * 2; return [Math.sin(a) * 0.125, 0.815 + Math.cos(a) * -0.018, Math.cos(a) * 0.115]; };
  for (let i = 0; i < ring; i++) blobs.push({ from: at(i), to: at(i + 1), thick: [0.05, 0.05], color: colors.main, cloth: 1, melt: 0.02 });
  blobs.push({ from: [0.07, 0.8, 0.13], to: [0.1, 0.6, 0.19], thick: [0.042, 0.05], color: colors.main, cloth: 1, melt: 0.02 });
  blobs.push({ from: [0.04, 0.8, 0.13], to: [0.0, 0.66, 0.19], thick: [0.04, 0.045], color: colors.main, cloth: 1, melt: 0.015 });
  const pale = new THREE.Color(colors.pale);
  const geometry = skinOverBlobs(blobs, {
    cell: 0.018,
    paint: (x, y, z, c) => {
      const around = z > 0.12 && y < 0.77 ? y * 17 : Math.atan2(x, z) * 2.2;
      return Math.abs(around - Math.round(around)) < 0.17 ? [pale.r, pale.g, pale.b] : c;
    },
  });
  scarves.set(side, geometry);
  return geometry;
}

function horns() {
  return [1, -1].map((s) => {
    const curve = new THREE.CatmullRomCurve3([[0.13, 1.14, -0.02], [0.27, 1.14, 0], [0.37, 1.19, 0.03], [0.4, 1.31, 0.04]].map(([x, y, z]) => new THREE.Vector3(x * s, y, z)));
    const geometry = new THREE.TubeGeometry(curve, 24, 1, 12);
    const p = geometry.attributes.position;
    const centre = new THREE.Vector3();
    for (let i = 0; i <= 24; i++) {
      curve.getPointAt(i / 24, centre);
      const thick = 0.036 * (1 - i / 24 * 0.85);
      for (let j = 0; j <= 12; j++) {
        const n = i * 13 + j;
        p.setXYZ(n, centre.x + (p.getX(n) - centre.x) * thick, centre.y + (p.getY(n) - centre.y) * thick, centre.z + (p.getZ(n) - centre.z) * thick);
      }
    }
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, plain('#efe2c4', 0.4));
    mesh.castShadow = true;
    return mesh;
  });
}

function spines() {
  const many = new THREE.InstancedMesh(new THREE.ConeGeometry(0.013, 0.1, 5).translate(0, 0.04, 0), plain('#4b3527', 0.7), 210);
  const spot = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 210; i++) {
    const t = i / 210;
    const y = 1 - t * 1.6;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = i * 2.39996;
    const n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    if (n.z > 0.35) n.z = -n.z * 0.4;
    n.normalize();
    spot.position.set(n.x * 0.205, 1.06 + n.y * 0.18, -0.07 + n.z * 0.16);
    spot.quaternion.setFromUnitVectors(up, new THREE.Vector3(n.x, n.y + 0.1, n.z - 0.5).normalize());
    spot.updateMatrix();
    many.setMatrixAt(i, spot.matrix);
  }
  return many;
}
