// Says what a rival's call means for the lanes, so that you see it coming: it shuts one, opens one, lays one or rides yours.
import { standsOnALane } from './shut-the-lane-or-open-it.js';
import { staysShadedUntilTheHammer } from '../rules/where-the-shade-will-be-next-end.js';

// `whose(x, y)`: the side whose brushes made the lane there. `ridden`: metres of the way that run on your lane.
export function whyTheRivalCallsIt({ call, way = [] }, situation, { whose, ridden = 0 }) {
  if (call.kind === 'guard' && standsOnALane(situation.ice, call) >= 0.5) {
    return ownerNear(call, whose) === situation.side ? 'to guard <b>its own lane</b>' : 'to shut <b>your lane</b>';
  }
  if (call.kind === 'peel') {
    const guard = situation.stones.find((s) => s.id === call.target);
    if (guard && standsOnALane(situation.ice, guard) >= 0.5) return 'to open <b>the lane</b> behind it';
  }
  if (ridden > 4) return `<b>${ridden.toFixed(0)}\u00a0m</b> of it down <b>your lane</b>`;
  if (call.swept && way.length) {
    const kept = way.reduce((sum, [x, y]) => sum + staysShadedUntilTheHammer(situation.day, situation.end, x, y), 0) / way.length;
    if (kept > 0.6) return 'swept: <b>a lane the shade keeps</b> for the hammer';
    if (kept < 0.3) return 'swept, but <b>the sun takes that lane</b> before the hammer';
  }
  return '';
}

function ownerNear({ x, y }, whose) {
  for (const aside of [0, 0.1, -0.1, 0.2, -0.2]) if (whose(x + aside, y)) return whose(x + aside, y);
  return null;
}
