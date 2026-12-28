// The shapes of the clubs: otters in red, and badgers, puffins, highland cattle, seals, foxes, hares, hedgehogs and owls in gold.
import { BONE, REST } from './bones-and-reach.js';

export function blobsOf(kind, jumper) {
  const k = KINDS[kind];
  return { blobs: [...body(k, jumper), ...k.head().map((b) => ({ bone: BONE.head, ...b }))], paint: k.paint, kind: k };
}

const flip = (a, side) => [a[0] * side, a[1], a[2]];

function body(k, jumper) {
  const blobs = [
    { bone: BONE.hips, at: [0, 0.39, -0.005], size: [0.165, 0.16, 0.15], color: k.legs ?? k.fur, melt: 0.06 },
    { bone: BONE.hips, at: [0, 0.49, 0], size: [0.182, 0.085, 0.165], color: jumper, cloth: 1, melt: 0.05, edge: 0.004 },
    { bone: BONE.chest, at: [0, 0.63, 0], size: [0.18, 0.185, 0.155], color: jumper, cloth: 1, melt: 0.07, edge: 0.004 },
    { bone: BONE.head, at: [0, 0.83, 0], size: [0.11, 0.08, 0.1], color: k.throat ?? k.fur, melt: 0.05 },
  ];
  for (const side of [1, -1]) {
    const L = side === 1;
    blobs.push(
      { bone: L ? BONE.armL : BONE.armR, from: flip(REST.shoulder, side), to: flip(REST.elbow, side), thick: [0.078, 0.064], color: jumper, cloth: 1, melt: 0.05, edge: 0.004 },
      { bone: L ? BONE.foreL : BONE.foreR, from: flip(REST.elbow, side), to: flip([0.42, 0.475, 0.02], side), thick: [0.064, 0.058], color: jumper, cloth: 1, melt: 0.04, edge: 0.004 },
      { bone: L ? BONE.foreL : BONE.foreR, at: flip(REST.hand, side), size: [0.062, 0.062, 0.062], color: k.paws ?? k.fur, melt: 0.02 },
      { bone: L ? BONE.legL : BONE.legR, from: flip(REST.hip, side), to: flip(REST.knee, side), thick: [0.088, 0.07], color: k.legs ?? k.fur, melt: 0.05 },
      { bone: L ? BONE.shinL : BONE.shinR, from: flip(REST.knee, side), to: flip([0.125, 0.09, 0.03], side), thick: [0.07, 0.055], color: k.legs ?? k.fur, melt: 0.04 },
      { bone: L ? BONE.shinL : BONE.shinR, at: flip([0.128, 0.048, 0.065], side), size: [0.068, 0.05, 0.115], color: k.boots ?? '#2c2a2e', melt: 0.02 },
    );
  }
  if (k.tail) blobs.push(...k.tail.map((b) => ({ bone: BONE.tail, color: k.fur, melt: 0.04, ...b })));
  return blobs;
}

const both = (blob) => [1, -1].map((side) => ({
  ...blob,
  ...(blob.at ? { at: flip(blob.at, side) } : { from: flip(blob.from, side), to: flip(blob.to, side) }),
  ...(blob.roll ? { roll: blob.roll * side } : {}),
}));

const rgb = (hex) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));
const isHead = (y, knit) => y > 0.88 && knit < 0.5;

