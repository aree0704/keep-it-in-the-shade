// Shot 3, the knock: a red stone meets the gold one that lay best, low and close, in the last honey light.
import { lochById } from '../lochs/twelve-lochs.js';
import { rivalById } from '../skips/eight-rival-skips.js';
import { hourNow } from '../match/whole-match.js';
import { matchAtEnd, playCall, playList } from './scripted-player.js';
import { streaksAfterAKnock } from '../stones/streaks-after-a-knock.js';
import { diceOfTheDay } from '../skips/dice-of-the-day.js';

export const knockShot = {
  play(seed, asked) {
    const match = matchAtEnd({ loch: lochById(asked.get('loch') ?? 'retreat'), ends: 8, seed: seed + 2, hammer: 'red', end: 8 });
    match.ice.polish.fill(0);
    match.hammer = 'red';
    playList(match, [
      { kind: 'draw', x: 0.12, y: -0.5, turn: 1 }, { kind: 'draw', x: 0.95, y: 0.35, turn: 1 },
      { kind: 'draw', x: 0.55, y: 0.85, turn: -1 }, { kind: 'draw', x: -1.05, y: -0.7, turn: -1 },
    ]);
    match.stonesPlayed = 15;
    const target = match.stones.filter((s) => s.inPlay && s.side === 'gold').sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0];
    let knocked = null;
    let hit = [];
    match.onKnock = (a, b, force) => {
      hit = [a, b].map((s) => ({ ...s }));
      knocked ??= { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, force, at: match.running.seconds };
    };
    const call = { kind: 'peel', x: target.x + Number(asked.get('thick') ?? 0), y: target.y - 0.28, turn: -1, target: target.id };
    const { thrown, run } = playCall(match, call, { brush: [-24, -0.95], until: (r) => knocked && r.seconds > knocked.at + Number(asked.get('after') ?? 0.42) });
    return {
      match, rival: rivalById('fergus'), hour: hourNow(match), panels: { board: true, gauge: false, map: false }, nextShade: false,
      camera: [-0.9, 0.92, 2.1, 0.05, 0.27, -1.2, 45], focus: [0, 0, 1], reach: 7,
      view: { side: 'red', broom: thrown.broom, stone: run.stone, sweeping: false, phase: 'running', time: 0.2, seconds: run.seconds, chase: true },
      dress({ show }) {
        const dice = diceOfTheDay(seed + 5);
        show.life.breath.dust(knocked.x, knocked.y, 330, 1.9, dice.roll);
        for (let i = 0; i < 9; i++) show.life.breath.move(0.016);
        const streaks = streaksAfterAKnock(show.lines);
        streaks.knock(...hit);
        streaks.follow(match.stones);
        const place = document.getElementById('what-the-brushes-did');
        place.hidden = false;
        place.textContent = `TAKE-OUT! KNOCK AT ${knocked.force.toFixed(1)}\u00a0m/s`;
        place.style.cssText = 'left:50%;bottom:3%;top:auto;font-size:calc(var(--u) * 3.2)';
      },
    };
  },
};
