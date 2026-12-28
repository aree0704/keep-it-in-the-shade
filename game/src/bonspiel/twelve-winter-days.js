// The Bonspiel: twelve winter days on twelve lochs, one match a day, against skips that get steadier as the days go on.
import { LOCHS } from '../lochs/twelve-lochs.js';
import { RIVAL_SKIPS } from '../skips/eight-rival-skips.js';
import { newMatch } from '../match/whole-match.js';

export function bonspielOfTwelveDays(game) {
  const state = () => game.saver.recall('bonspiel') ?? { days: [], points: 0 };
  return {
    state,
    startAgain() { game.saver.forget('bonspiel'); },
    play(day) {
      const rival = RIVAL_SKIPS[ORDER[day]];
      const match = newMatch({ loch: LOCHS[day], ends: day === 11 ? 8 : day > 5 ? 6 : 4, seed: 700 + day * 13 + state().days.length, hammer: day % 2 ? 'red' : 'gold' });
      game.start({ mode: 'bonspiel', keep: true, bonspiel: day, match, rival, humans: { red: true, gold: false }, again: () => this.play(day) });
    },
    finished(day, match) {
      const now = state();
      const won = match.score.red > match.score.gold;
      now.days[day] = { won: won || Boolean(now.days[day]?.won), red: match.score.red, gold: match.score.gold };
      now.points = now.days.reduce((sum, d) => sum + (d?.won ? 2 : 0), 0);
      game.saver.keep('bonspiel', now);
    },
  };
}

const ORDER = [0, 1, 2, 3, 4, 6, 5, 0, 3, 6, 5, 7];
