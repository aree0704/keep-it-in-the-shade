// Shot 2, the skip's choice at stone 14 of end 6, straight from above: a draw for one that the rival can answer, or a hit for two at a risk.
import { hourNow, situationOf } from '../match/whole-match.js';
import { DRAW_FOR_ONE, HIT_FOR_TWO, RIVAL, endSixUntilTheChoice } from './one-match-in-four-pictures.js';
import { rivalsReplyDownTheLane } from '../skips/reply-down-your-lane.js';
import { broomAndWeight } from '../skips/broom-and-weight-for-a-call.js';
import { playInTheHead } from '../skips/play-it-in-the-head.js';
import { diceOfTheDay } from '../skips/dice-of-the-day.js';
import { pointsLying, trueOdds } from '../rules/take-out-or-draw-with-true-odds.js';
import { ringAround } from '../play/the-stone-nobody-swept.js';
import { ghostStone } from '../stones/ghost-stone.js';
import { onTheScreen } from '../camera/where-the-camera-stands.js';

export const planShot = {
  play(seed, asked) {
    const match = endSixUntilTheChoice(seed);
    const situation = situationOf(match);
    const draw = whatItWins(DRAW_FOR_ONE, situation, seed);
    const hit = whatItWins(HIT_FOR_TWO, situation, seed);
    const goldsBest = situation.stones.find((s) => s.inPlay && Math.hypot(s.x - HIT_FOR_TWO.x, s.y - HIT_FOR_TWO.y) < 0.5);
    // What the best of Bracken's own stones would do to the one that the draw leaves there.
    const reply = rivalsReplyDownTheLane(situation, draw.after.stones.filter((s) => s.inPlay), RIVAL.hand, seed);
    return {
      match, rival: RIVAL, hour: hourNow(match), panels: { board: true, map: false, gauge: false }, shortBoard: true, nextShade: false,
      camera: (asked.get('camera') ?? '0.15,8.2,-2.25,0.15,0,-2.05,36').split(',').map(Number), up: [-1, 0, 0], focus: [0, 0, 2], reach: 7,
      // Everybody waits outside the picture: the ice, the stones and two ways to play them.
      view: { side: 'red', broom: draw.thrown.broom, stone: null, sweeping: false, phase: 'call', time: 0.6, seconds: 0, skipAt: [0.62, 6], otherSkipAt: [-0.62, 6], waitFartherBack: 5 },
      dress({ stage, show }) {
        // From straight above reeds are only a smudge on the snow.
        show.life.reeds.visible = false;
        show.posts.visible = false;
        const place = document.getElementById('skip-shouts');
        const tag = (kind, words, x, y) => {
          const at = onTheScreen(stage.camera, x, 0, y, innerWidth, innerHeight);
          const one = document.createElement('div');
          one.className = kind;
          one.innerHTML = words;
          one.style.cssText = `left:${at.x}px;top:${at.y}px`;
          place.append(one);
        };
        const thin = (path, end) => path.filter((p, n) => (n % 3 === 0 || n === path.length - 1) && p[1] > -13 && Math.hypot(p[0] - end.x, p[1] - end.y) > 0.2);
        // The draw ends at the stone as it will lie; the hit at the stone it is meant for.
        const rest = draw.after.thrown;
        show.lines.lay('call', thin(draw.after.path, rest), { color: '#e01522', wide: 0.1, strength: 1 });
        const will = ghostStone('red');
        will.position.set(rest.x, 0.004, -rest.y);
        show.lines.stand('call-ghost', will);
        show.lines.lay('call-ring', ringAround(rest.x, rest.y, 0.21), { color: '#e01522', wide: 0.06 });
        const knock = hit.after.path.findIndex((p) => Math.hypot(p[0] - goldsBest.x, p[1] - goldsBest.y) < 0.33);
        show.lines.lay('other', thin(hit.after.path.slice(0, knock + 1), goldsBest), { color: '#ff7a1a', wide: 0.1, dash: [0.24, 0.15], strength: 1 });
        show.lines.lay('other-ring', ringAround(goldsBest.x, goldsBest.y, 0.23), { color: '#ff7a1a', wide: 0.07 });
        const points = (n) => `${n} POINT${n === 1 ? '' : 'S'}`;
        // Three labels: which stone of the end it is, and the two calls. The rival's answer stands under the call that it answers.
        tag('stone', `STONE ${match.stonesPlayed + 1} OF 16`, -2.09, 0.9);
        tag('hit', `HIT: ${points(hit.points)}<br><small>${hit.often} IN 100</small>`, -1.96, -2.54);
        tag('draw', `DRAW: ${points(draw.points)}<br><small>${draw.often} IN 100</small><br><em>${RIVAL.name.toUpperCase()} HITS IT: ${reply.made} IN ${reply.trials}</em>`, 2.0, -3.86);
      },
    };
  },
};

// One call as the game itself counts it: what lies there if it comes off, and how often that is so. Both sides throw with the same hand.
function whatItWins(call, situation, seed) {
  const thrown = broomAndWeight(call, situation);
  const after = playInTheHead(situation, thrown, { dt: 1 / 30, keepPath: true });
  const points = pointsLying(after.stones, situation.side);
  const { lies } = trueOdds(call, thrown, situation, RIVAL.hand, (s, a, sweep) => playInTheHead(s, a, { sweep, dt: 1 / 24 }), diceOfTheDay(seed * 31 + 5));
  return { thrown, after, points, often: lies[points] };
}
