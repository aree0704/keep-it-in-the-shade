// ?shot=<name>&seed=<n>: a scripted player plays the real game to one fixed step, the stage draws it, and the page says it is ready.
import { rinkStage } from '../camera/rink-stage.js';
import { showTheMatch } from '../play/show-the-match.js';
import { trueCounts } from '../screens/true-counts.js';
import { coverShot } from './cover-sweeping-the-hammer-stone.js';
import { planShot } from './plan-from-straight-above.js';
import { knockShot } from './knock-in-the-late-sun.js';
import { countShot } from './count-the-end.js';

const SHOTS = { cover: coverShot, plan: planShot, knock: knockShot, count: countShot };

export async function takeTheShot(name, asked) {
  const seed = Number(asked.get('seed') ?? 1);
  const script = SHOTS[name] ?? coverShot;
  const times = { loaded: performance.now() };
  const scene = script.play(seed, asked);
  times.played = performance.now();
  const stage = rinkStage(document.getElementById('rink'), scene.match.ice);
  stage.resize(innerWidth, innerHeight);
  const show = showTheMatch(stage);
  show.begin(scene.match, scene.rival);
  times.built = performance.now();
  const [ex, eh, ey, lx, lh, ly, lens] = asked.has('cam') ? asked.get('cam').split(',').map(Number) : scene.camera;
  stage.camera.position.set(ex, eh, -ey);
  stage.camera.up.set(...(scene.up ?? [0, 1, 0]));
  stage.camera.fov = lens;
  stage.camera.lookAt(lx, lh, -ly);
  stage.camera.updateProjectionMatrix();
  stage.camera.updateMatrixWorld();
  if (scene.nextShade !== false) show.nextShade();
  show.panelsVisible(scene.panels ?? { board: true, gauge: true, map: true });
  show.panels.board.short = Boolean(scene.shortBoard);
  show.frame(scene.view, scene.hour, scene.newest ?? 0);
  scene.dress({ stage, show, asked });
  show.life.breath.setHeight(innerHeight);
  show.life.breath.move(0);
  stage.focus.set(...(scene.focus ?? [0, 0, 1.5]));
  stage.reach = scene.reach ?? 8.5;
  document.body.classList.add(name);
  if (scene.look) document.body.classList.add(scene.look);
  const help = document.getElementById('help-line');
  help.hidden = !scene.help;
  help.innerHTML = scene.help ?? '';
  const hook = document.getElementById('hook');
  hook.hidden = !scene.hook;
  hook.innerHTML = scene.hook ?? '';
  const counts = document.getElementById('true-counts');
  counts.hidden = !scene.counts;
  counts.innerHTML = scene.counts ? trueCounts() : '';
  if (asked.has('mirror')) stage.surface.uniforms.mirrorStrength.value = Number(asked.get('mirror'));
  times.dressed = performance.now();
  const { info } = stage.renderer;
  info.autoReset = false;
  // The first frame makes the shadows that the mirror of the second one needs.
  stage.draw();
  info.reset();
  stage.draw();
  const triangles = info.render.triangles;
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  times.drawn = performance.now();
  window.shotTimes = Object.entries(times).map(([step, at]) => `${step} ${(at / 1000).toFixed(1)}`).join(', ') + `; ${(triangles / 1e6).toFixed(2)} million triangles in all passes, ${(stage.inView / 1e6).toFixed(2)} in view`;
  window.shotStage = stage;
  window.shotReady = true;
}
