// Paints the one club scoreboard: POINTS along the middle, a paper tag END 4 under the total it brought, the totals biggest of all.
import { hangTheCards, pointsAlongTheMiddle } from '../rules/club-scoreboard-hangs-the-end-number.js';

export const BOARD_SIZE = [1200, 500];

// While an end is played its number; once it is counted, that the score is the one after it.
export function whichEnd(match) {
  const counted = match.card.length > 0 && match.card[match.card.length - 1].end === match.end;
  const end = match.end > match.ends ? 'EXTRA END' : `END ${match.end} OF ${match.ends}`;
  return counted ? `AFTER ${end}` : end;
}

export function paintTheClubScoreboard(pen, match, names, newest = 0) {
  const [wide, high] = BOARD_SIZE;
  const board = hangTheCards(match.card);
  const points = pointsAlongTheMiddle(board, 5);
  const slot = (TOTAL - SLOTS) / points.length;
  pen.fillStyle = '#fbf5e6';
  pen.fillRect(0, 0, wide, high);
  pen.textBaseline = 'middle';
  // On top, on dark wood: which end is being played.
  pen.fillStyle = INK;
  pen.fillRect(0, 0, wide, HEAD);
  write(pen, whichEnd(match), SLOTS / 2, HEAD / 2 + 4, 58, '#fbf5e6', SLOTS - 30);
  write(pen, 'TOTAL', (TOTAL + wide) / 2, HEAD / 2 + 4, 50, '#fbf5e6');
  // The rail of points: whoever reaches a total hangs the tag of that end on the nail above or below it.
  pen.fillRect(0, RAIL, TOTAL, RAIL_HIGH);
  write(pen, 'POINTS', SLOTS - 118, RAIL + RAIL_HIGH / 2 + 4, 46, '#ffd98a');
  points.forEach((p, i) => write(pen, String(p), SLOTS + slot * (i + 0.5), RAIL + RAIL_HIGH / 2 + 4, 58, '#fbf5e6'));
  for (const [side, top] of [['red', HEAD], ['gold', RAIL + RAIL_HIGH]]) {
    const { paint, on } = CLUB[side];
    pen.fillStyle = paint;
    pen.fillRect(0, top, NAMES, ROW);
    pen.fillRect(TOTAL, top, wide - TOTAL, ROW);
    write(pen, names[side], NAMES / 2, top + ROW / 2 + 4, 62, on, NAMES - 24);
    write(pen, String(match.score[side]), (TOTAL + wide) / 2, top + ROW / 2 + 8, 176, on);
    if (match.hammer === side) hammerPlate(pen, NAMES, top, SLOTS - NAMES);
    points.forEach((p, i) => {
      const x = SLOTS + slot * (i + 0.5);
      pen.fillStyle = '#b89a66';
      pen.beginPath();
      pen.arc(x, side === 'red' ? top + ROW - 16 : top + 16, 6, 0, 7);
      pen.fill();
      const card = board[side].find((c) => c.under === p);
      if (card) paperTag(pen, x, top, Math.min(98, slot - 5), side === 'red', card.end, paint, card.end === newest);
    });
  }
}

const HEAD = 78;
const ROW = 168;
const RAIL = HEAD + ROW;
const RAIL_HIGH = 86;
const NAMES = 316;
const SLOTS = 466;
const TOTAL = 990;
export const INK = '#16323b';
export const CLUB = { red: { paint: '#c9141f', on: '#ffffff' }, gold: { paint: '#ffcc00', on: '#2a2100' } };

export function write(pen, text, x, y, size, color, most) {
  pen.save();
  pen.font = `400 ${size}px Slab`;
  pen.textAlign = 'center';
  pen.fillStyle = color;
  pen.fillText(text, x, y, most);
  pen.restore();
}

// A luggage tag of cream paper with a hole, a string and a band in the club's colour: plainly a label, never a number of points.
function paperTag(pen, x, top, wide, nailBelow, end, paint, isNew) {
  pen.save();
  pen.translate(x, top + ROW / 2);
  pen.rotate(isNew ? 0.1 : nailBelow ? -0.03 : 0.03);
  if (nailBelow) pen.scale(1, -1);
  const half = wide / 2;
  const high = ROW / 2 - 10;
  // The outline: two cut corners at the side of the nail.
  const outline = () => {
    pen.beginPath();
    pen.moveTo(-half * 0.5, -high);
    pen.lineTo(half * 0.5, -high);
    pen.lineTo(half, -high + 30);
    pen.lineTo(half, high);
    pen.lineTo(-half, high);
    pen.lineTo(-half, -high + 30);
    pen.closePath();
  };
  pen.save();
  pen.translate(4, nailBelow ? -5 : 5);
  outline();
  pen.fillStyle = '#0003';
  pen.fill();
  pen.restore();
  outline();
  pen.fillStyle = '#fffdf6';
  pen.fill();
  pen.save();
  pen.clip();
  pen.fillStyle = paint;
  pen.fillRect(-half, -high, wide, 34);
  pen.restore();
  pen.lineWidth = isNew ? 8 : 5;
  pen.strokeStyle = isNew ? '#ff7a1a' : '#6b4220';
  outline();
  pen.stroke();
  pen.fillStyle = '#fbf5e6';
  pen.beginPath();
  pen.arc(0, -high + 17, 8, 0, 7);
  pen.fill();
  if (nailBelow) pen.scale(1, -1);
  const middle = nailBelow ? -17 : 17;
  write(pen, 'END', 0, middle - 27, Math.min(36, wide * 0.38), INK);
  write(pen, String(end), 0, middle + 22, 60, INK);
  pen.restore();
}

// The hammer hangs on a plate of its own, between the name and the points of the side that throws last.
export function hammerPlate(pen, x, top, wide) {
  pen.fillStyle = '#8a5a30';
  pen.fillRect(x, top, wide, ROW);
  pen.fillStyle = '#e9c48b';
  pen.fillRect(x + 6, top + 6, wide - 12, ROW - 12);
  pen.save();
  pen.translate(x + wide / 2 + 4, top + 58);
  pen.rotate(0.62);
  pen.lineWidth = 6;
  pen.strokeStyle = '#3a2009';
  pen.fillStyle = '#a5662f';
  pen.fillRect(-9, -10, 18, 78);
  pen.strokeRect(-9, -10, 18, 78);
  pen.fillStyle = '#6d4a2c';
  pen.fillRect(-42, -42, 84, 38);
  pen.strokeRect(-42, -42, 84, 38);
  pen.restore();
  write(pen, 'HAMMER', x + wide / 2, top + ROW - 24, 34, '#2a1505', wide - 16);
}
