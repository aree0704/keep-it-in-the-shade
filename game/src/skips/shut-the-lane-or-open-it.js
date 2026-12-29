// A lane is a road for both sides: a stone standing on it shuts the road, and a peel opens it again.
import { polishAt } from '../rules/brush-trail-polishes-a-lane.js';

const GLASS = 0.35;

// The habits a skip takes along to the ice: what a shut road is worth to it, and what an open one.
export function playsTheRoads({ shuts = 0, opens = 0 }) {
  return {
    guardSpots: shuts ? lanesInFrontOfTheRings : null,
    worthOfTheRoad: (plan, stones, situation) => worthOfTheRoad(plan, stones, situation, { shuts, opens }),
  };
}

// The middle of every lane that crosses a line before the rings: where a guard would have to stand.
function lanesInFrontOfTheRings(ice, y = -3.4) {
  const middles = [];
  let from = null;
  for (let x = -1.7; x <= 1.75; x += 0.05) {
    const glass = polishAt(ice, x, y) > GLASS;
    if (glass && from === null) from = x;
    if (!glass && from !== null) {
      if (x - from > 0.14) middles.push((from + x - 0.05) / 2);
      from = null;
    }
  }
  return middles.slice(0, 3);
}

// From 0 to 1: how much of the ice just before and behind a standing stone is lane.
export function standsOnALane(ice, { x, y }) {
  if (y > -1.9 || y < -6.4) return 0;
  let glass = 0;
  for (let along = -1; along <= 1; along += 0.25) {
    if (Math.max(polishAt(ice, x - 0.08, y + along), polishAt(ice, x + 0.08, y + along)) > GLASS) glass++;
  }
  return glass / 9;
}

// A shut road is worth a stone when your own stone lies best behind it, and a little when the rival has the last stone.
function whatItProtects(stones, { side, hammer }) {
  const best = stones.filter((s) => s.inPlay && Math.hypot(s.x, s.y) < 1.98).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0];
  if (best) return best.side === side ? 1 : 0;
  return hammer === side ? 0 : 0.3;
}

// What it is worth to a skip to stand on a lane, or to knock a stone off one.
function worthOfTheRoad({ call }, stones, situation, skip) {
  if (call.kind === 'guard' && skip.shuts) {
    const guard = stones.find((s) => s.id === 'thrown');
    return guard?.inPlay ? skip.shuts * standsOnALane(situation.ice, guard) * whatItProtects(stones, situation) : 0;
  }
  if (call.kind === 'peel' && skip.opens) {
    const before = situation.stones.find((s) => s.id === call.target);
    const after = stones.find((s) => s.id === call.target);
    return before && !after?.inPlay ? skip.opens * standsOnALane(situation.ice, before) : 0;
  }
  return 0;
}
