// Behind the title a game goes on: a stone is always on its way, the sweepers always sweep, and the shade moves.
import { newMatch, situationOf, letGo, runOneStep, afterTheStone, layOutTheStones, hourNow } from '../match/whole-match.js';
import { broomAndWeight } from '../skips/broom-and-weight-for-a-call.js';
import { rivalById } from '../skips/eight-rival-skips.js';
import { lochById } from '../lochs/twelve-lochs.js';
import { STEP } from '../rules/stone-rests-where-friction-stops-it.js';
import { PLACES } from '../camera/where-the-camera-stands.js';

const STEADY = { weight: 0.002, line: 0.03, frost: 0.01 };
const SPOTS = [[0.4, -3], [-0.6, -0.4], [0.9, 0.5], [-0.1, 0.4], [-1.1, 0.9], [0.5, -0.9], [-0.9, -2.7], [0.1, -0.2]];

export function aGameOnTheTitle(show) {
  const match = newMatch({ loch: lochById('tower'), ends: 8, seed: 21, hammer: 'gold' });
  match.end = 5;
  show.begin(match, rivalById('bracken'));
  let run = null;
  let time = 0;
  let steps = 0;
  let thrown = null;
  const throwNext = () => {
    const [x, y] = SPOTS[match.stonesPlayed % SPOTS.length];
    thrown = broomAndWeight({ kind: 'draw', x, y, turn: match.stonesPlayed % 4 < 2 ? 1 : -1, swept: true }, situationOf(match));
    run = letGo(match, thrown, STEADY);
  };
  const step = () => {
    run.wantsBrushes = run.stone.y > -23 && run.stone.y < 0.4;
    if (runOneStep(match)) return;
    if (!afterTheStone(match)) layOutTheStones(match);
    throwNext();
  };
  throwNext();
  while (match.stonesPlayed < 6) step();
  while (run.stone.y < -13) step();
  return {
    match,
    tick(dt, stage, walk) {
      time += dt;
      for (steps += dt / STEP; steps >= 1; steps--) step();
      show.frame({ side: run.side, broom: thrown.broom, stone: run.stone, sweeping: match.sweepers[run.side].working, offset: 0, brushes: 2, phase: 'running', time, seconds: run.seconds, skipAt: [1.75, -1.5, -2.6], otherSkipAt: [-1.95, -0.9] }, hourNow(match));
      show.life.breath.move(dt);
      walk.walk(PLACES.title(run.stone, time), dt, 1);
      stage.focus.set(0, 0, 4);
      stage.draw();
    },
  };
}
