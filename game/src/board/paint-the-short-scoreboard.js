// Paints the short scoreboard: the end, the two clubs, the hammer and the score, and nothing else.
import { CLUB, INK, hammerPlate, write } from './paint-the-club-scoreboard.js';

export const SHORT_SIZE = [760, 440];

export function paintTheShortScoreboard(pen, match, names) {
  const [wide, high] = SHORT_SIZE;
  pen.textBaseline = 'middle';
  pen.fillStyle = INK;
  pen.fillRect(0, 0, wide, high);
  write(pen, match.end > match.ends ? 'EXTRA END' : `END ${match.end} OF ${match.ends}`, wide / 2, HEAD / 2 + 5, 74, '#fbf5e6');
  for (const [side, top] of [['red', HEAD], ['gold', HEAD + ROW]]) {
    const { paint, on } = CLUB[side];
    pen.fillStyle = paint;
    pen.fillRect(0, top, wide, ROW - 4);
    write(pen, names[side], NAMES / 2, top + ROW / 2 + 4, 82, on, NAMES - 36);
    if (match.hammer === side) hammerPlate(pen, NAMES, top + 2, 150);
    write(pen, String(match.score[side]), (NAMES + 150 + wide) / 2, top + ROW / 2 + 8, 176, on);
  }
}

const HEAD = 100;
const ROW = 170;
const NAMES = 420;
