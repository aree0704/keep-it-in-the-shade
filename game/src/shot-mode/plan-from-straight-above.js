// Shot 2, the skip's plan: the sheet from straight above, two calls with their true odds, and the shade of the next end.
import { lochById } from '../lochs/twelve-lochs.js';
import { rivalById, handThatShakes } from '../skips/eight-rival-skips.js';
import { hourNow, situationOf } from '../match/whole-match.js';
import { matchAtEnd, playList } from './scripted-player.js';
import { broomAndWeight } from '../skips/broom-and-weight-for-a-call.js';
import { playInTheHead } from '../skips/play-it-in-the-head.js';
import { trueOdds } from '../rules/take-out-or-draw-with-true-odds.js';
import { diceOfTheDay } from '../skips/dice-of-the-day.js';
import { nameOfCall } from '../play/call-from-the-mouse.js';
import { onTheScreen } from '../camera/where-the-camera-stands.js';

export const planShot = {
  play(seed) {
    const match = matchAtEnd({ loch: lochById('tower'), ends: 8, seed: seed + 8, hammer: 'red', end: 5 });
    match.ice.polish.fill(0);
    match.hammer = 'red';
    playList(match, [
      { kind: 'guard', x: -0.15, y: -3.2, turn: 1 }, { kind: 'draw', x: 1.15, y: -0.2, turn: 1, brush: [-27, -1.2] },
      { kind: 'draw', x: 0.25, y: 0.1, turn: -1 }, { kind: 'guard', x: -1.35, y: -2.7, turn: -1, brush: [-27, -3] },
      { kind: 'draw', x: -0.8, y: 0.75, turn: -1 }, { kind: 'draw', x: 0.75, y: -1.1, turn: -1 },
    ]);
    match.stonesPlayed = 13;
    const situation = situationOf(match);
    const best = match.stones.filter((s) => s.inPlay && s.side === 'gold').sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0];
    const calls = [
      { kind: 'draw', x: -0.12, y: -0.35, turn: 1 },
      { kind: 'hit', x: best.x - 0.06, y: best.y - 0.28, turn: 1, target: best.id },
    ].map((call, i) => {
      const thrown = broomAndWeight(call, situation);
      const seen = playInTheHead(situation, thrown, { dt: 1 / 30, keepPath: true });
      const odds = trueOdds(call, thrown, situation, handThatShakes(1), (s, a, sweep) => playInTheHead(s, a, { sweep, dt: 1 / 24 }), diceOfTheDay(seed + i));
      return { call, thrown, path: seen.path, odds };
    });
    return {
      match, rival: rivalById('morag'), hour: hourNow(match), panels: { board: true, map: true, gauge: false },
      camera: [0, 13.2, -2.7, 0, 0, -2.69, 40], focus: [0, 0, 2.5],
      view: { side: 'red', broom: calls[0].thrown.broom, stone: null, sweeping: false, phase: 'call', time: 0.6, seconds: 0 },
      dress({ stage, show }) {
        const place = document.getElementById('skip-shouts');
        calls.forEach(({ call, path, odds }, i) => {
          show.lines.lay(`call-${i}`, path.filter((p, n) => n % 3 === 0 && p[1] > -10), { color: i ? '#c8461b' : '#c4161f', wide: 0.075, dash: i ? [0.1, 0.14] : [0, 0], strength: 0.95 });
          const at = onTheScreen(stage.camera, path[Math.floor(path.length * 0.5)][0], 0, -8.1 + i * 1.2, innerWidth, innerHeight);
          const tag = document.createElement('div');
          tag.innerHTML = `${nameOfCall(call)}: ${odds.made} IN ${odds.trials}`;
          tag.style.cssText = `left:${at.x}px;top:${at.y}px`;
          place.append(tag);
        });
      },
    };
  },
};
