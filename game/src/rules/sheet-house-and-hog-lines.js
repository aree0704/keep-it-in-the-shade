// The sheet of ice in metres: where the house, the hog lines, the hack and the back line lie.
// Distances run along y: the tee of the house in play is y = 0, the thrower stands at y = -38.4 and looks towards +y.
export function whereOnTheSheet(x, y) {
  const fromTee = Math.hypot(x, y);
  if (fromTee <= HOUSE.button) return 'button';
  if (fromTee <= HOUSE.fourFoot) return 'four-foot';
  if (fromTee <= HOUSE.eightFoot) return 'eight-foot';
  if (fromTee <= HOUSE.twelveFoot) return 'twelve-foot';
  if (y > LINES.back) return 'behind the house';
  if (y < LINES.hog) return 'short of the hog line';
  if (y < 0) return 'guard zone';
  return 'beside the house';
}

export const HOUSE = { button: 0.15, fourFoot: 0.61, eightFoot: 1.22, twelveFoot: 1.83 };

export const LINES = {
  tee: 0,
  back: 1.83,
  hog: -6.4,
  throwingHog: -34.75 + 6.4,
  throwingTee: -34.75,
  hack: -34.75 - 3.66,
};

export const SHEET = { width: 5, halfWidth: 2.5, start: -40, end: 2.5, length: 42.5 };

export const STONE = { radius: 0.145, height: 0.115, kilograms: 19.6 };

export function touchesTheHouse(stone) {
  return Math.hypot(stone.x, stone.y) <= HOUSE.twelveFoot + STONE.radius;
}

export function isOffTheSheet(stone) {
  return Math.abs(stone.x) > SHEET.halfWidth - STONE.radius || stone.y > LINES.back + STONE.radius;
}

export function stopsShortOfTheHogLine(stone) {
  return stone.y - STONE.radius < LINES.hog;
}
