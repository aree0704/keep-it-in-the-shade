// Compares the running stone with its twin that nobody sweeps: how much farther, how much straighter.
import { slideAlone } from '../skips/play-it-in-the-head.js';

// The twin runs on the ice as it was when the stone was let go.
export function twinWithoutBrushes(run, ice) {
  const path = [];
  const before = { ...ice, polish: run.iceBefore };
  const { stone } = run;
  const rest = slideAlone({ x: stone.x, y: stone.y, vx: stone.vx, vy: stone.vy, spin: stone.spin, angle: 0, luck: stone.luck }, before, { dt: 1 / 60, path });
  return { rest, path };
}

// Where the stone will rest if nobody sweeps from now on.
export function restFromHere(stone, ice, path = null) {
  return slideAlone(stone, ice, { dt: 1 / 24, path });
}

export function whatTheBrushesChanged(twin, coming, comingPath) {
  const farther = coming.y - twin.rest.y;
  const y = Math.min(coming.y, twin.rest.y) - 0.02;
  const straighter = Math.abs(xAt(twin.path, y) - xAt(comingPath, y));
  return { farther, straighter };
}

export function xAt(path, y) {
  for (let i = 1; i < path.length; i++) {
    if (path[i][1] >= y) {
      const [x0, y0] = path[i - 1];
      const [x1, y1] = path[i];
      return x0 + (x1 - x0) * (y - y0) / Math.max(1e-6, y1 - y0);
    }
  }
  return path[path.length - 1][0];
}

export function brushReading({ farther, straighter }) {
  return `+${Math.max(0, farther).toFixed(1)}\u00a0m FARTHER, ${straighter.toFixed(1)}\u00a0m STRAIGHTER`;
}
