// Solves a last-stone problem by trying every sensible call in the head, and says how sure and how rare the answer is.
import { situationOf } from '../match/whole-match.js';
import { scoreTheEnd } from '../rules/score-the-end-nearest-stones-count.js';
import { broomAndWeight, SWEPT_SHARE } from '../skips/broom-and-weight-for-a-call.js';
import { playInTheHead } from '../skips/play-it-in-the-head.js';
import { diceOfTheDay } from '../skips/dice-of-the-day.js';

export function solveTheLastStone(match) {
  const situation = situationOf(match);
  const answers = everyCall(match.stones).map((call) => {
    const thrown = broomAndWeight(call, situation);
    return { call, thrown, points: pointsFor(situation, thrown, call.swept ? SWEPT_SHARE : 0) };
  });
  const best = Math.max(...answers.map((a) => a.points));
  const good = answers.filter((a) => a.points === best);
  for (const a of good) a.sure = howSure(a, situation, best);
  good.sort((a, b) => b.sure - a.sure);
  return { best, answer: good[0], tried: answers.length, share: good.length / answers.length };
}

export function pointsFor(situation, thrown, sweep = 0) {
  const seen = playInTheHead(situation, thrown, { sweep, dt: 1 / 30 });
  const result = scoreTheEnd(seen.stones);
  return result.side === 'red' ? result.points : -result.points;
}

function howSure({ call, thrown }, situation, goal) {
  const dice = diceOfTheDay(99);
  let made = 0;
  for (let i = 0; i < 30; i++) {
    const attempt = { ...thrown, speed: thrown.speed * (1 + dice.bell() * 0.006), lineError: dice.bell() * 0.03, luck: dice.bell() * 0.012 };
    if (pointsFor(situation, attempt, call.swept ? SWEPT_SHARE : 0) >= goal) made++;
  }
  return made / 30;
}

function everyCall(stones) {
  const calls = [];
  for (const turn of [1, -1]) {
    for (let x = -1.5; x <= 1.51; x += 0.3) for (let y = -1.2; y <= 1.21; y += 0.4) calls.push({ kind: 'draw', x, y, turn });
    for (let x = -0.6; x <= 0.61; x += 0.3) calls.push({ kind: 'draw', x, y: 0, turn, swept: true });
    for (const s of stones) {
      if (!s.inPlay) continue;
      for (const off of [-0.2, -0.13, -0.06, 0, 0.06, 0.13, 0.2]) {
        const y = s.y - Math.sqrt(0.29 * 0.29 - off * off);
        for (const [kind, speed] of [['tap', 2.24], ['hit', 2.5], ['hit', 2.8], ['peel', 3.35]]) calls.push({ kind, speed, x: s.x + off, y, turn, target: s.id });
      }
    }
  }
  return calls;
}
