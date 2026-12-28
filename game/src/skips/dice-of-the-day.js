// Repeatable chance: the same seed gives the same day, the same frost and the same shaking hand.
export function diceOfTheDay(seed = 1) {
  let state = (seed * 2654435761) >>> 0 || 1;
  const roll = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    roll,
    bell() {
      const far = Math.sqrt(-2 * Math.log(1 - roll() * 0.9999));
      return Math.max(-2.6, Math.min(2.6, far * Math.cos(6.28318530718 * roll())));
    },
    pick: (list) => list[Math.floor(roll() * list.length)],
    get state() { return state; },
    set state(value) { state = value >>> 0; },
  };
}
