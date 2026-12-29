// The computer's sweepers watch the running stone: they brush when it comes up short, or when the skip wants a lane.
import { slideAlone } from './play-it-in-the-head.js';
import { STOPPING } from './broom-and-weight-for-a-call.js';

export function sweepersJudge(stone, call, ice, skip) {
  if (stone.y < -23 || stone.y > 1) return false;
  if (STOPPING.has(call.kind)) {
    const rest = slideAlone(stone, ice, { dt: 1 / 12 });
    if (call.swept) return rest.y < call.y + 0.1 || stone.y < -9;
    // A skip that spares the brushes lets a stone come up a little short before it calls for them.
    return rest.y < call.y - (call.kind === 'guard' ? 0.5 : 0.18) - (skip.sparesTheBrushes ?? 0);
  }
  if (call.kind === 'through') return false;
  if (stone.y > call.y) return false;
  const at = slideAlone(stone, ice, { dt: 1 / 12, untilY: call.y });
  const early = (at.x - call.x) * call.turn;
  return early > 0.05 && skip.taste.hits > 0;
}
