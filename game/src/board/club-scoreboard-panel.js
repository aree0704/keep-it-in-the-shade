// Draws the club scoreboard on the screen: end, plain score, hung cards, and the wooden hammer beside the side that holds it.
import { hangTheCards, pointsAlongTheMiddle } from '../rules/club-scoreboard-hangs-the-end-number.js';

export const HAMMER_PICTURE = '<svg class="hammer" viewBox="0 0 30 24"><path d="M12.6 9 8 22.4l3.4 1.2L16 10.2z" fill="#a9713d" stroke="#5b3514"/><path d="M5 4.2 24.2 10.8 26.6 4 7.4 -2.6z" transform="translate(0 2.6)" fill="#c98b4c" stroke="#5b3514" stroke-width="1.2"/><path d="m22 11.8 2.4-6.8" stroke="#5b3514" fill="none"/></svg>';

export function clubScoreboardPanel(place) {
  let shown = '';
  return {
    show(match, names, newest = 0) {
      const board = hangTheCards(match.card);
      const text = JSON.stringify([match.end, match.score, match.hammer, match.card.length, newest, names]);
      if (text === shown) return;
      shown = text;
      const points = pointsAlongTheMiddle(board, 8);
      const row = (side) => {
        const cards = Object.fromEntries(board[side].map((c) => [c.under, c.end]));
        const hammer = match.hammer === side ? `${HAMMER_PICTURE}<span class="hammer-word">HAMMER</span>` : '';
        return `<div class="side"><i class="dot ${side}"></i>${names[side]}${hammer}</div>${points.map((p) => `<div class="slot">${cards[p] ? `<div class="card ${side}${cards[p] === newest ? ' new' : ''}">${cards[p]}</div>` : ''}</div>`).join('')}`;
      };
      const end = match.end > match.ends ? 'EXTRA END' : `END ${match.end} OF ${match.ends}`;
      place.innerHTML = `<div class="board-top"><span class="end">${end}</span><span class="total red">RED ${match.score.red}</span><span class="total gold">GOLD ${match.score.gold}</span></div>
        <div class="rows" style="grid-template-columns: auto repeat(${points.length}, auto)">${row('red')}<div class="side"></div>${points.map((p) => `<div class="point">${p}</div>`).join('')}${row('gold')}</div>`;
    },
  };
}