export const KINDS = {
  otter: {
    fur: '#7a4a2a', legs: '#6d4226', throat: '#ecd9b8', paws: '#5d381f', eyes: 'dark', nose: '#2a1c18', whiskers: true,
    tail: [{ from: REST.tail, to: [0, 0.14, -0.42], thick: [0.065, 0.028] }],
    head: () => [
      { at: [0, 1.04, -0.005], size: [0.205, 0.178, 0.185], color: '#7f4d2c' },
      ...both({ at: [0.165, 1.13, -0.02], size: [0.05, 0.048, 0.03], color: '#5d381f', melt: 0.02 }),
      ...both({ at: [0.062, 0.965, 0.142], size: [0.088, 0.066, 0.07], color: '#f3e2c4', melt: 0.03, edge: 0.012 }),
      { at: [0, 0.915, 0.085], size: [0.105, 0.05, 0.085], color: '#f0dcba', melt: 0.04, edge: 0.012 },
      { at: [0, 1.045, 0.13], size: [0.06, 0.05, 0.075], color: '#8a5733', melt: 0.05 },
    ],
  },
  badger: {
    fur: '#6e7076', legs: '#35363c', throat: '#2b2b30', paws: '#2b2b30', eyes: 'dark', nose: '#1c1a1c', noseAt: 0.255, mouth: [0.006, 0.052],
    tail: [{ from: REST.tail, to: [0, 0.27, -0.27], thick: [0.06, 0.03] }],
    paint(x, y, z, c, knit) {
      if (!isHead(y, knit)) return null;
      const stripe = Math.abs(x) > 0.045 - z * 0.05 && Math.abs(x) < 0.125 && y > 0.965 - z * 0.1;
      const ear = Math.abs(x) > 0.13 && y > 1.1;
      return stripe || (ear && y < 1.165) ? rgb('#26262b') : rgb('#f4f1ea');
    },
    head: () => [
      { at: [0, 1.03, -0.01], size: [0.2, 0.172, 0.18], color: '#f4f1ea' },
      { at: [0, 0.975, 0.14], size: [0.082, 0.066, 0.12], color: '#f4f1ea', melt: 0.06 },
      ...both({ at: [0.155, 1.14, -0.02], size: [0.048, 0.05, 0.03], color: '#26262b', melt: 0.02 }),
      ...both({ at: [0.11, 0.96, 0.08], size: [0.09, 0.075, 0.085], color: '#f4f1ea', melt: 0.05 }),
    ],
  },
  puffin: {
    fur: '#23242b', legs: '#f1efe9', throat: '#23242b', paws: '#23242b', boots: '#ef7d22', eyes: 'dark', beak: 'puffin', cheeks: true,
    tail: [{ from: REST.tail, to: [0, 0.3, -0.25], thick: [0.06, 0.03] }],
    paint(x, y, z, c, knit) {
      if (!isHead(y, knit)) return null;
      const face = Math.hypot(Math.abs(x) - 0.085, (y - 1.02) * 0.95) < 0.115 && z > 0.02;
      return face ? rgb('#f6f3ec') : rgb('#23242b');
    },
    head: () => [
      { at: [0, 1.03, -0.01], size: [0.195, 0.19, 0.182], color: '#23242b' },
      ...both({ at: [0.09, 0.99, 0.09], size: [0.095, 0.1, 0.09], color: '#f6f3ec', melt: 0.05 }),
    ],
  },
  'highland cow': {
    fur: '#b8622a', legs: '#a4541f', throat: '#a4541f', paws: '#5a3a26', eyes: 'dark', nostrils: true, horns: true, mouth: [-0.005, 0.06],
    tail: [{ from: REST.tail, to: [0, 0.16, -0.24], thick: [0.03, 0.045] }],
    head: () => [
      { at: [0, 1.03, -0.02], size: [0.19, 0.18, 0.175], color: '#c26a2f' },
      { at: [0, 0.94, 0.14], size: [0.125, 0.085, 0.095], color: '#e9bf9a', melt: 0.04, edge: 0.01 },
      ...both({ from: [0.17, 1.07, -0.02], to: [0.29, 1.01, 0], thick: [0.045, 0.03], color: '#b0592a', melt: 0.03 }),
      ...[-0.13, -0.085, -0.04, 0.0, 0.045, 0.09, 0.13].map((x, i) => ({
        from: [x * 0.6, 1.19, 0.08], to: [x * 1.15, 1.055 + (i % 2) * 0.02, 0.185 - Math.abs(x) * 0.35], thick: [0.034, 0.016], color: i % 2 ? '#d98a45' : '#cd7a38', melt: 0.012,
      })),
    ],
  },
  seal: {
    fur: '#8d98a3', legs: '#7c8792', throat: '#c9d0d5', paws: '#6d7782', eyes: 'big', nose: '#26272b', whiskers: true,
    tail: [{ from: REST.tail, to: [0, 0.12, -0.34], thick: [0.07, 0.03] }],
    paint(x, y, z, c, knit) {
      if (knit > 0.5) return null;
      const spots = Math.sin(x * 47 + 1) * Math.sin(y * 53 + z * 9) * Math.sin(z * 49 + x * 13);
      return spots > 0.32 && z < 0.12 ? c.map((n) => n * 0.5) : null;
    },
    head: () => [
      { at: [0, 1.03, -0.01], size: [0.2, 0.175, 0.19], color: '#97a2ac' },
      ...both({ at: [0.055, 0.965, 0.155], size: [0.082, 0.068, 0.066], color: '#dfe3e5', melt: 0.022, edge: 0.012 }),
      { at: [0, 0.915, 0.09], size: [0.09, 0.05, 0.075], color: '#cfd5d9', melt: 0.03 },
    ],
  },
  fox: {
    fur: '#d2622a', legs: '#3a2a28', throat: '#f7eee0', paws: '#33262a', eyes: 'dark', nose: '#241a1c', noseAt: 0.262, mouth: [0.002, 0.04],
    tail: [{ from: REST.tail, to: [0.04, 0.2, -0.36], thick: [0.06, 0.1] }, { at: [0.06, 0.18, -0.47], size: [0.075, 0.07, 0.085], color: '#f7eee0' }],
    head: () => [
      { at: [0, 1.03, -0.01], size: [0.2, 0.168, 0.175], color: '#d96a2e' },
      { from: [0, 0.98, 0.1], to: [0, 0.955, 0.235], thick: [0.082, 0.034], color: '#df7a3a', melt: 0.05 },
      ...both({ at: [0.105, 0.95, 0.075], size: [0.095, 0.07, 0.09], color: '#f9f1e4', melt: 0.04, edge: 0.01 }),
      { at: [0, 0.915, 0.12], size: [0.06, 0.035, 0.09], color: '#f9f1e4', melt: 0.03, edge: 0.01 },
      ...both({ from: [0.12, 1.12, -0.02], to: [0.185, 1.29, -0.03], thick: [0.07, 0.012], color: '#8f3f1f', melt: 0.03 }),
    ],
  },
  hare: {
    fur: '#c3a27a', legs: '#b08f68', throat: '#f0e3cd', paws: '#a08059', eyes: 'dark', nose: '#7b4a42', teeth: true,
    tail: [{ at: [0, 0.34, -0.17], size: [0.07, 0.07, 0.06], color: '#f7f2e8' }],
    head: () => [
      { at: [0, 1.03, -0.01], size: [0.18, 0.172, 0.178], color: '#c9a97f' },
      ...both({ at: [0.05, 0.96, 0.14], size: [0.075, 0.06, 0.062], color: '#f3e8d6', melt: 0.03, edge: 0.012 }),
      { at: [0, 0.915, 0.09], size: [0.08, 0.045, 0.07], color: '#f3e8d6', melt: 0.03 },
      ...both({ from: [0.12, 1.12, -0.04], to: [0.2, 1.46, -0.09], thick: [0.045, 0.03], color: '#a98860', melt: 0.03 }),
    ],
  },
  hedgehog: {
    fur: '#d9b98f', legs: '#c4a27a', throat: '#e8d0ac', paws: '#b8946b', eyes: 'dark', nose: '#1f1718', noseAt: 0.25, spines: true, mouth: [0.01, 0.0],
    head: () => [
      { at: [0, 1.02, -0.01], size: [0.185, 0.165, 0.175], color: '#dcbf96' },
      { from: [0, 0.985, 0.1], to: [0, 0.99, 0.225], thick: [0.08, 0.03], color: '#e6cda6', melt: 0.05 },
      ...both({ at: [0.1, 0.95, 0.09], size: [0.08, 0.06, 0.07], color: '#ecd6b4', melt: 0.04 }),
      { at: [0, 1.06, -0.07], size: [0.215, 0.19, 0.17], color: '#5b4231', melt: 0.03, edge: 0.004 },
    ],
  },
  owl: {
    fur: '#8f6a45', legs: '#c9a878', throat: '#b08a5e', paws: '#6f5135', boots: '#e0a32e', eyes: 'gold', beak: 'owl',
    paint(x, y, z, c, knit) {
      if (!isHead(y, knit)) return null;
      const disc = Math.hypot(Math.abs(x) - 0.075, y - 1.03);
      if (z > 0.04 && disc < 0.105) return disc > 0.088 ? rgb('#6b4a2d') : rgb('#f0dfc0');
      return Math.sin(x * 90) * Math.sin(y * 70) > 0.35 ? rgb('#c9a878') : null;
    },
    head: () => [
      { at: [0, 1.03, -0.01], size: [0.215, 0.185, 0.178], color: '#96714b' },
      ...both({ at: [0.08, 1.03, 0.09], size: [0.105, 0.105, 0.085], color: '#f0dfc0', melt: 0.03 }),
      ...both({ from: [0.13, 1.14, 0.0], to: [0.2, 1.26, 0.0], thick: [0.05, 0.012], color: '#6b4a2d', melt: 0.03 }),
    ],
  },
};
