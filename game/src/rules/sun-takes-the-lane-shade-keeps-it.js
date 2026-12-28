// The one rule: where the sun lies a lane clouds back to frost, where the shade lies it stays.
export function letTheSunWork(ice, shade, minutes) {
  const inTheSun = minutes * SUN.takesPerMinute;
  const inTheShade = minutes * SUN.shadeLosesPerMinute;
  const freshFades = Math.exp(-minutes / SUN.freshMinutes);
  for (let r = 0; r < ice.rows; r++) {
    const y = ice.start + (r + 0.5) * ice.cell;
    for (let c = 0; c < ice.columns; c++) {
      const i = r * ice.columns + c;
      const polish = ice.polish[i];
      if (polish <= 0) continue;
      const sun = shade.sunAt(ice.left + (c + 0.5) * ice.cell, y);
      ice.polish[i] = Math.max(0, polish - sun * inTheSun - (1 - sun) * inTheShade * polish);
      ice.fresh[i] *= freshFades;
    }
  }
}

// A full lane in the sun is gone in about seven minutes of the day, little more than three stones.
export const SUN = { takesPerMinute: 0.14, shadeLosesPerMinute: 0.0022, freshMinutes: 1.6 };

export function minutesUntilFrost(polish, sun) {
  const rate = sun * SUN.takesPerMinute;
  return rate <= 0 ? Infinity : polish / rate;
}
