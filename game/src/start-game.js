// KEEP IT IN THE SHADE. The rules of play come first, one file each; then the loch, the crews and the screens.
import './rules/sheet-house-and-hog-lines.js';
import './rules/sixteen-stones-an-end.js';
import './rules/score-the-end-nearest-stones-count.js';
import './rules/hammer-passes-to-the-side-that-did-not-score.js';
import './rules/free-guard-zone.js';
import './rules/brush-trail-polishes-a-lane.js';
import './rules/sun-takes-the-lane-shade-keeps-it.js';
import './rules/where-the-shade-will-be-next-end.js';
import './rules/stone-slides-slows-and-curls-late.js';
import './rules/sweeping-carries-farther-and-straighter.js';
import './rules/one-stone-knocks-another.js';
import './rules/stone-rests-where-friction-stops-it.js';
import './rules/take-out-or-draw-with-true-odds.js';
import './rules/blank-it-or-take-one.js';
import './rules/weight-gauge-guard-draw-hit-peel.js';
import './rules/club-scoreboard-hangs-the-end-number.js';
import './rules/skip-plans-the-end-around-the-shade.js';
import { openTheRink } from './play/open-the-rink.js';
import { takeTheShot } from './shot-mode/take-the-shot.js';

startGame();

async function startGame() {
  await Promise.all(['400 20px Slab', '500 20px Narrow', '700 20px Narrow'].map((font) => document.fonts.load(font, 'KEEP 0123')));
  const asked = new URLSearchParams(location.search);
  if (asked.has('shot')) await takeTheShot(asked.get('shot'), asked); else openTheRink();
}
