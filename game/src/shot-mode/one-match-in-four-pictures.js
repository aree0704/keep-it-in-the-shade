// One match on Long Wood against Bracken, stone by stone: the plan, the hammer stone, the count and the take-out are four moments of it.
import { lochById } from '../lochs/twelve-lochs.js';
import { rivalById } from '../skips/eight-rival-skips.js';
import { countTheEnd, goToTheNextEnd } from '../match/whole-match.js';
import { twinWithoutBrushes } from '../play/what-the-brushes-changed.js';
import { matchAtEnd, playCall, playList } from './scripted-player.js';

export const RIVAL = rivalById('bracken');

// End 6, RED 2 GOLD 3, the otters hold the hammer: gold throws first, red last. Thirteen stones are thrown, both sides have a
// guard up, gold lies shot, and red's last but one is to come: stone 14 of 16.
export function endSixUntilTheChoice(seed) {
  const match = matchAtEnd({ loch: lochById('longwood'), ends: 8, seed: seed + 40, hammer: 'red', end: 6 });
  match.ice.polish.fill(0);
  playList(match, BEFORE_THE_CHOICE);
  playCall(match, RED_GUARD);
  playCall(match, GOLD_GUARD, { throwNow: GOLD_GUARD_THROW });
  return match;
}

// Stone 14: red draws for one. Stone 15: gold's answer is the hit that the plan foretold, and it goes wide,
// round the stone and out over the back line. So nothing else has moved when the hammer stone is thrown, and with it the otters lie two.
export function endSixUntilTheHammerStone(seed) {
  const match = endSixUntilTheChoice(seed);
  playCall(match, DRAW_FOR_ONE);
  playCall(match, GOLD_HITS_BACK, { throwNow: GOLD_MISSES });
  return match;
}

// Thrown wide of the button and swept from the middle of the sheet to the rings: `until` stops the clock on the way. The twin is the same throw that nobody sweeps.
export function theHammerStone(match, until = null) {
  let twin = null;
  const played = playCall(match, HAMMER_CALL, {
    throwNow: HAMMER_THROW, brush: [SWEPT_FROM, 1.2],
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

// The draw comes in on the centre line and hooks a good stone's way out of it: on frost a slow stone curls.
export const DRAW_FOR_ONE = { kind: 'draw', x: 0.8, y: 0.2, turn: 1 };
export const HIT_FOR_TWO = { kind: 'hit', x: -0.65, y: 0.71, turn: 1 };
export const RED_GUARD = { kind: 'guard', x: 1.1, y: -5.0, turn: -1 };
export const GOLD_GUARD = { kind: 'guard', x: -1.02, y: -5.3, turn: -1 };
export const GOLD_GUARD_THROW = { broom: 0.42, speed: 1.87, turn: -1 };
export const GOLD_HITS_BACK = { kind: 'hit', x: 0.79, y: -0.07, turn: -1 };
export const GOLD_MISSES = { broom: 1.72, speed: 2.7, turn: -1 };
export const HAMMER_CALL = { kind: 'draw', x: 0, y: 0, turn: -1, swept: true };
export const HAMMER_THROW = { broom: 0.865, speed: 1.945, turn: -1 };
const SWEPT_FROM = -24;

const BEFORE_THE_CHOICE = [
  { kind: 'draw', x: -0.9, y: 0.98, turn: 1 }, { kind: 'draw', x: -0.35, y: 1.6, turn: -1 },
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
