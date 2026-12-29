// Shot 2, the skip's plan: the sheet from straight above, two calls with their true odds, and the shade of the next end.
import { lochById } from '../lochs/twelve-lochs.js';
import { rivalById, handThatShakes } from '../skips/eight-rival-skips.js';
import { hourNow, situationOf } from '../match/whole-match.js';
import { matchAtEnd, playList } from './scripted-player.js';
import { broomAndWeight } from '../skips/broom-and-weight-for-a-call.js';
import { playInTheHead } from '../skips/play-it-in-the-head.js';
import { trueOdds } from '../rules/take-out-or-draw-with-true-odds.js';
import { scoreTheEnd } from '../rules/score-the-end-nearest-stones-count.js';
import { shadePosts } from '../rules/where-the-shade-will-be-next-end.js';
import { diceOfTheDay } from '../skips/dice-of-the-day.js';
import { ringAround } from '../play/the-stone-nobody-swept.js';
import { nameOfCall } from '../play/call-from-the-mouse.js';
import { onTheScreen } from '../camera/where-the-camera-stands.js';

const CLUB_HAND = handThatShakes(1.2);

export const planShot = {
  play(seed, asked) {
    const match = matchAtEnd({ loch: lochById(asked.get('loch') ?? 'tower'), ends: 8, seed: seed + 3, hammer: 'red', end: Number(asked.get('end') ?? 5) });
    match.ice.polish.fill(0);
    match.hammer = 'red';
    playList(match, [
      { kind: 'draw', x: 0.34, y: 0.45, turn: 1 }, { kind: 'draw', x: 1.3, y: 0.75, turn: -1, swept: true, brush: [-24, 0.6] },
      { kind: 'draw', x: -0.4, y: 2.6, turn: 1, swept: true, brush: [-24, -1.7] }, { kind: 'draw', x: -0.75, y: 1.0, turn: -1 },
      { kind: 'guard', x: 0.42, y: -2.9, turn: 1 }, { kind: 'draw', x: -1.3, y: 0.1, turn: 1 },
    ]);
    match.stonesPlayed = 13;
    const situation = situationOf(match);
    const best = match.stones.filter((s) => s.inPlay && s.side === 'gold').sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0];
    const draw = bestOf([-0.35, -0.25, -0.15].map((x) => ({ kind: 'draw', x, y: -0.15, turn: 1 })), situation, seed);
    const hit = bestOf([-1, 1].flatMap((turn) => [-0.1, 0, 0.1].map((dx) => ({ kind: 'hit', x: best.x + dx, y: best.y - 0.27, turn, target: best.id }))), situation, seed + 1);
    const calls = [draw, hit];
    return {
      match, calls, rival: rivalById('morag'), hour: hourNow(match), panels: { board: true, map: false, gauge: false },
      camera: [0.25, 13.2, -2.95, 0.25, 0, -2.95, 35], up: [-1, 0, 0], focus: [0, 0, 3.5], reach: 10,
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
        calls.forEach(({ call, path, odds, lies }, i) => {
          const color = i ? '#ff7a1a' : '#c4161f';
          // The hit is drawn as far as the knock, with a ring around the stone it is meant for; the draw to where it rests.
          const knock = i ? path.findIndex((p) => Math.hypot(p[0] - best.x, p[1] - best.y) < 0.32) : -1;
          const way = knock > 0 ? path.slice(0, knock + 1) : path;
          show.lines.lay(`call-${i}`, way.filter((p, n) => (n % 3 === 0 || n === way.length - 1) && p[1] > -11), { color, wide: 0.085, dash: i ? [0.16, 0.12] : [0, 0], strength: 0.97 });
          const [x, y] = i ? [best.x, best.y] : path[path.length - 1];
          show.lines.lay(`ring-${i}`, ringAround(x, y, i ? 0.24 : 0.17), { color, wide: 0.05 });
          const from = path.find((p) => p[1] > -5.6);
          tag(i ? 'hit' : 'draw', `${i ? nameOfCall(call) : 'DRAW DOWN THE LANE'} FOR ${lies}: ${odds.made} IN ${odds.trials}`, from[0] - (i ? -0.45 : 0.66), from[1]);
        });
        // The older lane says the rule: one piece of it lay in the sun, the rest still lies in the shade.
        const lane = pieceOfLane(match.ice, 0.7, 2.4);
        tag('sun', 'THE SUN TOOK IT', lane.x, (lane.gapFrom + lane.gapTo) / 2);
        tag('shade', 'THE SHADE KEEPS IT', lane.x + 0.42, (lane.gapTo + lane.end) / 2);
        // Seen from straight above the posts show their numbers as flat plates; close neighbours stand one behind the other.
        show.posts.visible = false;
        let last = -Infinity;
        let row = 0;
        for (const post of shadePosts(match.day).filter((p) => p.end >= match.end).sort((a, b) => a.y - b.y)) {
          row = post.y - last < 0.6 ? row + 1 : 0;
          last = post.y;
          const next = post.end === match.end + 1;
          tag(`post${next ? ' next' : ''}`, next ? `END ${post.end}` : `${post.end}`, -2.7 - row * 0.42, post.y);
        }
      },
    };
  },
};

// Reads one lane out of the grid: where it lies, from where to where the sun has broken it, and where it ends.
function pieceOfLane(ice, fromX, toX) {
  const rows = [];
  for (let y = -14; y < 0; y += 0.1) {
    const r = Math.round((y - ice.start) / ice.cell);
    let sum = 0;
    let at = 0;
    for (let x = fromX; x < toX; x += ice.cell) {
      const polish = ice.polish[r * ice.columns + Math.round((x - ice.left) / ice.cell)];
      if (polish > 0.35) { sum += polish; at += polish * x; }
    }
    rows.push({ y, glass: sum > 1, x: sum ? at / sum : 0 });
  }
  const last = rows.findLastIndex((row) => row.glass);
  let gapTo = last;
  while (gapTo > 0 && rows[gapTo].glass) gapTo--;
  let gapFrom = gapTo;
  while (gapFrom > 0 && !rows[gapFrom].glass) gapFrom--;
  return { x: rows[Math.round((gapTo + last) / 2)].x, gapFrom: rows[gapFrom].y, gapTo: rows[gapTo].y, end: rows[last].y };
}

// The skip looks at the same call from both handles and a few brooms and keeps the one that comes off most often.
function bestOf(calls, situation, seed) {
  return calls.map((call, i) => {
    const thrown = broomAndWeight(call, situation);
    const odds = trueOdds(call, thrown, situation, CLUB_HAND, (s, a, sweep) => playInTheHead(s, a, { sweep, dt: 1 / 24 }), diceOfTheDay(seed * 31 + i));
    const asMeant = playInTheHead(situation, thrown, { dt: 1 / 30, keepPath: true });
    const count = scoreTheEnd(asMeant.stones);
    return { call, thrown, odds, path: asMeant.path, lies: count.side === 'red' ? count.points : 0 };
  }).sort((a, b) => b.odds.made - a.odds.made)[0];
}
