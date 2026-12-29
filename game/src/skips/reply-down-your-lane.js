// The danger of a good lane: how often would the rival's next stone, thrown down it, take out your best stone?
import { broomAndWeight } from './broom-and-weight-for-a-call.js';
import { playInTheHead } from './play-it-in-the-head.js';
import { polishAt } from '../rules/brush-trail-polishes-a-lane.js';
import { trueOdds } from '../rules/take-out-or-draw-with-true-odds.js';
import { diceOfTheDay } from './dice-of-the-day.js';

// `stones` is the ice as it would lie before the reply: with a guard on the lane, or without one.
export function rivalsReplyDownTheLane(situation, stones, hand, seed, { trials = 100, turns = [1, -1] } = {}) {
  const mine = situation.side;
  const rival = mine === 'red' ? 'gold' : 'red';
  const target = stones.filter((s) => s.inPlay && s.side === mine && Math.hypot(s.x, s.y) < 1.98)
    .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0];
  if (!target) return null;
  const next = { ...situation, side: rival, stones, stonesPlayed: situation.stonesPlayed + 1 };
  let best = null;
  for (const turn of turns) for (const thick of [-0.08, 0, 0.08]) {
    const call = { kind: 'hit', x: target.x + thick, y: target.y - 0.27, turn, target: target.id };
    const thrown = broomAndWeight(call, next);
    const odds = trueOdds(call, thrown, next, hand, (s, a, sweep) => playInTheHead(s, a, { sweep, dt: 1 / 24 }), diceOfTheDay(seed * 31 + 7), trials);
    if (!best || odds.made > best.made) best = { ...odds, call, thrown, target };
  }
  best.path = playInTheHead(next, best.thrown, { dt: 1 / 30, keepPath: true }).path;
  best.onLane = metresOnTheLane(situation.ice, best.path);
  return best;
}

// How much of a way runs on glass: that is what makes the reply "down your lane".
export function metresOnTheLane(ice, path, glassFrom = 0.4) {
  let metres = 0;
  for (let i = 1; i < path.length; i++) {
    if (polishAt(ice, path[i][0], path[i][1]) >= glassFrom) metres += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  }
  return metres;
}
