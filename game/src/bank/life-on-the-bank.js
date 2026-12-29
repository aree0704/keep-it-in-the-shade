// Life on the bank: the painted scoreboard, a hut, a kettle on its fire, a sledge of stones, a dog and a few who watch.
import * as THREE from 'three';
import { litByTheSameSun } from '../sun-and-shade/shade-in-the-shaders.js';
import { roundedBlock } from '../people/brush-in-the-hands.js';
import { animalInHatAndScarf } from '../people/animal-in-hat-and-scarf.js';
import { POSES } from '../people/curling-poses.js';
import { plain } from '../people/faces-that-shout.js';
import { groundHeight, snow } from './lie-of-the-land.js';
import { reedsAlongTheBank } from './reeds-along-the-bank.js';
import { waitingDog } from './waiting-dog.js';
import { standingScoreboard } from '../board/standing-scoreboard.js';
import { breathInTheAir } from './breath-in-the-air.js';

export function bankLife(loch, rivalKind) {
  const group = new THREE.Group();
  const sunny = Math.sign(loch.casters.reduce((sum, c) => sum + c.x, 0)) || 1;
  const far = -sunny;
  const set = (object, x, y, turn = 0) => {
    object.position.set(x, groundHeight(x, y) - 0.02, -y);
    object.rotation.y = turn;
    group.add(object);
    return object;
  };
  // Seen from behind the house the lit bank is the one across from the trees; people there look at the rings.
  const towardsRings = (x, y) => Math.atan2(-x, y + 1);
  const board = standingScoreboard();
  set(board.group, far * 4.05, 1.75, -far * 1.02);
  // As large as a barn door: the count is read from the far hog line.
  board.group.scale.setScalar(1.28);
  set(hut(), far * 8.6, -9.5, towardsRings(far * 8.6, -9.5));
  const kettle = kettleOnTheFire();
  set(kettle, far * 4.65, -5.95);
  const sled = set(sledge(), far * 4.7, -9.4, 0.4);
  const dog = waitingDog();
  set(dog.group, far * 3.95, -0.4, towardsRings(far * 3.95, -0.3));
  // Three are enough, far enough apart that each one is seen whole.
  const watchers = [['otter', 'red', 4.55, -1.9, 0], ['hare', 'gold', 4.75, -4.75, 1], [rivalKind, 'gold', 4.6, -7.7, 2]].map(([kind, side, x, y, n]) => {
    const one = animalInHatAndScarf(kind, side);
    set(one.root, far * x, y, towardsRings(far * x, y));
    one.root.scale.setScalar(1.2);
    const planks = planksToStandOn();
    one.root.add(planks);
    one.pose(POSES.watch(n * 1.7, { lean: 0 }));
    one.face(n % 2 ? 'smile' : 'shout');
    return { one, n, planks };
  });
  const reeds = reedsAlongTheBank();
  group.add(reeds);
  const breath = breathInTheAir();
  group.add(breath.points);
  const feet = [];
  return {
    group, board, watchers, dog, kettle, sled, reeds, feet, breath,
    breathe(time, match, newest, names) {
      board.show(match, newest, names);
      dog.wag(time);
      for (const { one, n } of watchers) {
        const happy = match.cheer === one.side;
        one.pose(happy ? POSES.cheer(time + n) : POSES.watch(time + n * 1.7));
        one.face(happy ? 'shout' : match.cheer ? 'groan' : n % 2 ? 'smile' : 'shout');
      }
    },
  };
}

const boards = () => plain('#8c5c36', 0.85);

// Whoever watches stands on a few planks, laid on the snow against cold feet.
function planksToStandOn() {
  const p = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const plank = new THREE.Mesh(roundedBlock(0.74 + (i % 2) * 0.05, 0.022, 0.15, 0.008), plain(i % 2 ? '#c99a62' : '#b98650', 0.85));
    plank.position.set((i % 3) * 0.02 - 0.02, -0.012, i * 0.165 - 0.25);
    p.add(plank);
  }
  p.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return p;
}

