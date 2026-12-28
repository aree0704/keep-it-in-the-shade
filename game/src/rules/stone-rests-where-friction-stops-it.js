// Plays one delivery to rest, step by step: slide on the ice under each stone, knock, leave the sheet, stop.
export function playUntilAllRest(world, physics, onStep, dt = STEP) {
  const longest = 60 / dt;
  let steps = 0;
  while (steps < longest && stepTheStones(world, physics, dt)) {
    steps++;
    onStep?.(world, steps);
  }
  takeOffWhatIsShort(world);
  return steps * dt;
}

export const STEP = 1 / 60;

// world: { stones, polishAt(x, y), sweptFor(stone) }. The same step runs the drawn game, the odds and the computer skips.
export function stepTheStones(world, { slide, knock }, dt = STEP) {
  const stones = world.stones;
  let moving = false;
  for (const s of stones) {
    if (!s.inPlay || (s.vx === 0 && s.vy === 0)) continue;
    const swept = world.sweptFor ? world.sweptFor(s) : 0;
    slide(s, world.polishAt(s.x, s.y), dt, swept);
    if (Math.abs(s.x) > EDGE.side || s.y > EDGE.back) { s.inPlay = false; s.out = true; s.vx = s.vy = 0; world.onOut?.(s); }
    moving = true;
  }
  if (!moving) return false;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.inPlay) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.inPlay || (a.vx === 0 && a.vy === 0 && b.vx === 0 && b.vy === 0)) continue;
      const dy = a.y - b.y;
      if (dy > 0.29 || dy < -0.29) continue;
      const force = knock(a, b, dt);
      if (force > 0) world.onKnock?.(a, b, force);
    }
  }
  return true;
}

export const EDGE = { side: 2.5 - 0.145, back: 1.83 + 0.145, hog: -6.4 };

// A stone that did not wholly cross the hog line is taken off when all is still.
export function takeOffWhatIsShort(world) {
  for (const s of world.stones) {
    if (s.inPlay && s.y - 0.145 < EDGE.hog) { s.inPlay = false; s.out = true; s.short = true; world.onOut?.(s); }
  }
}
