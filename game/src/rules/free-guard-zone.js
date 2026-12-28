// Until the sixth stone of an end is played, a rival guard between hog line and tee, outside the house, may not be put out.
export function guardsUnderProtection(stones, stonesPlayed, thrower) {
  if (stonesPlayed >= PROTECTED_STONES) return [];
  return stones
    .filter((s) => s.inPlay && s.side !== thrower && isAGuard(s))
    .map((s) => ({ stone: s, x: s.x, y: s.y }));
}

export const PROTECTED_STONES = 5;

export function isAGuard(stone) {
  const touchesHouse = Math.hypot(stone.x, stone.y) <= 1.83 + 0.145;
  return stone.y < 0 && stone.y - 0.145 >= -6.4 && !touchesHouse;
}

// A protected guard was put out: every stone goes back where it was and the thrown stone comes off.
export function breaksTheGuardRule(guarded) {
  return guarded.some((g) => !g.stone.inPlay);
}
