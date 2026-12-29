// Shows the scoreboard on the screen: the same painted board that stands on the bank, or the short one with the bare score.
import { BOARD_SIZE, paintTheClubScoreboard } from './paint-the-club-scoreboard.js';
import { SHORT_SIZE, paintTheShortScoreboard } from './paint-the-short-scoreboard.js';

export function clubScoreboardPanel(place) {
  const canvas = document.createElement('canvas');
  place.replaceChildren(canvas);
  const pen = canvas.getContext('2d');
  let shown = '';
  const panel = {
    // The player's choice in the options.
    short: false,
    show(match, names, newest = 0) {
      const text = JSON.stringify([match.end, match.score, match.hammer, match.card.length, newest, names, panel.short]);
      if (text === shown) return;
      shown = text;
      [canvas.width, canvas.height] = panel.short ? SHORT_SIZE : BOARD_SIZE;
      place.classList.toggle('short', panel.short);
      if (panel.short) paintTheShortScoreboard(pen, match, names); else paintTheClubScoreboard(pen, match, names, newest);
      place.setAttribute('aria-label', `End ${match.end} of ${match.ends}: red ${match.score.red}, gold ${match.score.gold}, hammer ${match.hammer}`);
    },
  };
  return panel;
}
