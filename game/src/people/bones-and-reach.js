// Twelve bones and one way to pose them: hips, back and head are turned, hands and feet simply reach for a place.
import * as THREE from 'three';

export const BONE = { hips: 0, chest: 1, head: 2, armL: 3, foreL: 4, armR: 5, foreR: 6, legL: 7, shinL: 8, legR: 9, shinR: 10, tail: 11 };

export const REST = {
  hips: [0, 0.4, 0], chest: [0, 0.6, 0], neck: [0, 0.82, 0.01],
  shoulder: [0.17, 0.76, 0], elbow: [0.33, 0.6, 0.0], hand: [0.45, 0.43, 0.03],
  hip: [0.105, 0.34, 0], knee: [0.12, 0.19, 0.035], foot: [0.125, 0.045, 0.03], tail: [0, 0.32, -0.16],
};

const v = (a, side = 1) => new THREE.Vector3(a[0] * side, a[1], a[2]);
const PIVOTS = [
  v(REST.hips), v(REST.chest), v(REST.neck), v(REST.shoulder), v(REST.elbow), v(REST.shoulder, -1), v(REST.elbow, -1),
  v(REST.hip), v(REST.knee), v(REST.hip, -1), v(REST.knee, -1), v(REST.tail),
];

export function boneSet() {
  const bones = PIVOTS.map((p) => { const b = new THREE.Bone(); b.position.copy(p); return b; });
  const inverses = PIVOTS.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
  return { bones, skeleton: new THREE.Skeleton(bones, inverses) };
}

// pose: { hips, hipsTurn, chestTurn, headTurn, hands:[L,R], feet:[L,R], elbows, tail } in the animal's own space, facing +z.
export function strikePose(bones, pose) {
  const hips = new THREE.Vector3(...(pose.hips ?? REST.hips));
  const hipsQ = turn(pose.hipsTurn);
  const chestQ = turn(pose.chestTurn).premultiply(hipsQ);
  const headQ = turn(pose.headTurn).premultiply(chestQ);
  place(bones[BONE.hips], hips, hipsQ);
  const chest = offset(REST.hips, REST.chest).applyQuaternion(hipsQ).add(hips);
  place(bones[BONE.chest], chest, chestQ);
  place(bones[BONE.head], offset(REST.chest, REST.neck).applyQuaternion(chestQ).add(chest), headQ);
  place(bones[BONE.tail], offset(REST.hips, REST.tail).applyQuaternion(hipsQ).add(hips), turn(pose.tail).premultiply(hipsQ));
  for (const side of [1, -1]) {
    const n = side === 1 ? 0 : 1;
    const shoulder = v(REST.shoulder, side).sub(v(REST.chest)).applyQuaternion(chestQ).add(chest);
    const hand = pose.hands?.[n] ? new THREE.Vector3(...pose.hands[n]) : v(REST.hand, side).sub(v(REST.chest)).applyQuaternion(chestQ).add(chest);
    const bendTo = new THREE.Vector3(side * 0.9, -0.55, -0.35).applyQuaternion(chestQ);
    reach(bones[side === 1 ? BONE.armL : BONE.armR], bones[side === 1 ? BONE.foreL : BONE.foreR], shoulder, hand, bendTo,
      v(REST.shoulder, side), v(REST.elbow, side), v(REST.hand, side));
    const hip = v(REST.hip, side).sub(v(REST.hips)).applyQuaternion(hipsQ).add(hips);
    const foot = pose.feet?.[n] ? new THREE.Vector3(...pose.feet[n]) : v(REST.foot, side);
    reach(bones[side === 1 ? BONE.legL : BONE.legR], bones[side === 1 ? BONE.shinL : BONE.shinR], hip, foot, new THREE.Vector3(side * 0.35, 0.1, 1),
      v(REST.hip, side), v(REST.knee, side), v(REST.foot, side));
  }
}

function reach(upper, lower, root, goal, pole, restRoot, restMid, restEnd) {
  const a = restRoot.distanceTo(restMid);
  const b = restMid.distanceTo(restEnd);
  const line = goal.clone().sub(root);
  const far = Math.min(Math.max(line.length(), Math.abs(a - b) + 0.01), (a + b) * 0.995);
  line.normalize();
  const along = (a * a - b * b + far * far) / (2 * far);
  const out = Math.sqrt(Math.max(0, a * a - along * along));
  const side = pole.clone().addScaledVector(line, -pole.dot(line)).normalize();
  const mid = root.clone().addScaledVector(line, along).addScaledVector(side, out);
  const end = root.clone().addScaledVector(line, far);
  place(upper, root, between(restMid.clone().sub(restRoot), mid.clone().sub(root)));
  place(lower, mid, between(restEnd.clone().sub(restMid), end.sub(mid)));
}

function between(from, to) {
  return new THREE.Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
}

function place(bone, position, quaternion) {
  bone.position.copy(position);
  bone.quaternion.copy(quaternion);
}

function turn(angles) {
  return angles ? new THREE.Quaternion().setFromEuler(new THREE.Euler(angles[0], angles[1], angles[2], 'YXZ')) : new THREE.Quaternion();
}

function offset(from, to) {
  return new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
}
