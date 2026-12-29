// Looks one stone ahead: how often would the rival's next stone take out your best one, and how much of its way is your own lane?
import { broomAndWeight } from './broom-and-weight-for-a-call.js';
import { playInTheHead } from './play-it-in-the-head.js';
import { polishAt } from '../rules/brush-trail-polishes-a-lane.js';
import { trueOdds } from '../rules/take-out-or-draw-with-true-odds.js';
import { diceOfTheDay } from './dice-of-the-day.js';

// `stones` is the ice as it would lie before the reply: with a guard on the lane, or without one.
export function rivalsReplyDownTheLane(situation, stones, hand, seed, options) {
  const thinking = thinkOfTheReply(situation, stones, hand, seed, options);
  let step = thinking.next();
  while (!step.done) step = thinking.next();
  return step.value;
}

// The same thought in small steps of `atOnce` trials, for a game that must not stand still meanwhile.
export function* thinkOfTheReply(situation, stones, hand, seed, { trials = 100, turns = [1, -1], thick = [-0.08, 0, 0.08], whose = null, atOnce = 25 } = {}) {
  const target = bestStoneOf(stones, situation.side);
  if (!target) return null;
  const next = { ...situation, side: situation.side === 'red' ? 'gold' : 'red', stones, stonesPlayed: situation.stonesPlayed + 1 };
  let best = null;
  for (const turn of turns) for (const off of thick) {
    const call = { kind: 'hit', x: target.x + off, y: target.y - 0.27, turn, target: target.id };
    const thrown = broomAndWeight(call, next);
    const dice = diceOfTheDay(seed * 31 + 7);
    const odds = { made: 0, trials: 0 };
    while (odds.trials < trials) {
      const part = trueOdds(call, thrown, next, hand, (s, a, sweep) => playInTheHead(s, a, { sweep, dt: 1 / 24 }), dice, Math.min(atOnce, trials - odds.trials));
      odds.made += part.made;
      odds.trials += part.trials;
      yield;
    }
    if (!best || odds.made > best.made) best = { ...odds, call, thrown, target };
  }
  best.path = playInTheHead(next, best.thrown, { dt: 1 / 30, keepPath: true }).path;
  best.onLane = metresOnTheLane(situation.ice, best.path, 0.4, whose);
  return best;
}

// The stone of a side that lies shot: nearest to the tee of all stones in the rings. Nothing, if the rival lies shot.
export function bestStoneOf(stones, side) {
  const nearest = stones.filter((s) => s.inPlay && Math.hypot(s.x, s.y) < 1.98).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0];
  return nearest?.side === side ? nearest : null;
}

// How much of a way runs on glass: that is what makes the reply "down your lane".
export function metresOnTheLane(ice, path, glassFrom = 0.4, whose = null) {
  let metres = 0;
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i];
    if (polishAt(ice, x, y) < glassFrom || (whose && !whose(x, y))) continue;
    metres += Math.hypot(x - path[i - 1][0], y - path[i - 1][1]);
  }
  return metres;
}
