// A quick end: twelve stones of a late end are already played by two skips, the last four are thrown now, and yours is the hammer.
import { afterTheStone, letGo, newMatch, runOneStep, situationOf } from './whole-match.js';
import { planTheShot } from '../rules/skip-plans-the-end-around-the-shade.js';
import { sweepersJudge } from '../skips/when-the-sweepers-sweep.js';

export function theLastFourStones({ loch, seed, rival }) {
  const match = newMatch({ loch, ends: 8, seed, hammer: 'red' });
  match.end = 6;
  match.score = { red: 3, gold: 3 };
  match.card = [
    { end: 1, side: 'red', points: 1 }, { end: 2, side: 'gold', points: 2 }, { end: 3, side: 'red', points: 2 },
    { end: 4, side: null, points: 0 }, { end: 5, side: 'gold', points: 1 },
  ];
  const skip = { ...rival, trials: 4, quick: true };
  while (match.stonesPlayed < 12) playOneStone(match, skip);
  return match;
}

export function playOneStone(match, skip) {
  const plans = planTheShot(situationOf(match), skip, match.dice);
  let step = plans.next();
  while (!step.done) step = plans.next();
  const run = letGo(match, step.value.thrown, skip.hand);
  let n = 0;
  do { if (n++ % 24 === 0) run.wantsBrushes = sweepersJudge(run.stone, step.value.call, match.ice, skip); } while (runOneStep(match));
  return afterTheStone(match);
}
