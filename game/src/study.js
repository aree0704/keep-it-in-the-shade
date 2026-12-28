// A first study of the cover in plain shapes: three cameras, three looks of the ice.
import * as THREE from 'three';
import { iceSurface, ICE_LOOK } from './ice/ice-surface.js';
import { iceMirror } from './ice/bank-in-the-ice-mirror.js';
import { winterFilm } from './camera/winter-light-film.js';
import { brushTheIce, frostedSheet } from './rules/brush-trail-polishes-a-lane.js';
import { letTheSunWork } from './rules/sun-takes-the-lane-shade-keeps-it.js';
import { SHEET } from './rules/sheet-house-and-hog-lines.js';
import { sunOverTheLoch } from './sun-and-shade/sun-over-the-loch.js';
import { shadeOverTheSheet } from './sun-and-shade/shade-of-trees-and-tower.js';
import { litByTheSameSun, setTheShade } from './sun-and-shade/shade-in-the-shaders.js';

const ask = new URLSearchParams(location.search);
const cam = ask.get('cam') ?? 'a';
const looks = {
  frost: { ...ICE_LOOK },
  blue: { ...ICE_LOOK, frost: '#bfdcea', glassDeep: '#0b5a66', glassPale: '#2a9aa0' },
  warm: { ...ICE_LOOK, frost: '#fbf6ee', glassDeep: '#022a33', glassPale: '#0b5560' },
};
const lookName = ask.get('look') ?? 'frost';
const look = looks[lookName];
const sunStrength = lookName === 'warm' ? 9.5 : 7.5;
const sunColor = lookName === 'warm' ? '#ffc777' : '#ffdca6';
const shadeColor = lookName === 'warm' ? '#8fc0f4' : '#a9cff2';

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#9cc7e6');
const camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.3, 400);
const settings = {
  a: [[0, 8.6, -5.0], [0, 0, 1.75], 36],
  b: [[-2.6, 8.4, -4.6], [0.05, 0, 1.75], 36],
  c: [[0, 12, 1.0], [0, 0, 2.2], 30],
}[cam];
camera.position.set(...settings[0]);
camera.lookAt(...settings[1]);
camera.fov = settings[2];
camera.updateProjectionMatrix();

const loch = { heading: Number(ask.get('heading') ?? 120) };
const sun = sunOverTheLoch(Number(ask.get('hour') ?? 13), loch);
const casters = [];
const edge = Number(ask.get('edge') ?? -3);
for (let i = 0; i < 26; i++) casters.push({ x: 9 + (i % 3) * 2.2, y: edge - i * 1.5, radius: 2.3, height: 15 + (i * 7 % 5), shape: 0 });
casters.push({ x: 8.5, y: edge + 2.4, radius: 1.9, height: 13, shape: 1 });
setTheShade(sun, casters);
const shade = shadeOverTheSheet(sun, casters, SHEET);

const light = new THREE.DirectionalLight(sunColor, sunStrength);
light.position.set(sun.towardsX * 20, sun.slope * 20, -sun.towardsY * 20);
light.castShadow = true;
light.shadow.mapSize.set(2048, 2048);
Object.assign(light.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
scene.add(light, new THREE.HemisphereLight(shadeColor, '#dfe9f2', 3.3));

const ice = frostedSheet();
const lane = (points, passes) => {
  for (let p = 0; p < passes; p++) {
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.04);
      for (let k = 0; k < n; k++) brushTheIce(ice, x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, 0.6);
    }
  }
};
lane([[1.2, -30], [1.35, -14], [1.25, -4], [0.95, -0.4]], 3);
letTheSunWork(ice, shade, 2.6);
const curl = [];
for (let y = -30; y <= -3.6; y += 0.4) curl.push([-1.25 + 0.9 * Math.pow((y + 30) / 27, 3), y]);
lane(curl, 3);
const surface = iceSurface(ice, look);
surface.showPolish();
scene.add(surface.mesh);

const solid = (geometry, color, x, y, h = 0) => {
  const mesh = new THREE.Mesh(geometry, litByTheSameSun(new THREE.MeshStandardMaterial({ color, roughness: 0.6 })));
  mesh.position.set(x, h, -y);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
};
const feet = [];
const stone = (x, y, color) => {
  solid(new THREE.CylinderGeometry(0.145, 0.145, 0.12, 32), '#8a8f94', x, y, 0.06);
  solid(new THREE.CylinderGeometry(0.105, 0.115, 0.05, 32), color, x, y, 0.14);
  feet.push({ x, y, radius: 0.15, dark: 0.5 });
};
stone(-0.36, -3.4, '#d2232a');
[[0.35, 0.5], [-0.9, -0.3], [0.2, -2.6]].forEach(([x, y]) => stone(x, y, '#d2232a'));
[[-0.25, 0.1], [0.75, -0.7], [-0.55, -1.7], [1.3, 0.8]].forEach(([x, y]) => stone(x, y, '#f0b90b'));
for (const [x, y] of [[-0.95, -2.75], [0.3, -2.95]]) {
  solid(new THREE.CapsuleGeometry(0.24, 0.5, 8, 16), '#6b4a33', x, y - 0.35, 0.5);
  solid(new THREE.SphereGeometry(0.24, 20, 16), '#7b573d', x, y - 0.15, 1.0);
  solid(new THREE.SphereGeometry(0.2, 20, 16), '#d2232a', x, y - 0.25, 1.2);
  feet.push({ x, y: y - 0.35, radius: 0.28, dark: 0.45 });
}
for (const c of casters) solid(c.shape ? new THREE.CylinderGeometry(c.radius, c.radius, c.height, 20) : new THREE.ConeGeometry(c.radius, c.height, 10), c.shape ? '#a08c74' : '#24483a', c.x, c.y, c.height / 2).castShadow = false;
surface.setFootprints(feet);

const mirror = iceMirror(innerWidth / 2, innerHeight / 2);
const film = winterFilm(renderer, innerWidth, innerHeight);
mirror.render(renderer, scene, camera, surface);
film.render(scene, camera);
window.shotReady = true;
