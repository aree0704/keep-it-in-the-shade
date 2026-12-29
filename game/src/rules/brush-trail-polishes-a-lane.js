// Brushes polish frosted ice into a lane: every 5 cm cell of the sheet holds a polish from 0 (frost) to 1 (glass).
export function brushTheIce(ice, x, y, strokes, brushes = 2) {
  const half = brushes === 2 ? BRUSH.halfWidth : BRUSH.halfWidth * 0.62;
  const reach = Math.ceil((half + BRUSH.soft) / ice.cell);
  const column = Math.round((x - ice.left) / ice.cell - 0.5);
  const row = Math.round((y - ice.start) / ice.cell - 0.5);
  for (let r = Math.max(0, row - 2); r <= Math.min(ice.rows - 1, row + 2); r++) {
    const along = Math.abs(ice.start + (r + 0.5) * ice.cell - y);
    const nearness = Math.max(0, 1 - along / 0.13);
    if (nearness === 0) continue;
    for (let c = Math.max(0, column - reach); c <= Math.min(ice.columns - 1, column + reach); c++) {
      const across = Math.abs(ice.left + (c + 0.5) * ice.cell - x);
      const edge = Math.min(1, Math.max(0, (half + BRUSH.soft - across) / BRUSH.soft));
      if (edge === 0) continue;
      const i = r * ice.columns + c;
      const gain = strokes * edge * nearness * BRUSH.gain;
      const before = ice.polish[i];
      ice.polish[i] = before + (1 - before) * gain;
      ice.fresh[i] = Math.max(ice.fresh[i], edge * Math.min(1, gain * 6));
      ice.worn[i] = Math.max(ice.worn[i], edge * 0.55);
    }
  }
}

// A stone wears the pebble where it runs. That changes nothing in play: it is the faint traffic of the day on the ice.
export function wearThePebble(ice, x, y) {
  const r = Math.round((y - ice.start) / ice.cell - 0.5);
  if (r < 0 || r >= ice.rows) return;
  for (let c = Math.round((x - ice.left) / ice.cell - 0.5) - 2, n = 0; n < 5; c++, n++) {
    if (c >= 0 && c < ice.columns) ice.worn[r * ice.columns + c] += (1 - ice.worn[r * ice.columns + c]) * (n === 2 ? 0.2 : 0.13);
  }
}

export const BRUSH = { halfWidth: 0.19, soft: 0.11, gain: 0.68 };

export function frostedSheet(cell = 0.05, left = -2.5, start = -40, width = 5, length = 42.5) {
  const columns = Math.round(width / cell);
  const rows = Math.round(length / cell);
  return {
    cell, left, start, columns, rows,
    polish: new Float32Array(columns * rows),
    fresh: new Float32Array(columns * rows),
    worn: new Float32Array(columns * rows),
  };
}

export function polishAt(ice, x, y) {
  const c = (x - ice.left) / ice.cell - 0.5;
  const r = (y - ice.start) / ice.cell - 0.5;
  const c0 = Math.min(ice.columns - 2, Math.max(0, Math.floor(c)));
  const r0 = Math.min(ice.rows - 2, Math.max(0, Math.floor(r)));
  const fc = Math.min(1, Math.max(0, c - c0));
  const fr = Math.min(1, Math.max(0, r - r0));
  const i = r0 * ice.columns + c0;
  const p = ice.polish;
  const near = p[i] * (1 - fc) + p[i + 1] * fc;
  const far = p[i + ice.columns] * (1 - fc) + p[i + ice.columns + 1] * fc;
  return near * (1 - fr) + far * fr;
}

export function metresOfLane(ice, glassFrom = 0.45) {
  let rows = 0;
  for (let r = 0; r < ice.rows; r++) {
    for (let c = 0; c < ice.columns; c++) {
      if (ice.polish[r * ice.columns + c] >= glassFrom) { rows++; break; }
    }
  }
  return rows * ice.cell;
}
