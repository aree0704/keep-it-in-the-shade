// A stone slides on the ice under it: friction grows as it slows, so it curls most in its last metres.
export function slideTheStone(stone, polish, dt, swept = 0) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < SLIDE.restSpeed) return comeToRest(stone);
  // Brushes do most on wild frost; on a lane that is glass already they still warm it, half as much.
  const glass = polish + (1 - polish * 0.5) * swept;
  // Wild frost is never twice the same (stone.luck, a few parts in a hundred); a polished lane is always true.
  const frostToday = 1 + (stone.luck ?? 0) * Math.max(0, 1 - glass);
  const slowing = SLIDE.friction * frostToday / Math.sqrt(speed + 0.04) * (1 - SLIDE.laneSpares * glass);
  const next = speed - slowing * dt;
  if (next <= 0) return comeToRest(stone);
  const turn = Math.max(-1, Math.min(1, stone.spin / SLIDE.handle));
  // A quick stone hardly bends; a dying one hooks: the curl per metre grows as the cube of its speed falls.
  const bend = SLIDE.curl * turn / (speed * speed * speed + SLIDE.hook) * (1 - SLIDE.laneStraightens * glass);
  const angle = -bend * speed * dt;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  const beforeX = stone.vx;
  const beforeY = stone.vy;
  stone.vx = (ux * cos - uy * sin) * next;
  stone.vy = (ux * sin + uy * cos) * next;
  stone.x += (beforeX + stone.vx) / 2 * dt;
  stone.y += (beforeY + stone.vy) / 2 * dt;
  stone.angle += stone.spin * dt;
  stone.spin *= 1 - dt * SLIDE.spinFades / (speed + 0.5);
  return true;
}

export const SLIDE = {
  friction: 0.0842,
  laneSpares: 0.15,
  laneStraightens: 0.78,
  curl: 0.0162,
  hook: 0.1,
  handle: 0.75,
  spinFades: 0.012,
  restSpeed: 0.012,
};

function comeToRest(stone) {
  stone.vx = 0;
  stone.vy = 0;
  stone.spin = 0;
  return false;
}
