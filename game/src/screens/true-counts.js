// The one line of counts: every number is counted here from the game's own data, none is typed in.
import { LOCHS } from '../lochs/twelve-lochs.js';
import { RIVAL_SKIPS } from '../skips/eight-rival-skips.js';
import { LAST_STONE_PROBLEMS } from '../problems/thirty-six-last-stones.js';
import { SHEET } from '../rules/sheet-house-and-hog-lines.js';
import { CALLS } from '../board/call-and-odds-panel.js';
import { STONES_AN_END } from '../rules/sixteen-stones-an-end.js';

export function countEverything() {
  const cell = 0.05;
  return {
    cells: Math.round(SHEET.width / cell) * Math.round(SHEET.length / cell),
    lochs: LOCHS.length, skips: RIVAL_SKIPS.length, problems: LAST_STONE_PROBLEMS.length, calls: CALLS.length, stones: STONES_AN_END,
  };
}

export function trueCounts() {
  const c = countEverything();
  const n = (value) => `<b>${value.toLocaleString('en-GB')}</b>\u00a0`;
  return [`${n(c.cells)}ice cells that remember the brush`, `${n(c.lochs)}lochs, ${n(c.lochs)}timetables of shade`, `${n(c.skips)}rival skips`, `${n(c.calls)}calls`, `${n(c.problems)}last-stone problems`].join(' \u00b7 ');
}
