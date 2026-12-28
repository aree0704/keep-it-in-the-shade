// Two brushes ahead of a running stone: it goes farther and straighter now, and the lane they leave stays for the next stone.
export function sweepAhead(ice, stone, sweepers, wanted, dt, brush) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (!wanted || speed < 0.03 || sweepers.breath <= 0) {
    sweepers.breath = Math.min(1, sweepers.breath + dt * (wanted ? 0 : SWEEP.rests));
    sweepers.effect = 0;
    sweepers.working = false;
    return 0;
  }
  const brushes = sweepers.brushes;
  const effort = sweepers.breath > 0.25 ? 1 : 0.55 + sweepers.breath * 1.8;
  sweepers.breath = Math.max(0, sweepers.breath - dt * SWEEP.tires * (brushes === 2 ? 1 : 0.55));
  const aheadX = stone.x + stone.vx / speed * SWEEP.ahead + sweepers.offset;
  const aheadY = stone.y + stone.vy / speed * SWEEP.ahead;
  brush(ice, aheadX, aheadY, Math.min(1, speed * dt / 0.045) * effort * SWEEP.strokes, brushes);
  const onLine = Math.max(0, 1 - Math.abs(sweepers.offset) / 0.34);
  sweepers.effect = SWEEP.warms * effort * onLine * (brushes === 2 ? 1 : 0.62);
  sweepers.working = true;
  sweepers.metres += speed * dt;
  return sweepers.effect;
}

export const SWEEP = { ahead: 0.34, strokes: 0.5, warms: 0.3, tires: 0.045, rests: 0.02 };

export function freshSweepers() {
  return { breath: 1, brushes: 2, offset: 0, effect: 0, metres: 0, working: false };
}

// What the brushes did: the same stone is played again without them, and the two resting places are compared.
export function whatTheBrushesDid(sweptPath, unsweptRest, rest, metres) {
  const farther = rest.y - unsweptRest.y;
  const straighter = Math.abs(unsweptRest.x - sweptPath.releaseLineX) - Math.abs(rest.x - sweptPath.releaseLineX);
  return { metres, farther, straighter };
}
