// Shot 2, the skip's plan: the sheet from straight above, two calls with their true odds, and the shade of the next end.
import { lochById } from '../lochs/twelve-lochs.js';
import { rivalById, handThatShakes } from '../skips/eight-rival-skips.js';
import { hourNow, situationOf } from '../match/whole-match.js';
import { matchAtEnd, playList } from './scripted-player.js';
import { broomAndWeight } from '../skips/broom-and-weight-for-a-call.js';
import { playInTheHead } from '../skips/play-it-in-the-head.js';
import { trueOdds } from '../rules/take-out-or-draw-with-true-odds.js';
import { shadePosts } from '../rules/where-the-shade-will-be-next-end.js';
import { diceOfTheDay } from '../skips/dice-of-the-day.js';
import { nameOfCall } from '../play/call-from-the-mouse.js';
import { onTheScreen } from '../camera/where-the-camera-stands.js';

const CLUB_HAND = handThatShakes(0.8);

export const planShot = {
  play(seed, asked) {
    const match = matchAtEnd({ loch: lochById(asked.get('loch') ?? 'tower'), ends: 8, seed: seed + 8, hammer: 'red', end: Number(asked.get('end') ?? 5) });
    match.ice.polish.fill(0);
    match.hammer = 'red';
    playList(match, [
      { kind: 'draw', x: 0.22, y: 0.12, turn: 1 }, { kind: 'draw', x: 1.3, y: 0.75, turn: -1, swept: true, brush: [-24, 0.6] },
      { kind: 'draw', x: -1.25, y: 0.6, turn: 1, swept: true, brush: [-24, 0.6] }, { kind: 'draw', x: -0.55, y: 0.95, turn: -1 },
      { kind: 'guard', x: 0.1, y: -3.1, turn: 1 }, { kind: 'draw', x: 0.7, y: -0.75, turn: 1 },
    ]);
    match.stonesPlayed = 13;
    const situation = situationOf(match);
    const best = match.stones.filter((s) => s.inPlay && s.side === 'gold').sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0];
    const draw = bestOf([-1, 1].flatMap((turn) => [-0.4, -0.15, 0.1].map((x) => ({ kind: 'draw', x, y: -0.25, turn }))), situation, seed);
    const hit = bestOf([-1, 1].flatMap((turn) => [-0.1, 0, 0.1].map((dx) => ({ kind: 'hit', x: best.x + dx, y: best.y - 0.27, turn, target: best.id }))), situation, seed + 1);
    const calls = [draw, hit];
    return {
      match, calls, rival: rivalById('morag'), hour: hourNow(match), panels: { board: true, map: false, gauge: false },
      camera: [0.25, 13.2, -3.3, 0.25, 0, -3.3, 35], up: [-1, 0, 0], focus: [0, 0, 3.5], reach: 10,
      view: { side: 'red', broom: draw.thrown.broom, stone: null, sweeping: false, phase: 'call', time: 0.6, seconds: 0, skipAt: [0.6, 2.75, Math.PI], otherSkipAt: [-0.8, 2.75], waitFartherBack: 3 },
      dress({ stage, show }) {
        const place = document.getElementById('skip-shouts');
        const tag = (kind, words, x, y) => {
          const at = onTheScreen(stage.camera, x, 0, y, innerWidth, innerHeight);
          const one = document.createElement('div');
          one.className = kind;
          one.innerHTML = words;
          one.style.cssText = `left:${at.x}px;top:${at.y}px`;
          place.append(one);
        };
        calls.forEach(({ call, path, odds }, i) => {
          const color = i ? '#ff7a1a' : '#c4161f';
          show.lines.lay(`call-${i}`, path.filter((p, n) => n % 3 === 0 && p[1] > -11), { color, wide: 0.085, dash: i ? [0.16, 0.12] : [0, 0], strength: 0.97 });
          const [x, y] = path[path.length - 1];
          if (!i) show.lines.lay('rest', Array.from({ length: 41 }, (_, n) => [x + Math.cos(n * Math.PI / 20) * 0.19, y + Math.sin(n * Math.PI / 20) * 0.19]), { color, wide: 0.05 });
          const from = path.find((p) => p[1] > -6.6);
          tag(i ? 'hit' : 'draw', `${nameOfCall(call)}: ${odds.made} IN ${odds.trials}`, from[0], from[1]);
        });
        // Seen from straight above the posts show their numbers as flat plates; close neighbours stand one behind the other.
        show.posts.visible = false;
        let last = -Infinity;
        let row = 0;
        for (const post of [...shadePosts(match.day)].sort((a, b) => a.y - b.y)) {
          row = post.y - last < 0.6 ? row + 1 : 0;
          last = post.y;
          const next = post.end === match.end + 1;
          tag(`post${next ? ' next' : ''}`, next ? `END ${post.end}` : `${post.end}`, -2.7 - row * 0.42, post.y);
        }
      },
    };
  },
};

// The skip looks at the same call from both handles and a few brooms and keeps the one that comes off most often.
function bestOf(calls, situation, seed) {
  return calls.map((call, i) => {
    const thrown = broomAndWeight(call, situation);
    const odds = trueOdds(call, thrown, situation, CLUB_HAND, (s, a, sweep) => playInTheHead(s, a, { sweep, dt: 1 / 24 }), diceOfTheDay(seed * 31 + i));
    return { call, thrown, odds, path: playInTheHead(situation, thrown, { dt: 1 / 30, keepPath: true }).path };
  }).sort((a, b) => b.odds.made - a.odds.made)[0];
}
