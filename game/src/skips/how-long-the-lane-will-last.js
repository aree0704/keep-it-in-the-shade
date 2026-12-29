// Before you sweep: how many metres of the lane along this path will still lie in the shade at the hammer stone, and at the next end?
import { shadeAtEnd } from '../rules/where-the-shade-will-be-next-end.js';

const BRUSHES_FROM = -22;
const RINGS = -0.5;

export function howLongTheLaneWillLast(path, day, end) {
  const atTheHammer = shadeAtEnd(day, end, 15);
  const atTheNextEnd = end < day.ends ? shadeAtEnd(day, end + 1) : null;
  const lane = { metres: 0, tillTheHammer: 0, tillTheNextEnd: 0 };
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i];
    if (y < BRUSHES_FROM || y > RINGS) continue;
    const step = Math.hypot(x - path[i - 1][0], y - path[i - 1][1]);
    lane.metres += step;
    if (atTheHammer.sunAt(x, y) >= 0.5) continue;
    lane.tillTheHammer += step;
    if (atTheNextEnd && atTheNextEnd.sunAt(x, y) < 0.5) lane.tillTheNextEnd += step;
  }
  return lane;
}

// The same in words; `hammer` says whose last stone it is, and there is nothing to say about a lane too short to matter.
export function laneInWords(lane, { hammer, isTheHammer, nextEnd }) {
  if (lane.metres < 8) return '';
  const metres = lane.metres.toFixed(0);
  const next = nextEnd ? `<b>${lane.tillTheNextEnd.toFixed(0)}\u00a0m</b> into end ${nextEnd}` : '';
  if (isTheHammer) return next && `Swept, this lane keeps ${next}.`;
  if (lane.tillTheHammer < 1) return `Swept, the sun takes <b>all</b> of this lane before ${hammer} hammer.`;
  return `Swept, <b>${lane.tillTheHammer.toFixed(0)}</b> of ${metres}\u00a0m last until ${hammer} hammer${next ? `, ${next}` : ''}.`;
}
