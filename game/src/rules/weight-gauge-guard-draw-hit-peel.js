// The weight gauge: how long the thrower pushes out of the hack is the weight played, marked with the names of the shots.
export function weightOnTheGauge(secondsHeld) {
  const t = Math.min(1, Math.max(0, secondsHeld / GAUGE.fullSeconds));
  return speedAt(t);
}

// Speeds in metres a second as the stone passes the near hog line. The gauge climbs slowly where a draw is decided.
export const WEIGHTS = [
  { name: 'GUARD', from: 1.8, speed: 1.9 },
  { name: 'DRAW', from: 1.93, speed: 2.05 },
  { name: 'HACK', from: 2.115, speed: 2.18 },
  { name: 'HIT', from: 2.3, speed: 2.7 },
  { name: 'PEEL', from: 3.05, speed: 3.35 },
];

export const GAUGE = {
  fullSeconds: 2.6,
  scale: [[0, 1.45], [0.2, 1.8], [0.66, 2.14], [0.79, 2.4], [1, 3.6]],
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

export function nameOfWeight(speed, spared = 0) {
  let name = 'LIGHT';
  for (const w of WEIGHTS) if (speed >= w.from - spared) name = w.name;
  return name;
}

// Brushes and lanes carry a stone, so a slow shot needs less weight than on bare frost. The slow fields of the gauge
// move down by what this call spares: a mark in the middle of DRAW is the weight that draws on the ice as it is now.
export function sparedByTheIce(calledSpeed, call) {
  if (!call || !['draw', 'guard', 'freeze'].includes(call.kind)) return 0;
  const onBareFrost = 2.03 + 0.029 * call.y;
  return Math.min(0.2, Math.max(0, onBareFrost - calledSpeed));
}

// Where each field of the gauge begins, from 0 to 1. A field between two marks never closes.
export function fieldsOfTheGauge(spared = 0) {
  const slow = WEIGHTS.filter((w) => w.from < 2.2);
  return WEIGHTS.map((w) => ({ name: w.name, at: placeOnGauge(slow.includes(w) ? w.from - spared : w.from) }));
}