function hut() {
  const h = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(3, 1.9, 2.4), plain('#a8452f', 0.8));
  walls.position.y = 0.95;
  h.add(walls);
  for (let i = -5; i <= 5; i++) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.9, 0.04), plain('#8a3524', 0.85));
    strip.position.set(i * 0.28, 0.95, 1.21);
    h.add(strip);
  }
  for (const s of [1, -1]) {
    const roof = new THREE.Group();
    const slab = new THREE.Mesh(roundedBlock(3.5, 0.22, 1.75, 0.1), snow());
    const under = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 1.7), plain('#5d3a22', 0.9));
    under.position.y = -0.14;
    roof.add(slab, under);
    roof.position.set(0, 2.33, s * 0.68);
    roof.rotation.x = s * 0.62;
    h.add(roof);
  }
  const gable = new THREE.Mesh(new THREE.CylinderGeometry(0.0, 1.2, 0.85, 4, 1).rotateY(Math.PI / 4).scale(1.75, 1, 1.35), plain('#a8452f', 0.8));
  gable.position.y = 2.3;
  h.add(gable);
  const door = new THREE.Mesh(roundedBlock(0.75, 1.4, 0.08, 0.03), plain('#f3ead4', 0.7));
  door.position.set(-0.55, 0.72, 1.24);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.06), plain('#ffcf73', 0.3));
  pane.position.set(0.65, 1.15, 1.23);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.64, 0.04), plain('#f3ead4', 0.7));
  frame.position.set(0.65, 1.15, 1.215);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 14), plain('#3b3f44', 0.5));
  pipe.position.set(0.9, 2.95, -0.5);
  h.add(door, frame, pane, pipe);
  h.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return h;
}

function kettleOnTheFire() {
  const k = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.2, 8), boards());
    leg.position.set(Math.cos(a) * 0.26, 0.55, Math.sin(a) * 0.26);
    leg.rotation.set(Math.sin(a) * -0.45, 0, Math.cos(a) * 0.45);
    k.add(leg);
  }
  const copper = litByTheSameSun(new THREE.MeshStandardMaterial({ color: '#c9743a', roughness: 0.25, metalness: 0.85 }));
  const pot = new THREE.Mesh(new THREE.LatheGeometry([[0.001, 0], [0.13, 0], [0.18, 0.06], [0.17, 0.16], [0.09, 0.23], [0.05, 0.24], [0.03, 0.27], [0.001, 0.29]].map(([x, y]) => new THREE.Vector2(x, y)), 28), copper);
  pot.position.y = 0.42;
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.04, 0.2, 12), copper);
  spout.position.set(0.21, 0.55, 0);
  spout.rotation.z = -0.8;
  const grip = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 8, 20, Math.PI), plain('#2b2b2e', 0.5));
  grip.position.y = 0.66;
  k.add(pot, spout, grip);
  for (let i = 0; i < 6; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.42, 8).rotateZ(Math.PI / 2), plain('#5a3a25', 0.9));
    log.rotation.y = i * 1.05;
    log.position.y = 0.06 + (i % 2) * 0.05;
    k.add(log);
  }
  const ember = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.1, 0.25) });
  for (let i = 0; i < 7; i++) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2 + (i % 3) * 0.07, 7), ember);
    flame.position.set(Math.cos(i * 0.9) * 0.09, 0.2, Math.sin(i * 0.9) * 0.09);
    k.add(flame);
  }
  k.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return k;
}

function sledge() {
  const s = new THREE.Group();
  for (const side of [1, -1]) {
    const curve = new THREE.CatmullRomCurve3([[-0.62, 0.05, 0], [0.4, 0.05, 0], [0.62, 0.12, 0], [0.7, 0.3, 0]].map(([x, y]) => new THREE.Vector3(x, y, side * 0.24)));
    s.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.022, 8), plain('#c9141f', 0.4)));
  }
  for (let i = 0; i < 5; i++) {
    const slat = new THREE.Mesh(roundedBlock(0.17, 0.03, 0.6, 0.012), boards());
    slat.position.set(-0.5 + i * 0.22, 0.2, 0);
    s.add(slat);
  }
  s.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return s;
}
