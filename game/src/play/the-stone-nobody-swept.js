// Draws the stone's twin that nobody sweeps: its dotted way, and a ring on the ice where it would have stopped.
export function whereItWouldHaveStopped(lines, twin, from) {
  const { rest, path } = twin;
  lines.lay('twin', path.filter((p, i) => i % 10 === 0 && p[1] > from), LOOK.way);
  if (rest.y < -6.4 || rest.y > 1.9) { lines.lift('twin-rest'); return; }
  lines.lay('twin-rest', ringAround(rest.x, rest.y, 0.17), LOOK.ring);
}

export function liftTheTwin(lines) {
  lines.lift('twin');
  lines.lift('twin-rest');
}

export function ringAround(x, y, radius, corners = 40) {
  return Array.from({ length: corners + 1 }, (_, n) => [x + Math.cos(n / corners * Math.PI * 2) * radius, y + Math.sin(n / corners * Math.PI * 2) * radius]);
}

const LOOK = {
  way: { color: '#16323b', wide: 0.045, dash: [0.1, 0.12], strength: 0.72, fade: 0.2 },
  ring: { color: '#16323b', wide: 0.045, strength: 0.8 },
};
