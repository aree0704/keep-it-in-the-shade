// The scripted player: the same match, the same throws, the same brushes as in play, with a steady hand and a written plan.
import { afterTheStone, countTheEnd, goToTheNextEnd, letGo, newMatch, runOneStep, sideToThrow, situationOf } from '../match/whole-match.js';
import { broomAndWeight } from '../skips/broom-and-weight-for-a-call.js';
import { sweepersJudge } from '../skips/when-the-sweepers-sweep.js';
import { planTheShot } from '../rules/skip-plans-the-end-around-the-shade.js';
import { handThatShakes } from '../skips/eight-rival-skips.js';

const STEADY = { weight: 0, line: 0, frost: 0 };
const QUICK = { taste: { guards: 1, draws: 1, hits: 1.2 }, lanes: 0, trials: 4, quick: true, hand: handThatShakes(0.7) };

export function matchAtEnd({ loch, ends, seed, hammer, end }) {
  const match = newMatch({ loch, ends, seed, hammer });
  while (match.end < end) {
    const plans = planTheShot(situationOf(match), QUICK, match.dice);
    let step = plans.next();
    while (!step.done) step = plans.next();
    const run = letGo(match, step.value.thrown, QUICK.hand);
    let n = 0;
    do { if (n++ % 24 === 0) run.wantsBrushes = sweepersJudge(run.stone, step.value.call, match.ice, QUICK); } while (runOneStep(match));
    if (!afterTheStone(match)) { countTheEnd(match); goToTheNextEnd(match); }
  }
  return match;
}

// Plays one call. `until(run)` stops the clock in the middle; `brush: [from, to]` says where the sweepers work.
export function playCall(match, call, { until = null, brush = null, offset = 0, throwNow = null } = {}) {
  const thrown = throwNow ?? broomAndWeight(call, situationOf(match));
  const run = letGo(match, thrown, STEADY);
  run.stone.releasedX = run.stone.x;
  const sweepers = match.sweepers[run.side];
  sweepers.offset = offset;
  let n = 0;
  let going = true;
  while (going && !until?.(run)) {
    if (n++ % 24 === 0 || brush) run.wantsBrushes = brush ? run.stone.y > brush[0] && run.stone.y < brush[1] : false;
    going = runOneStep(match);
  }
  if (!going && !until) afterTheStone(match);
  return { thrown, run };
}

export function playList(match, calls) {
  for (const { skip = 0, ...call } of calls) {
    match.stonesPlayed += skip;
    playCall(match, call, { brush: call.brush });
  }
}

export { sideToThrow };
