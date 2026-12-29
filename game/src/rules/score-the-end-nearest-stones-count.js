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

// The two stones the measuring stick is laid over: the rival's best, and the last stone that beats it or the first that misses.
export function closestCall(result) {
  const own = result.order.filter((s) => s.stone.side === result.side);
  const rival = result.order.find((s) => s.stone.side !== result.side);
  const last = own[result.points - 1];
  const next = own[result.points];
  if (!last || !rival) return null;
  const by = rival.distance - last.distance;
  if (next && next.distance - rival.distance < by) return { near: rival, far: next, by: next.distance - rival.distance, missed: result.points + 1 };
  return { near: last, far: rival, by, missed: 0 };
}
