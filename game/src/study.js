// Second study: the real stage, the real match and a scripted last stone, before any panel is laid over it.
import { rinkStage } from './camera/rink-stage.js';
import { twoCrews } from './people/two-crews-on-the-ice.js';
import { newMatch, letGo, runOneStep, situationOf, hourNow, afterTheStone } from './match/whole-match.js';
import { broomAndWeight } from './skips/broom-and-weight-for-a-call.js';
import { sweepersJudge } from './skips/when-the-sweepers-sweep.js';
import { lochById } from './lochs/twelve-lochs.js';

const ask = new URLSearchParams(location.search);
const num = (name, other) => Number(ask.get(name) ?? other);
const canvas = document.createElement('canvas');
canvas.style.cssText = 'width:100vw;height:100vh';
document.body.append(canvas);
const STEADY = { weight: 0, line: 0, frost: 0 };
const skip = { taste: { hits: 1 } };
const match = newMatch({ loch: lochById(ask.get('loch') ?? 'tower'), ends: 8, seed: 3, hammer: 'red' });
match.end = num('end', 6);
const play = (call, until = 9) => {
  const thrown = broomAndWeight(call, situationOf(match));
  const run = letGo(match, thrown, STEADY);
  let n = 0;
  do { if (n++ % 24 === 0) run.wantsBrushes = call.swept ? run.stone.y > -24 && run.stone.y < 1 : sweepersJudge(run.stone, call, match.ice, skip); } while (runOneStep(match) && run.stone.y < until);
  return { thrown, run };
};
const calls = [
  { kind: 'guard', x: 0.15, y: -3.1, turn: 1 }, { kind: 'draw', x: 0.9, y: -0.5, turn: -1 },
  { kind: 'draw', x: -0.45, y: 0.25, turn: 1 }, { kind: 'draw', x: -1.0, y: 0.7, turn: 1 },
  { kind: 'draw', x: 0.3, y: 0.75, turn: -1 }, { kind: 'guard', x: 1.25, y: -2.6, turn: -1, swept: true },
];
for (const c of calls) { play(c); afterTheStone(match); }
match.stonesPlayed = 15;
const last = { kind: 'draw', x: -0.1, y: -0.1, turn: -1, swept: true };
const { thrown, run } = play(last, num('at', -4.6));
const stage = rinkStage(canvas, match.ice);
stage.resize(innerWidth, innerHeight);
stage.setLoch(match.loch);
stage.setSun(match.day.sunAt(num('hour', hourNow(match))));
stage.surface.showPolish();
stage.showStones(match.stones);
const crews = twoCrews(stage.scene, ask.get('rival') ?? 'badger');
crews.stand({ side: 'red', broom: thrown.broom, stone: run.stone, sweeping: true, offset: 0, brushes: 2, phase: 'running', time: 0.4, seconds: 20, skipY: 2.9 });
stage.footprints.push(...crews.feet);
const cam = (ask.get('cam') ?? '-2.6,8.4,4.6,0.05,-1.75,36').split(',').map(Number);
stage.camera.position.set(cam[0], cam[1], -cam[2]);
stage.camera.lookAt(cam[3], 0, -cam[4]);
stage.camera.fov = cam[5];
stage.camera.updateProjectionMatrix();
stage.focus.set(0, 0, 2);
stage.draw();
console.log('hour', hourNow(match));
window.shotReady = true;
