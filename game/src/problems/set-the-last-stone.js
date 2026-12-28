// Sets a last-stone problem on the ice: stones, guards, old lanes and an hour of the day, always the same for one number.
import { newMatch } from '../match/whole-match.js';
import { rivalById, RIVAL_SKIPS } from '../skips/eight-rival-skips.js';
import { LOCHS } from '../lochs/twelve-lochs.js';
import { diceOfTheDay } from '../skips/dice-of-the-day.js';
import { brushTheIce } from '../rules/brush-trail-polishes-a-lane.js';
import { letTheSunWork } from '../rules/sun-takes-the-lane-shade-keeps-it.js';
import { shadeAtEnd } from '../rules/where-the-shade-will-be-next-end.js';

export function setTheProblem({ seed, goal }) {
  const dice = diceOfTheDay(seed * 7919);
  const loch = LOCHS[seed % LOCHS.length];
  const match = newMatch({ loch, ends: 8, seed, hammer: 'red' });
  match.end = 3 + seed % 5;
  match.stonesPlayed = 15;
  const inHouse = 2 + Math.floor(dice.roll() * 3);
  const guards = 1 + Math.floor(dice.roll() * 3);
  let used = { red: 0, gold: 0 };
  const lay = (side, x, y) => {
    if (match.stones.some((s) => s.inPlay && Math.hypot(s.x - x, s.y - y) < 0.33) || used[side] > 6) return;
    Object.assign(match.stones.find((s) => s.side === side && s.number === used[side] + 1), { x, y, inPlay: true, angle: dice.roll() * 6 });
    used[side]++;
  };
  // The rival always lies nearest; the rest falls as it does in a real end.
  const a = dice.roll() * 6.28;
  lay('gold', Math.cos(a) * 0.5, Math.sin(a) * 0.45);
  for (let i = 0; i < inHouse; i++) lay(i % 2 ? 'gold' : 'red', (dice.roll() - 0.5) * 2.8, (dice.roll() - 0.45) * 2.6);
  for (let i = 0; i < guards; i++) lay(dice.roll() < 0.6 ? 'gold' : 'red', (dice.roll() - 0.5) * 1.9, -2.3 - dice.roll() * 2.6);
  const shade = shadeAtEnd(match.day, match.end);
  for (let i = 0; i < 2; i++) oldLane(match.ice, (dice.roll() - 0.5) * 2.4, (dice.roll() - 0.5) * 2, dice.roll() < 0.5 ? 1 : -1);
  letTheSunWork(match.ice, shade, 9);
  match.ice.fresh.fill(0);
  return { match, rival: RIVAL_SKIPS[seed % RIVAL_SKIPS.length] ?? rivalById('bracken'), humans: { red: true, gold: false }, goal };
}

function oldLane(ice, broom, end, turn) {
  for (let pass = 0; pass < 3; pass++) {
    for (let y = -23; y < -0.3; y += 0.04) {
      const late = Math.max(0, (y + 28) / 28);
      brushTheIce(ice, broom * (0.35 + 0.65 * late) + turn * 1.1 * late ** 3 + end * 0.1, y, 0.7);
    }
  }
}

export function isSolved(problem, count) {
  return count.side === 'red' && count.points >= problem.goal;
}
