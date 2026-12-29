// Draws what the brushes won: the stone's own way as a bright solid line in its lane, and a bracket from the ghost's rest to its own.
import { ringAround } from './the-stone-nobody-swept.js';
export function theWayTheBrushesMade(lines, path, stone, from) {
  const way = path.filter((p, i) => p[1] > from && (i % 2 === 0 || i === path.length - 1) && Math.hypot(p[0] - stone.x, p[1] - stone.y) > 0.15);
  lines.lay('swept-edge', way, LOOK.edge);
  lines.lay('swept', way, LOOK.way);
  // The line ends in a ring around the stone itself: that is where the eye should arrive.
  lines.lay('swept-end', ringAround(stone.x, stone.y, 0.205), LOOK.ring);
}

// The bracket stands beside the lane at x and reaches with one arm to the ghost, with the other to the place where the stone rests.
export function bracketBetween(lines, ghost, rest, x) {
  const armTo = (stone) => [[x, stone.y], [stone.x + Math.sign(x - stone.x) * 0.2, stone.y]];
  const parts = [[[x, ghost.y], [x, rest.y]], armTo(ghost), armTo(rest)];
  parts.forEach((part, i) => {
    lines.lay(`bracket-edge-${i}`, part, i ? LOOK.armEdge : LOOK.bracketEdge);
    lines.lay(`bracket-${i}`, part, i ? LOOK.arm : LOOK.bracket);
  });
}

// While the stone still runs: a thin ring on the ice where it will come to rest.
export function ringWhereItRests(lines, rest) {
  lines.lay('rest-edge', ringAround(rest.x, rest.y, 0.19), LOOK.bracketEdge);
  lines.lay('rest', ringAround(rest.x, rest.y, 0.19), LOOK.bracket);
}

export function liftTheSweptWay(lines) {
  lines.lift('swept');
  lines.lift('swept-edge');
  lines.lift('swept-end');
  lines.lift('rest');
  lines.lift('rest-edge');
  for (let i = 0; i < 3; i++) { lines.lift(`bracket-${i}`); lines.lift(`bracket-edge-${i}`); }
}

const LOOK = {
  // The way grows towards the stone, like the tail of a comet: a still picture shows where it is going.
  edge: { color: '#04282c', wide: 0.09, strength: 0.6, height: 0.005, fade: 0.25, grow: 2.6 },
  way: { color: '#ffffff', wide: 0.05, strength: 1, height: 0.0065, fade: 0.25, grow: 3.4 },
  ring: { color: '#ffffff', wide: 0.06, strength: 1, height: 0.0068 },
  bracketEdge: { color: '#0b2545', wide: 0.13, strength: 1, height: 0.005 },
  bracket: { color: '#ffffff', wide: 0.055, strength: 1, height: 0.0065 },
  armEdge: { color: '#0b2545', wide: 0.095, strength: 1, height: 0.005 },
  arm: { color: '#ffffff', wide: 0.038, strength: 1, height: 0.0065 },
};
