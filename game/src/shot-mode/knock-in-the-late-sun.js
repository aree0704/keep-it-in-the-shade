// Shot 3, the knock: a red stone meets two gold ones, low and close, in the last honey light.
import { lochById } from '../lochs/twelve-lochs.js';
import { rivalById } from '../skips/eight-rival-skips.js';
import { hourNow } from '../match/whole-match.js';
import { matchAtEnd, playCall, playList } from './scripted-player.js';
import { diceOfTheDay } from '../skips/dice-of-the-day.js';

export const knockShot = {
  play(seed) {
    const match = matchAtEnd({ loch: lochById('retreat'), ends: 8, seed: seed + 2, hammer: 'gold', end: 8 });
    match.ice.polish.fill(0);
    match.hammer = 'gold';
    playList(match, [
      { kind: 'draw', x: 0.1, y: -0.55, turn: 1 }, { kind: 'draw', x: -0.75, y: 0.35, turn: -1 },
      { kind: 'draw', x: 0.38, y: -0.32, turn: 1 }, { kind: 'draw', x: 0.95, y: 0.5, turn: 1 },
    ]);
    match.stonesPlayed = 14;
    const target = match.stones.filter((s) => s.inPlay && s.side === 'gold').sort((a, b) => a.y - b.y)[0];
    let knocked = null;
    match.onKnock = (a, b, force) => { knocked ??= { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, force, at: match.running.seconds }; };
    const call = { kind: 'peel', x: target.x - 0.05, y: target.y - 0.28, turn: -1, target: target.id };
    const { thrown, run } = playCall(match, call, { brush: [-20, -9], until: (r) => knocked && r.seconds > knocked.at + 0.13 });
    return {
      match, rival: rivalById('fergus'), hour: hourNow(match), panels: { board: true, gauge: false, map: false }, nextShade: false,
      camera: [1.25, 0.92, 2.1, -0.05, 0.22, -1.1, 42], focus: [0, 0, 1], reach: 7,
      view: { side: 'red', broom: thrown.broom, stone: run.stone, sweeping: false, phase: 'running', time: 0.2, seconds: run.seconds, chase: true },
      dress({ show }) {
        const dice = diceOfTheDay(seed + 5);
        show.life.breath.dust(knocked.x, knocked.y, 60, 1.1, dice.roll);
        for (let i = 0; i < 7; i++) show.life.breath.move(0.016);
        const place = document.getElementById('what-the-brushes-did');
        place.hidden = false;
        place.textContent = `KNOCK AT ${knocked.force.toFixed(1)}\u00a0m/s`;
        place.style.cssText = 'left:50%;bottom:4%;top:auto';
      },
    };
  },
};
