// Shows the club scoreboard on the screen: the same painted board that stands on the bank.
import { BOARD_SIZE, paintTheClubScoreboard } from './paint-the-club-scoreboard.js';

export function clubScoreboardPanel(place) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = BOARD_SIZE;
  place.replaceChildren(canvas);
  const pen = canvas.getContext('2d');
  let shown = '';
  return {
    show(match, names, newest = 0) {
      const text = JSON.stringify([match.end, match.score, match.hammer, match.card.length, newest, names]);
      if (text === shown) return;
      shown = text;
      paintTheClubScoreboard(pen, match, names, newest);
      place.setAttribute('aria-label', `End ${match.end} of ${match.ends}: red ${match.score.red}, gold ${match.score.gold}, hammer ${match.hammer}`);
    },
  };
}
