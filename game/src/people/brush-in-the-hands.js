// The brush: a long handle through two paws and a wide padded head flat on the ice.
import * as THREE from 'three';
import { plain } from './faces-that-shout.js';
import { CLUB_COLORS } from './animal-in-hat-and-scarf.js';

export function brushInTheHands(side) {
  const colors = CLUB_COLORS[side];
  const brush = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 12).translate(0, 0.62, 0), plain('#d08a45', 0.5));
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.32, 12).translate(0, 1.05, 0), plain(colors.main, 0.6));
  // The head wears the club's colour over a broad white pad: on frost, on paint and on dark glass it is seen at work.
  const head = new THREE.Group();
  const block = new THREE.Mesh(roundedBlock(0.24, 0.036, 0.085, 0.016), plain(colors.main, 0.4));
  block.position.y = 0.036;
  const pad = new THREE.Mesh(roundedBlock(0.28, 0.026, 0.125, 0.014), plain('#fffaf0', 0.9));
  pad.position.y = 0.012;
  head.add(block, pad);
  const stick = new THREE.Group();
  stick.add(handle, grip);
  brush.add(stick, head);
  brush.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  const up = new THREE.Vector3(0, 1, 0);
  const line = new THREE.Vector3();
  brush.userData.hold = ({ head: at, through }) => {
    head.position.set(at[0], 0, at[2]);
    stick.position.set(at[0], 0.04, at[2]);
    line.set(through[0] - at[0], through[1] - 0.04, through[2] - at[2]).normalize();
    stick.quaternion.setFromUnitVectors(up, line);
    head.rotation.y = Math.atan2(line.x, line.z);
  };
  return brush;
}

export function roundedBlock(w, h, d, r) {
  const shape = new THREE.Shape();
  const x = w / 2 - r;
  const y = d / 2 - r;
  shape.absarc(x, y, r, 0, Math.PI / 2);
  shape.absarc(-x, y, r, Math.PI / 2, Math.PI);
  shape.absarc(-x, -y, r, Math.PI, Math.PI * 1.5);
  shape.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
  const b = Math.min(h * 0.3, r * 0.7);
  return new THREE.ExtrudeGeometry(shape, { depth: h - 2 * b, bevelEnabled: true, bevelSize: b * 0.8, bevelThickness: b, bevelSegments: 3, curveSegments: 6 })
    .translate(0, 0, -h / 2 + b).rotateX(-Math.PI / 2);
}
