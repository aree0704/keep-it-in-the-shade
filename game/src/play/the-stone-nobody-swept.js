// Draws the stone's twin that nobody sweeps: its dotted way, and a ring on the ice where it would have stopped.
export function whereItWouldHaveStopped(lines, twin, from) {
  const { rest, path } = twin;
  lines.lay('twin', path.filter((p, i) => i % 10 === 0 && p[1] > from), LOOK.way);
  if (rest.y < -6.4 || rest.y > 1.9) { lines.lift('twin-rest'); lines.lift('twin-body'); return; }
  lines.lay('twin-rest', ringAround(rest.x, rest.y, 0.15), LOOK.ring);
  lines.lay('twin-body', ringAround(rest.x, rest.y, 0.062), LOOK.body);
}

export function liftTheTwin(lines) {
  lines.lift('twin');
  lines.lift('twin-rest');
  lines.lift('twin-body');
}

export function ringAround(x, y, radius, corners = 40) {
  return Array.from({ length: corners + 1 }, (_, n) => [x + Math.cos(n / corners * Math.PI * 2) * radius, y + Math.sin(n / corners * Math.PI * 2) * radius]);
}

const LOOK = {
  way: { color: '#0d2a4a', wide: 0.06, dash: [0.13, 0.12], strength: 0.85, fade: 0.2 },
  ring: { color: '#0d2a4a', wide: 0.05, strength: 0.95 },
  body: { color: '#d3141f', wide: 0.12, strength: 0.5 },
};
