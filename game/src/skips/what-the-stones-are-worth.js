// How good a lie is before the end is over: each stone counts by the chance that it survives the rival's stones still to come.
import { chanceToWin } from '../rules/blank-it-or-take-one.js';

export function worthOfTheStones(stones, side, view) {
  const expected = expectedPoints(stones, side, view);
  const { lead, endsLeft, hammerIsMine, myLeft, rivalLeft } = view;
  if (myLeft + rivalLeft === 0) {
    const points = Math.round(expected);
    return chanceToWin(lead + points, endsLeft - 1, points === 0 ? hammerIsMine : points < 0);
  }
  const plan = guardPlan(stones, side, view);
  const lean = expected + plan;
  const scores = Math.min(1, Math.abs(lean));
  const blank = chanceToWin(lead, endsLeft - 1, hammerIsMine);
  const scored = chanceToWin(lead + Math.sign(lean) * Math.max(1, Math.abs(lean)), endsLeft - 1, lean < 0);
  return blank * (1 - scores) + scored * scores;
}

function expectedPoints(stones, side, { myLeft, rivalLeft }) {
  const lying = [];
  for (const s of stones) {
    if (!s.inPlay) continue;
    const d = Math.hypot(s.x, s.y);
    if (d <= 1.975) lying.push({ d, mine: s.side === side, keeps: keeps(s, stones, s.side === side ? rivalLeft : myLeft) });
  }
  lying.sort((a, b) => a.d - b.d);
  let points = 0;
  let mineClear = 1;
  let theirsClear = 1;
  for (const s of lying) {
    if (s.mine) { points += s.keeps * theirsClear; mineClear *= 1 - s.keeps; } else { points -= s.keeps * mineClear; theirsClear *= 1 - s.keeps; }
  }
  return points;
}

// The chance that a stone in the house is still there at the end; a guard before it more than halves the danger.
function keeps(stone, stones, shotsAgainst) {
  if (shotsAgainst === 0) return 1;
  let open = 1;
  for (const g of stones) {
    if (!g.inPlay || g === stone || g.y > stone.y - 0.5) continue;
    const beside = Math.abs(g.x - stone.x);
    if (beside < 0.24) open = Math.min(open, 0.35); else if (beside < 0.42) open = Math.min(open, 0.7);
  }
  return Math.pow(1 - 0.44 * open, Math.min(3, shotsAgainst)) * (1 - 0.12 * Math.min(1, Math.hypot(stone.x, stone.y) / 1.9));
}

// Without the hammer the centre line is worth closing, with it the wings are worth guarding.
function guardPlan(stones, side, { hammerIsMine, myLeft, rivalLeft, taste }) {
  let plan = 0;
  const still = Math.min(1, (myLeft + rivalLeft) / 8);
  for (const s of stones) {
    if (!s.inPlay || s.y > -1.9 || s.y < -6.2) continue;
    const centre = Math.abs(s.x) < 0.55;
    const wing = Math.abs(s.x) > 0.7 && Math.abs(s.x) < 1.7;
    const good = hammerIsMine ? (wing ? 0.2 : centre ? -0.16 : 0) : (centre ? 0.22 : wing ? -0.1 : 0);
    plan += good * still * (taste?.guards ?? 1);
  }
  return Math.max(-0.5, Math.min(0.5, plan));
}
