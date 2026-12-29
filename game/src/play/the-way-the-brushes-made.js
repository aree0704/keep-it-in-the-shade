// Draws what the brushes won: the stone's own way as a bright solid line in its lane, up to a ring around the stone itself.
import { ringAround } from './the-stone-nobody-swept.js';

export function theWayTheBrushesMade(lines, path, stone, from) {
  const way = path.filter((p, i) => p[1] > from && (i % 2 === 0 || i === path.length - 1) && Math.hypot(p[0] - stone.x, p[1] - stone.y) > 0.15);
  lines.lay('swept-edge', way, LOOK.edge);
  lines.lay('swept', way, LOOK.way);
  // The line ends in a ring around the stone itself: that is where the eye should arrive.
  lines.lay('swept-end', ringAround(stone.x, stone.y, 0.205), LOOK.ring);
}

export function liftTheSweptWay(lines) {
  for (const part of ['swept', 'swept-edge', 'swept-end']) lines.lift(part);
}

const LOOK = {
  // The way grows towards the stone, like the tail of a comet: a still picture shows where it is going.
  edge: { color: '#04282c', wide: 0.06, strength: 0.5, height: 0.005, fade: 0.25, grow: 2.2 },
  way: { color: '#ffffff', wide: 0.032, strength: 1, height: 0.0065, fade: 0.25, grow: 2.6 },
  ring: { color: '#ffffff', wide: 0.06, strength: 1, height: 0.0068 },
};
