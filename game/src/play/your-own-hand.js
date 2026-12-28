// Remembers how far your last twenty releases were from the weight you called, so the odds are the odds of your own hand.
const MOST = 20;

export function yourHand(saver) {
  const misses = saver?.recall('hand') ?? [];
  return {
    remember(miss) {
      misses.push(Math.max(-0.08, Math.min(0.08, miss)));
      if (misses.length > MOST) misses.shift();
      saver?.keep('hand', misses);
    },
    spread() {
      const guess = 0.009;
      const sum = misses.reduce((a, m) => a + m * m, guess * guess * 6);
      return { weight: Math.sqrt(sum / (misses.length + 6)), line: 0.03, frost: 0.026 };
    },
    get throws() { return misses.length; },
  };
}
