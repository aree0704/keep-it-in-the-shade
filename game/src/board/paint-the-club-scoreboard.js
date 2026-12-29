// Paints the one club scoreboard: points along the middle, a card with the number of the end under each new total, the totals big.
import { hangTheCards, pointsAlongTheMiddle } from '../rules/club-scoreboard-hangs-the-end-number.js';

export const BOARD_SIZE = [1200, 420];

export function paintTheClubScoreboard(pen, match, names, newest = 0) {
  const [wide, high] = BOARD_SIZE;
  const board = hangTheCards(match.card);
  const points = pointsAlongTheMiddle(board, 8);
  const slot = (TOTAL - NAMES) / points.length;
  pen.fillStyle = '#fbf5e6';
  pen.fillRect(0, 0, wide, high);
  pen.textBaseline = 'middle';
  // The dark rail of points; whoever reaches a total hangs the card of that end above or below it.
  pen.fillStyle = INK;
  pen.fillRect(0, 160, wide, 100);
  const cream = (text, x, size) => write(pen, text, x, 214, size, '#fbf5e6');
  cream(match.end > match.ends ? 'EXTRA END' : `END ${match.end} OF ${match.ends}`, NAMES / 2, match.end > match.ends ? 46 : 50);
  points.forEach((p, i) => cream(String(p), NAMES + slot * (i + 0.5), 60));
  cream('TOTAL', (TOTAL + wide) / 2, 46);
  for (const [side, top] of [['red', 0], ['gold', 260]]) {
    const { paint, on } = CLUB[side];
    pen.fillStyle = paint;
    pen.fillRect(0, top, NAMES - 10, 160);
    pen.fillRect(TOTAL + 10, top, wide - TOTAL - 10, 160);
    const holds = match.hammer === side;
    write(pen, names[side], (NAMES - 10) / 2, top + (holds ? 48 : 84), 58, on, NAMES - 40);
    if (holds) {
      hammer(pen, 66, top + 112);
      write(pen, 'HAMMER', 208, top + 116, 46, on);
    }
    write(pen, String(match.score[side]), (TOTAL + 10 + wide) / 2, top + 90, 150, on);
    points.forEach((p, i) => {
      const x = NAMES + slot * i;
      pen.strokeStyle = '#d8c49a';
      pen.lineWidth = 4;
      pen.strokeRect(x + 4, top + 8, slot - 8, 144);
      const card = board[side].find((c) => c.under === p);
      if (card) hang(pen, x + slot / 2, top + 14, slot - 14, 134, card.end, CLUB[side], card.end === newest);
    });
  }
}

const NAMES = 350;
const TOTAL = 1010;
const INK = '#16323b';
const CLUB = { red: { paint: '#c9141f', on: '#ffffff' }, gold: { paint: '#ffcc00', on: '#2a2100' } };

function write(pen, text, x, y, size, color, most) {
  pen.font = `400 ${size}px Slab`;
  pen.textAlign = 'center';
  pen.fillStyle = color;
  pen.fillText(text, x, y, most);
}

// A tin card on its nail. The newest one still swings a little and has a white rim.
function hang(pen, x, y, wide, high, end, club, isNew) {
  pen.save();
  pen.translate(x, y + 10);
  pen.rotate(isNew ? 0.09 : 0);
  pen.fillStyle = '#0003';
  pen.fillRect(-wide / 2 + 4, 6, wide, high - 10);
  pen.fillStyle = club.paint;
  pen.fillRect(-wide / 2, 0, wide, high - 10);
  pen.lineWidth = isNew ? 8 : 4;
  pen.strokeStyle = isNew ? '#ffffff' : '#0002';
  pen.strokeRect(-wide / 2 + 3, 3, wide - 6, high - 16);
  pen.fillStyle = '#fff9';
  pen.beginPath();
  pen.arc(0, 13, 5, 0, 7);
  pen.fill();
  write(pen, String(end), 0, high / 2 + 4, 74, club.on);
  pen.restore();
}

function hammer(pen, x, y) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(0.5);
  pen.lineWidth = 5;
  pen.strokeStyle = '#4a2a10';
  pen.fillStyle = '#b87a40';
  pen.fillRect(-7, -6, 14, 58);
  pen.strokeRect(-7, -6, 14, 58);
  pen.fillStyle = '#e0a55f';
  pen.fillRect(-34, -34, 68, 30);
  pen.strokeRect(-34, -34, 68, 30);
  pen.restore();
}
