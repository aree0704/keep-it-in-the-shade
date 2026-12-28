// Two granite stones meet: nearly all the speed along the line of centres passes on, a little is lost, a little becomes turn.
export function knockStones(a, b, dt = 0) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const gap = dx * dx + dy * dy;
  if (gap >= KNOCK.reach * KNOCK.reach || gap === 0) return 0;
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const back = dt > 0 ? timeSinceTouch(dx, dy, rvx, rvy, dt) : 0;
  a.x -= a.vx * back; a.y -= a.vy * back;
  b.x -= b.vx * back; b.y -= b.vy * back;
  const nxRaw = b.x - a.x;
  const nyRaw = b.y - a.y;
  const distance = Math.hypot(nxRaw, nyRaw);
  const nx = nxRaw / distance;
  const ny = nyRaw / distance;
  const closing = -(rvx * nx + rvy * ny);
  if (closing > 0) {
    const push = closing * (1 + KNOCK.bounce) / 2;
    const rub = (rvx * -ny + rvy * nx) * KNOCK.rub;
    a.vx -= nx * push + ny * rub; a.vy -= ny * push - nx * rub;
    b.vx += nx * push + ny * rub; b.vy += ny * push - nx * rub;
    a.spin -= rub * 1.6; b.spin -= rub * 1.6;
  }
  a.x += a.vx * back; a.y += a.vy * back;
  b.x += b.vx * back; b.y += b.vy * back;
  partIfStillTouching(a, b);
  return Math.max(0, closing);
}

export const KNOCK = { bounce: 0.84, rub: 0.045, reach: 0.29 };

function timeSinceTouch(dx, dy, rvx, rvy, dt) {
  const speed2 = rvx * rvx + rvy * rvy;
  if (speed2 < 1e-9) return 0;
  const along = -(dx * rvx + dy * rvy);
  const inside = along * along - speed2 * (dx * dx + dy * dy - KNOCK.reach * KNOCK.reach);
  const t = (-along + Math.sqrt(Math.max(0, inside))) / speed2;
  return Math.min(dt, Math.max(0, t));
}

function partIfStillTouching(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy) || 1e-6;
  const overlap = KNOCK.reach - distance;
  if (overlap <= 0) return;
  const share = (overlap + 1e-5) / 2 / distance;
  a.x -= dx * share; a.y -= dy * share;
  b.x += dx * share; b.y += dy * share;
}
