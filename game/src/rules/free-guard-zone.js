// Until the sixth stone of an end is played, a rival guard between hog line and tee, outside the house, may not be put out.
import { stopsShortOfTheHogLine, touchesTheHouse } from './sheet-house-and-hog-lines.js';

export function guardsUnderProtection(stones, stonesPlayed, thrower) {
  if (stonesPlayed >= PROTECTED_STONES) return [];
  return stones
    .filter((s) => s.inPlay && s.side !== thrower && isAGuard(s))
    .map((s) => ({ stone: s, x: s.x, y: s.y }));
}

export const PROTECTED_STONES = 5;

export function isAGuard(stone) {
  return stone.y < 0 && !stopsShortOfTheHogLine(stone) && !touchesTheHouse(stone);
}

// A protected guard was put out: every stone goes back where it was and the thrown stone comes off.
export function breaksTheGuardRule(guarded) {
  return guarded.some((g) => !g.stone.inPlay);
}
