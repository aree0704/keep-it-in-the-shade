// The one line of counts: every number is counted here from the game's own data, none is typed in.
import { LOCHS } from '../lochs/twelve-lochs.js';
import { RIVAL_SKIPS } from '../skips/eight-rival-skips.js';
import { LAST_STONE_PROBLEMS } from '../problems/thirty-six-last-stones.js';
import { winsInAHundred } from '../skips/proof-of-looking-ahead.js';
import { SHEET } from '../rules/sheet-house-and-hog-lines.js';
import { CALLS } from '../board/call-and-odds-panel.js';
import { STONES_AN_END } from '../rules/sixteen-stones-an-end.js';

export function countEverything() {
  const cell = 0.05;
  return {
    cells: Math.round(SHEET.width / cell) * Math.round(SHEET.length / cell),
    lochs: LOCHS.length, skips: RIVAL_SKIPS.length, problems: LAST_STONE_PROBLEMS.length, calls: CALLS.length, stones: STONES_AN_END, wins: winsInAHundred(),
  };
}

export function trueCounts() {
  const c = countEverything();
  const n = (value) => `<b>${value.toLocaleString('en-GB')}</b>\u00a0`;
  return [`${n(c.cells)}ice cells remember the brush`, `${n(c.lochs)}lochs, ${n(c.lochs)}timetables of shade`, `${n(c.skips)}rival skips`, `${n(c.problems)}last-stone problems`, `reading the shade wins ${n(c.wins)}of 100 matches`].join(' \u00b7 ');
}

// The name of the game with its counts: the same words in the browser tab, on the title screen and in the README.
export function titleLine() {
  const c = countEverything();
  return `KEEP IT IN THE SHADE: swept ice stays fast until the sun finds it | ${c.cells.toLocaleString('en-GB')} ice cells remember the brush, ${c.lochs} lochs, ${c.skips} skips, ${c.problems} last-stone problems`;
}
