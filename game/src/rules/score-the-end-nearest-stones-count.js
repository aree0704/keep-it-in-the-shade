// Counts an end: one side scores, one point for each stone nearer the tee than the rival's best, if it touches the house.
import { touchesTheHouse } from './sheet-house-and-hog-lines.js';

export function scoreTheEnd(stones) {
  const inHouse = stones
    .filter((s) => s.inPlay && touchesTheHouse(s))
    .map((s) => ({ stone: s, distance: Math.hypot(s.x, s.y) }))
    .sort((a, b) => a.distance - b.distance);
  if (inHouse.length === 0) return { side: null, points: 0, counting: [], order: inHouse };
  const side = inHouse[0].stone.side;
  const rivalBest = inHouse.find((s) => s.stone.side !== side);
  const counting = inHouse.filter((s) => s.stone.side === side && (!rivalBest || s.distance < rivalBest.distance));
  return { side, points: counting.length, counting: counting.map((s) => s.stone), order: inHouse };
}

// The two stones the measuring stick is laid over: the last that counts and the rival's best.
export function closestCall(result) {
  const last = result.order.filter((s) => s.stone.side === result.side)[result.points - 1];
  const rival = result.order.find((s) => s.stone.side !== result.side);
  return last && rival ? { counts: last, doesNot: rival, by: rival.distance - last.distance } : null;
}
