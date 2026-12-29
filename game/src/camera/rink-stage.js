// The stage: one sun, one loch, one camera. It draws what the match says and decides nothing itself.
import * as THREE from 'three';
import { iceSurface } from '../ice/ice-surface.js';
import { iceMirror } from '../ice/bank-in-the-ice-mirror.js';
import { winterFilm } from './winter-light-film.js';
import { winterSky, reflectTheSky } from '../bank/winter-sky.js';
import { snowyLand } from '../bank/lie-of-the-land.js';
import { farWoods, pinesAndTower } from '../bank/pines-and-tower.js';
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
  const skyLight = new THREE.HemisphereLight('#c9def2', '#efe9dd', 2.7);
  scene.add(sunLight, sunLight.target, skyLight);
  const sky = winterSky();
  const land = snowyLand();
  sky.dome.userData.farAway = 'sky';
  // The land runs on under the ice: seen from below it would hide the whole bank from the mirror.
  land.userData.notMirrored = true;
  scene.add(sky.dome, land);
  const surface = iceSurface(ice);
  scene.add(surface.mesh);
  const mirror = iceMirror();
  const film = winterFilm(renderer, 2, 2);
  const stones = new Map();
  let bank = null;
  let environment = null;
  const focus = new THREE.Vector3(0, 0, 0);

  const stage = {
    renderer, scene, camera, surface, mirror, film, focus, sunLight, skyLight, sky, footprints: [], reach: 9, curtain: false,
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
      bank.userData.farAway = 'woods';
      scene.add(bank);
      stage.loch = loch;
    },
    setSun(sun) {
      setTheShade(sun, stage.loch.casters);
      const flat = Math.hypot(1, sun.slope);
      stage.sunWay = new THREE.Vector3(sun.towardsX / flat, sun.slope / flat, -sun.towardsY / flat);
      const low = Math.min(1, Math.max(0, (0.235 - sun.altitude) / 0.12));
      sunLight.color.set('#ffe0b0').lerp(new THREE.Color('#ffab52'), low);
      sunLight.intensity = 6.8 - low * 0.9;
      skyLight.color.set('#c9def2').lerp(new THREE.Color('#b9cbee'), low);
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
      if (stage.curtain) return;
      surface.setFootprints(stage.footprints);
      sunLight.target.position.copy(focus);
      sunLight.position.copy(focus).addScaledVector(stage.sunWay, 30);
      const c = sunLight.shadow.camera;
      if (c.right !== stage.reach) { Object.assign(c, { left: -stage.reach, right: stage.reach, top: stage.reach, bottom: -stage.reach, near: 1, far: 70 }); c.updateProjectionMatrix(); }
      sunLight.updateMatrixWorld();
      sunLight.target.updateMatrixWorld();
      sky.dome.position.copy(camera.position);
      mirror.render(renderer, scene, camera, surface);
      const mirrored = renderer.info.render.triangles;
      film.render(scene, camera);
      stage.inView = renderer.info.render.triangles - (renderer.info.autoReset ? 0 : mirrored);
    },
  };
  return stage;
}
