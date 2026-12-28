// A turntable for the animals: rows of kinds or poses, seen from the sides one page asks for.
import * as THREE from 'three';
import { animalInHatAndScarf } from './people/animal-in-hat-and-scarf.js';
import { brushInTheHands } from './people/brush-in-the-hands.js';
import { POSES } from './people/curling-poses.js';
import { winterFilm } from './camera/winter-light-film.js';
import { setTheShade } from './sun-and-shade/shade-in-the-shaders.js';

const ask = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer();
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#b9d3e4');
const sun = new THREE.DirectionalLight('#ffdca6', 6);
sun.position.set(-6, 5, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
scene.add(sun, new THREE.HemisphereLight('#a9cff2', '#dfe9f2', 2.6));
setTheShade({ towardsX: 1, towardsY: 0, slope: 0.3 }, []);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#dbe7ee' }));
floor.receiveShadow = true;
scene.add(floor);
const list = (ask.get('kinds') ?? 'otter,badger,puffin,highland cow,seal,fox,hare,hedgehog,owl').split(',');
const pose = ask.get('pose');
const faces = ['shout', 'grit', 'smile', 'groan'];
const turns = (ask.get('turns') ?? '0').split(',').map(Number);
const started = performance.now();
turns.forEach((turn, row) => list.forEach((name, i) => {
  const side = name === 'otter' ? 'red' : 'gold';
  const one = animalInHatAndScarf(name, side);
  one.root.position.set((i - (list.length - 1) / 2) * Number(ask.get('gap') ?? 0.95), 0, -row * 1.6);
  one.root.rotation.y = turn * Math.PI / 180;
  one.face(ask.get('face') ?? faces[i % 4]);
  if (pose) {
    const p = POSES[pose](0.3);
    one.pose(p);
    if (p.brush) { const b = brushInTheHands(side); b.userData.hold(p.brush); one.root.add(b); }
  }
  scene.add(one.root);
}));
console.log(`built in ${Math.round(performance.now() - started)} ms`);
document.title = `built in ${Math.round(performance.now() - started)} ms`;
const camera = new THREE.PerspectiveCamera(Number(ask.get('fov') ?? 30), innerWidth / innerHeight, 0.1, 100);
const high = Number(ask.get('high') ?? 2.2);
camera.position.set(0, high, Number(ask.get('far') ?? 8.6));
camera.lookAt(0, Number(ask.get('aim') ?? 0.72), -(turns.length - 1) * 0.8);
winterFilm(renderer, innerWidth, innerHeight).render(scene, camera);
window.shotReady = true;
