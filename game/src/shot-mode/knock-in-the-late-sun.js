// Shot 3, the take-out in end 7 of the same match: a red stone comes down the shaded lane and meets the gold one that lay best.
import { hourNow } from '../match/whole-match.js';
import { playCall } from './scripted-player.js';
import { RIVAL, endSevenUntilTheTakeOut } from './one-match-in-four-pictures.js';
import { streaksAfterAKnock } from '../stones/streaks-after-a-knock.js';
import { diceOfTheDay } from '../skips/dice-of-the-day.js';

export const knockShot = {
  play(seed, asked) {
    const match = endSevenUntilTheTakeOut(seed);
    const target = match.stones.filter((s) => s.inPlay && s.side === 'gold').sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0];
    let knocked = null;
    let hit = [];
    match.onKnock = (a, b, force) => {
      hit = [a, b].map((s) => ({ ...s }));
      knocked ??= { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, force, at: match.running.seconds };
    };
    const call = { kind: 'peel', x: target.x + Number(asked.get('thick') ?? 0), y: target.y - 0.28, turn: -1, target: target.id };
    const { thrown, run } = playCall(match, call, { brush: [-24, target.y - 0.4], until: (r) => knocked && r.seconds > knocked.at + Number(asked.get('after') ?? 0.42) });
    return {
      match, rival: RIVAL, hour: hourNow(match), panels: { board: true, gauge: false, map: false }, nextShade: false,
      camera: (asked.get('camera') ?? '-1.35,1.3,2.1,0.12,0.35,-1.15,48.5').split(',').map(Number), focus: [0, 0, 1], reach: 7,
      view: { side: 'red', broom: thrown.broom, stone: run.stone, sweeping: false, phase: 'running', time: 0.2, seconds: run.seconds, chase: true, onlyNextPost: true },
      shortBoard: true,
      dress({ show }) {
        const dice = diceOfTheDay(seed + 5);
        show.life.breath.dust(knocked.x, knocked.y, 330, 1.9, dice.roll);
        // The dust is as old as the way the stones have gone since they met.
        const steps = Math.round((Number(asked.get('dust') ?? run.seconds - knocked.at)) / 0.016);
        for (let i = 0; i < steps; i++) show.life.breath.move(0.016);
        const streaks = streaksAfterAKnock(show.lines);
        streaks.knock(...hit);
        streaks.follow(match.stones);
        const place = document.getElementById('what-the-brushes-did');
        place.hidden = false;
        place.textContent = `TAKE-OUT! KNOCK AT ${knocked.force.toFixed(1)}\u00a0m/s`;
        place.style.cssText = 'left:69%;bottom:3%;top:auto;font-size:calc(var(--u) * 4.4)';
      },
    };
  },
};
