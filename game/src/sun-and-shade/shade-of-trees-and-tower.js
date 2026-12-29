// How much sun reaches a point: a ray towards the sun is tested against every tree, tower and hill on the bank.
// The shader in sun-and-shade/shade-in-the-shaders.js holds the same formula, so the drawn shade is the played shade.
export function sunReaching(x, y, height, sun, casters) {
  let light = 1;
  for (const c of casters) {
    const dx = c.x - x;
    const dy = c.y - y;
    const along = dx * sun.towardsX + dy * sun.towardsY;
    if (along <= 0) continue;
    const across = Math.abs(dx * sun.towardsY - dy * sun.towardsX);
    if (across > c.radius + 1.2) continue;
    const rayHeight = (height + along * sun.slope) / c.height;
    const half = c.radius * silhouette(c.shape, rayHeight);
    const penumbra = 0.03 + along * 0.007;
    light *= 1 - fall(half + penumbra, half - penumbra, across) * (half > 0 ? 1 : 0);
    if (light < 0.004) return 0;
  }
  return light;
}

// Half width of a silhouette at a height from 0 (foot) to 1 (top), as a share of its radius. 0 pine, 1 tower, 2 hill.
export function silhouette(shape, t) {
  if (t >= 1) return 0;
  if (shape === 1) return 1;
  if (shape === 2) return Math.sqrt(1 - t * t);
  // A pine is a cone of boughs: each tier is wide at its tips and drawn in above, so its shade has teeth.
  const tier = t * TIERS;
  return Math.min(1, 1.12 * (1 - t)) * (1.17 - 0.34 * (tier - Math.floor(tier)));
}

const TIERS = 44;

function fall(outer, inner, value) {
  const t = Math.min(1, Math.max(0, (value - outer) / (inner - outer)));
  return t * t * (3 - 2 * t);
}

// The shade over the sheet at one moment, kept on a 25 cm net and read smoothly between its knots.
export function shadeOverTheSheet(sun, casters, sheet) {
  const step = 0.25;
  const columns = Math.round(sheet.width / step) + 1;
  const rows = Math.round(sheet.length / step) + 1;
  const net = new Float32Array(columns * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      net[r * columns + c] = sunReaching(-sheet.halfWidth + c * step, sheet.start + r * step, 0, sun, casters);
    }
  }
  return {
    sun, columns, rows, step, net,
    sunAt(x, y) {
      const u = Math.min(columns - 1.001, Math.max(0, (x + sheet.halfWidth) / step));
      const v = Math.min(rows - 1.001, Math.max(0, (y - sheet.start) / step));
      const c = u | 0;
      const r = v | 0;
      const fu = u - c;
      const fv = v - r;
      const i = r * columns + c;
      return (net[i] * (1 - fu) + net[i + 1] * fu) * (1 - fv)
        + (net[i + columns] * (1 - fu) + net[i + columns + 1] * fu) * fv;
    },
  };
}
