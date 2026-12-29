// Draws the stone's twin that nobody sweeps: its thin dashed way, and a ghost stone where it would have stopped.
import { ghostStone } from '../stones/ghost-stone.js';

export function whereItWouldHaveStopped(lines, twin, from, side = 'red') {
  const { rest, path } = twin;
  // The way ends at the edge of the ghost, not under it.
  const way = path.filter((p, i) => i % 10 === 0 && p[1] > from && Math.hypot(p[0] - rest.x, p[1] - rest.y) > 0.19);
  lines.lay('twin', way, LOOK.way);
  if (rest.y < -6.4 || rest.y > 1.9) { lines.lift('twin-rest'); lines.lift('twin-ghost'); return; }
  lines.lay('twin-rest', ringAround(rest.x, rest.y, 0.19), LOOK.ring);
  const ghost = ghosts[side] ??= ghostStone(side);
  ghost.position.set(rest.x, 0.004, -rest.y);
  ghost.rotation.y = 0.5;
  lines.stand('twin-ghost', ghost);
}

export function liftTheTwin(lines) {
  for (const part of ['twin', 'twin-rest', 'twin-ghost']) lines.lift(part);
}

export function ringAround(x, y, radius, corners = 40) {
  return Array.from({ length: corners + 1 }, (_, n) => [x + Math.cos(n / corners * Math.PI * 2) * radius, y + Math.sin(n / corners * Math.PI * 2) * radius]);
}

const ghosts = {};
const LOOK = {
  way: { color: '#0b2545', wide: 0.05, dash: [0.17, 0.13], strength: 0.95, fade: 0.12 },
  ring: { color: '#0b2545', wide: 0.045, dash: [0.1, 0.07], strength: 0.95 },
};
