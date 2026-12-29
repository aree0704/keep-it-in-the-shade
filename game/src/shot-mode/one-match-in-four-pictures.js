// One match on Long Wood against Bracken, stone by stone: the plan, the hammer stone, the count and the take-out are four moments of it.
import { lochById } from '../lochs/twelve-lochs.js';
import { rivalById } from '../skips/eight-rival-skips.js';
import { countTheEnd, goToTheNextEnd } from '../match/whole-match.js';
import { twinWithoutBrushes } from '../play/what-the-brushes-changed.js';
import { matchAtEnd, playCall, playList } from './scripted-player.js';

export const RIVAL = rivalById('bracken');

// End 6, RED 2 GOLD 3, the otters hold the hammer: gold throws first, red last.
export function endSixUntilThePlan(seed) {
  const match = matchAtEnd({ loch: lochById('longwood'), ends: 8, seed: seed + 3, hammer: 'red', end: 6 });
  match.ice.polish.fill(0);
  playList(match, BEFORE_THE_PLAN);
  // Gold's seventh stone went through the rings and out.
  match.stonesPlayed = 13;
  return match;
}

// Red guards its own lane, gold puts its last stone in front of the button, and the hammer stone is all that is left.
export function endSixUntilTheHammerStone(seed) {
  const match = endSixUntilThePlan(seed);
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

export const GUARD_THE_LANE = { kind: 'guard', x: 1.06, y: -3.05, turn: -1 };
export const HAMMER_CALL = { kind: 'draw', x: 0, y: 0, turn: -1, swept: true };
export const HAMMER_THROW = { broom: 0.57, speed: 1.927, turn: -1 };

const BEFORE_THE_PLAN = [
  { kind: 'draw', x: -0.75, y: 0.78, turn: 1 }, { kind: 'draw', x: 0.95, y: 1.05, turn: 1 },
  { kind: 'draw', x: -1.35, y: 0.35, turn: -1 }, { kind: 'draw', x: -0.35, y: 1.6, turn: 1 },
  { kind: 'draw', x: 0.4, y: 1.45, turn: 1, skip: 6 },
  // Red's best stone comes down a lane swept from far out: the shade keeps that lane for whoever throws next.
  { kind: 'draw', x: 0.9, y: -0.42, turn: -1, swept: true, brush: [-22, -1.1] },
];

// End 7: Bracken holds the hammer, so red throws first. Gold's last stone was swept out into the sun.
const END_SEVEN = [
  { kind: 'draw', x: 0.95, y: 0.4, turn: 1 }, { kind: 'draw', x: 0.1, y: -0.62, turn: 1 },
  { kind: 'draw', x: -1.1, y: -0.45, turn: -1 },
  { kind: 'draw', x: -0.62, y: 1.0, turn: -1, skip: 8, swept: true, brush: [-24, 1.2] },
];
