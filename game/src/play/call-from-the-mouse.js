// Reads the skip's call from where the mouse points: a spot for guards and draws, the nearest stone for the rest.
export function callFromTheMouse(kind, turn, point, stones, side) {
  const x = Math.max(-2.2, Math.min(2.2, point.x));
  if (kind === 'draw') return { kind, turn, x, y: Math.max(-1.95, Math.min(1.7, point.y)) };
  if (kind === 'guard') return { kind, turn, x, y: Math.max(-5.9, Math.min(-2, point.y)) };
  const wanted = kind === 'tap' ? (s) => s.side === side : (s) => s.side !== side;
  const near = nearest(stones.filter((s) => s.inPlay && wanted(s)), point) ?? nearest(stones.filter((s) => s.inPlay), point);
  if (!near) return { kind: 'draw', turn, x, y: Math.max(-1.95, Math.min(1.7, point.y)) };
  if (kind === 'freeze') return { kind, turn, x: near.x, y: near.y - 0.31, target: near.id };
  const thin = Math.max(-0.2, Math.min(0.2, point.x - near.x));
  return { kind, turn, x: near.x + thin, y: near.y - Math.sqrt(Math.max(0.01, 0.29 * 0.29 - thin * thin)), target: near.id };
}

function nearest(stones, point) {
  let best = null;
  let least = Infinity;
  for (const s of stones) {
    const d = Math.hypot(s.x - point.x, s.y - point.y);
    if (d < least) { least = d; best = s; }
  }
  return best;
}

const NAMES = { draw: 'DRAW', guard: 'GUARD', freeze: 'FREEZE', tap: 'TAP', hit: 'HIT', peel: 'PEEL', through: 'THROW IT AWAY' };

export function nameOfCall(call) {
  if (!call) return '';
  if (call.kind === 'guard') return Math.abs(call.x) < 0.5 ? 'CENTRE GUARD' : 'CORNER GUARD';
  if (call.kind === 'draw') {
    const d = Math.hypot(call.x, call.y);
    return d < 0.35 ? 'DRAW TO THE BUTTON' : d < 0.8 ? 'DRAW TO THE FOUR-FOOT' : 'DRAW TO THE RINGS';
  }
  return NAMES[call.kind];
}
