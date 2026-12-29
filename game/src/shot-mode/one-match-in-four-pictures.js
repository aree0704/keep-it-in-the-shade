// One match on Long Wood against Bracken, stone by stone: the plan, the hammer stone, the count and the take-out are four moments of it.
import { lochById } from '../lochs/twelve-lochs.js';
import { rivalById } from '../skips/eight-rival-skips.js';
import { countTheEnd, goToTheNextEnd } from '../match/whole-match.js';
import { twinWithoutBrushes } from '../play/what-the-brushes-changed.js';
import { matchAtEnd, playCall, playList } from './scripted-player.js';

export const RIVAL = rivalById('bracken');

// End 6, RED 2 GOLD 3, the otters hold the hammer: gold throws first, red last. Gold lies shot, and red's sixth stone is to come.
export function endSixUntilTheChoice(seed) {
  const match = matchAtEnd({ loch: lochById('longwood'), ends: 8, seed: seed + 7, hammer: 'red', end: 6 });
  match.ice.polish.fill(0);
  playList(match, BEFORE_THE_CHOICE);
  return match;
}

// Red draws down its lane, gold's reply goes through the rings and out, red guards the lane, gold puts its last stone
// in front of the button, and the hammer stone is all that is left.
export function endSixUntilTheHammerStone(seed) {
  const match = endSixUntilTheChoice(seed);
  playCall(match, DRAW_DOWN_OUR_LANE);
  match.stonesPlayed = 13;
  playCall(match, GUARD_THE_LANE);
  playCall(match, { kind: 'guard', x: -0.27, y: -4.55, turn: 1 });
  return match;
}

// Swept from the hog line to the rings: `until` stops the clock on the way. The twin is the same throw that nobody sweeps.
export function theHammerStone(match, until = null) {
  let twin = null;
  const played = playCall(match, HAMMER_CALL, {
    throwNow: HAMMER_THROW, brush: [-28.4, 1.2],
    until: (run) => { twin ??= twinWithoutBrushes(run, match.ice); return until ? until(run) : false; },
  });
  return { ...played, twin };
}

export function endSixCounted(seed) {
  const match = endSixUntilTheHammerStone(seed);
  theHammerStone(match);
  match.running = null;
  match.stonesPlayed = 16;
  return { match, count: countTheEnd(match) };
}

export function endSevenUntilTheTakeOut(seed) {
  const { match } = endSixCounted(seed);
  goToTheNextEnd(match);
  playList(match, END_SEVEN);
  return match;
}

export const DRAW_DOWN_OUR_LANE = { kind: 'draw', x: 0.85, y: -0.15, turn: -1 };
export const HIT_ON_THE_FROST = { kind: 'hit', x: -0.88, y: 0.71, turn: 1 };
export const GUARD_THE_LANE = { kind: 'guard', x: 1.1, y: -3.2, turn: -1 };
export const HAMMER_CALL = { kind: 'draw', x: 0, y: 0, turn: -1, swept: true };
export const HAMMER_THROW = { broom: 0.57, speed: 1.927, turn: -1 };

const BEFORE_THE_CHOICE = [
  { kind: 'draw', x: -0.9, y: 0.98, turn: 1 }, { kind: 'draw', x: -0.35, y: 1.6, turn: 1 },
  { kind: 'draw', x: -1.32, y: 0.4, turn: -1 },
  // Red's stone is swept from far out: the shade keeps that lane for whoever throws next.
  { kind: 'draw', x: 0.75, y: 0.655, turn: -1, skip: 4, swept: true, brush: [-22, -1.1] },
  { kind: 'draw', x: 0.4, y: 1.45, turn: 1, skip: 2 },
];

// End 7: Bracken holds the hammer, so red throws first. Gold's last stone was swept out into the sun.
const END_SEVEN = [
  { kind: 'draw', x: 0.95, y: 0.4, turn: 1 }, { kind: 'draw', x: 0.1, y: -0.62, turn: 1 },
  { kind: 'draw', x: -1.1, y: -0.45, turn: -1 },
  { kind: 'draw', x: -0.62, y: 1.0, turn: -1, skip: 8, swept: true, brush: [-24, 1.2] },
];
