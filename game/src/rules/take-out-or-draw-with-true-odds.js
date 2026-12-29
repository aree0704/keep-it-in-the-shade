// Names the risk of a called shot from its own trials: the same throw, played again and again with the hand's true error.
import { scoreTheEnd } from './score-the-end-nearest-stones-count.js';

export function trueOdds(call, thrown, situation, hand, playOnce, luck, trials = 100) {
  let made = 0;
  let swept = 0;
  // How often the thrower's side lies one, two, three or more when the stones have come to rest: what the shot is worth.
  const lies = [trials, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < trials; i++) {
    const attempt = {
      ...thrown,
      speed: thrown.speed * (1 + luck.bell() * hand.weight),
      lineError: luck.bell() * hand.line,
      luck: luck.bell() * hand.frost,
    };
    const after = playOnce(situation, attempt, 0);
    for (let n = pointsLying(after.stones, situation.side); n > 0; n--) lies[n]++;
    if (didItWork(call, situation, after)) { made++; swept++; continue; }
    if (didItWork(call, situation, playOnce(situation, attempt, 0.6))) swept++;
  }
  return { made, swept, trials, lies, says: WHAT_COUNTS[call.kind] };
}

export function pointsLying(stones, side) {
  const count = scoreTheEnd(stones);
  return count.side === side ? count.points : 0;
}

export const WHAT_COUNTS = {
  draw: 'stop in the rings', guard: 'stand as a guard', freeze: 'lie against the stone',
  tap: 'tap the stone back', hit: 'take the stone out', peel: 'peel the stone away', through: 'leave the house clean',
};

export function didItWork(call, before, after) {
  const s = after.thrown;
  if (after.ruleBroken) return false;
  const near = Math.hypot(s.x - call.x, s.y - call.y);
  if (call.kind === 'draw') return s.inPlay && Math.hypot(s.x, s.y) <= 1.975 && near < 1.1;
  if (call.kind === 'guard') return s.inPlay && s.y > -6.2 && s.y < -1.9 && Math.abs(s.x - call.x) < 0.5;
  const target = call.target && after.stones.find((o) => o.id === call.target);
  if (call.kind === 'freeze') return s.inPlay && !!target?.inPlay && Math.hypot(s.x - target.x, s.y - target.y) < 0.55;
  if (call.kind === 'tap') {
    const was = before.stones.find((o) => o.id === call.target);
    return !!target?.inPlay && target.y > was.y + 0.25 && Math.hypot(target.x, target.y) < 1.975;
  }
  if (call.kind === 'hit' || call.kind === 'peel') return !!target && !target.inPlay;
  return !s.inPlay;
}
