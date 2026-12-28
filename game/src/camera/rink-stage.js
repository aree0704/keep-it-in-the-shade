// The stage: one sun, one loch, one camera. It draws what the match says and decides nothing itself.
import * as THREE from 'three';
import { iceSurface } from '../ice/ice-surface.js';
import { iceMirror } from '../ice/bank-in-the-ice-mirror.js';
import { winterFilm } from './winter-light-film.js';
import { winterSky, reflectTheSky } from '../bank/winter-sky.js';
import { snowyLand } from '../bank/lie-of-the-land.js';
import { pinesAndTower, plantPines } from '../bank/pines-and-tower.js';
import { setTheShade } from '../sun-and-shade/shade-in-the-shaders.js';
import { graniteStone } from '../stones/granite-stone.js';

export function rinkStage(canvas, ice) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1.6, 0.15, 420);
  const sunLight = new THREE.DirectionalLight('#ffd9a0', 6.6);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(3072, 3072);
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.012;
  sunLight.shadow.radius = 2.2;
  const skyLight = new THREE.HemisphereLight('#9dcaf5', '#dcebf5', 2.5);
  scene.add(sunLight, sunLight.target, skyLight);
  const sky = winterSky();
  scene.add(sky.dome, snowyLand());
  const surface = iceSurface(ice);
  scene.add(surface.mesh);
  const mirror = iceMirror();
  const film = winterFilm(renderer, 2, 2);
  const stones = new Map();
  let bank = null;
  let environment = null;
  const focus = new THREE.Vector3(0, 0, 0);

  const stage = {
    renderer, scene, camera, surface, film, focus, sunLight, skyLight, sky, footprints: [], reach: 9,
    resize(width, height, detail = 1) {
      renderer.setPixelRatio(1);
      renderer.setSize(Math.round(width * detail), Math.round(height * detail), false);
      film.resize(Math.round(width * detail), Math.round(height * detail));
      mirror.resize(Math.round(width * detail), Math.round(height * detail));
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },
    setLoch(loch) {
      if (bank) scene.remove(bank);
      bank = pinesAndTower(loch.casters);
      bank.add(...farWoods(loch));
      scene.add(bank);
      stage.loch = loch;
    },
    setSun(sun) {
      setTheShade(sun, stage.loch.casters);
      const flat = Math.hypot(1, sun.slope);
      stage.sunWay = new THREE.Vector3(sun.towardsX / flat, sun.slope / flat, -sun.towardsY / flat);
      const low = Math.min(1, Math.max(0, (0.235 - sun.altitude) / 0.17));
      sunLight.color.set('#ffe0b0').lerp(new THREE.Color('#ffb45e'), low);
      sunLight.intensity = 6.8 - low * 0.9;
      skyLight.color.set('#9dcaf5').lerp(new THREE.Color('#93b4ea'), low);
      sky.uniforms.sunAt.value.copy(stage.sunWay);
      const wasLow = sky.uniforms.low.value;
      sky.uniforms.low.value = low;
      if (!environment || Math.abs(low - wasLow) > 0.08) {
        environment?.dispose();
        environment = reflectTheSky(renderer, scene, sky);
        scene.environmentIntensity = 0.45;
      }
    },
    showStones(list) {
      stage.footprints.length = 0;
      for (const s of list) {
        let mesh = stones.get(s.id);
        if (!mesh) { mesh = graniteStone(s.side); stones.set(s.id, mesh); scene.add(mesh); }
        mesh.visible = s.inPlay;
        if (!s.inPlay) continue;
        mesh.position.set(s.x, 0.001, -s.y);
        mesh.rotation.y = -s.angle;
        stage.footprints.push({ x: s.x, y: s.y, radius: 0.15, dark: 0.55 });
      }
    },
    draw() {
      surface.setFootprints(stage.footprints);
      sunLight.target.position.copy(focus);
      sunLight.position.copy(focus).addScaledVector(stage.sunWay, 30);
      const c = sunLight.shadow.camera;
      if (c.right !== stage.reach) { Object.assign(c, { left: -stage.reach, right: stage.reach, top: stage.reach, bottom: -stage.reach, near: 1, far: 70 }); c.updateProjectionMatrix(); }
      sunLight.updateMatrixWorld();
      sunLight.target.updateMatrixWorld();
      sky.dome.position.copy(camera.position);
      mirror.render(renderer, scene, camera, surface);
      film.render(scene, camera);
    },
  };
  return stage;
}

// Woods that throw no shade on the sheet: a dark band on the slopes behind both banks and beyond the ends.
function farWoods(loch) {
  const places = [];
  const sunny = Math.sign(loch.casters.reduce((sum, c) => sum + c.x, 0)) || 1;
  for (let i = 0; i < 120; i++) {
    const a = Math.sin(i * 78.233) * 43758.5453;
    const b = Math.sin(i * 12.9898 + 4) * 24634.6345;
    const u = a - Math.floor(a);
    const v = b - Math.floor(b);
    const x = -sunny * (17 + u * 26);
    places.push({ x, y: -75 + v * 105, radius: 2.2 + u * 1.3, height: 11 + v * 8 });
  }
  for (let i = 0; i < 90; i++) {
    const a = Math.sin(i * 39.425 + 2) * 15731.743;
    const b = Math.sin(i * 91.17) * 78913.21;
    const u = a - Math.floor(a);
    const v = b - Math.floor(b);
    const end = i % 2 ? 1 : -1;
    places.push({ x: (u - 0.5) * 120, y: end > 0 ? 46 + v * 26 : -84 - v * 26, radius: 2.4 + v, height: 10 + u * 9 });
  }
  return plantPines(places);
}
