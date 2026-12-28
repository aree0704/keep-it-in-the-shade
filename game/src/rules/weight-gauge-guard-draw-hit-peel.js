// The weight gauge: how long the thrower pushes out of the hack is the weight played, marked with the names of the shots.
export function weightOnTheGauge(secondsHeld) {
  const t = Math.min(1, Math.max(0, secondsHeld / GAUGE.fullSeconds));
  return speedAt(t);
}

// Speeds in metres a second as the stone passes the near hog line. The gauge climbs slowly where a draw is decided.
export const WEIGHTS = [
  { name: 'GUARD', from: 1.86, speed: 1.94 },
  { name: 'DRAW', from: 1.995, speed: 2.05 },
  { name: 'HACK', from: 2.115, speed: 2.18 },
  { name: 'HIT', from: 2.3, speed: 2.7 },
  { name: 'PEEL', from: 3.05, speed: 3.35 },
];

export const GAUGE = {
  fullSeconds: 2.6,
  scale: [[0, 1.5], [0.14, 1.8], [0.62, 2.14], [0.76, 2.4], [1, 3.6]],
};

export function speedAt(t) {
  const scale = GAUGE.scale;
  for (let i = 1; i < scale.length; i++) {
    if (t <= scale[i][0]) {
      const [t0, v0] = scale[i - 1];
      const [t1, v1] = scale[i];
      return v0 + (v1 - v0) * (t - t0) / (t1 - t0);
    }
  }
  return scale[scale.length - 1][1];
}

export function placeOnGauge(speed) {
  const scale = GAUGE.scale;
  for (let i = 1; i < scale.length; i++) {
    if (speed <= scale[i][1]) {
      const [t0, v0] = scale[i - 1];
      const [t1, v1] = scale[i];
      return Math.max(0, t0 + (t1 - t0) * (speed - v0) / (v1 - v0));
    }
  }
  return 1;
}

export function nameOfWeight(speed) {
  let name = 'LIGHT';
  for (const w of WEIGHTS) if (speed >= w.from) name = w.name;
  return name;
}
