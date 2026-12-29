// Shot 2, the skip's choice in end 6, straight from above: a safe draw down our own lane for one, or a hit on the frost for two.
import { hourNow, situationOf } from '../match/whole-match.js';
import { DRAW_DOWN_OUR_LANE, HIT_ON_THE_FROST, RIVAL, endSixUntilTheChoice } from './one-match-in-four-pictures.js';
import { broomAndWeight } from '../skips/broom-and-weight-for-a-call.js';
import { playInTheHead } from '../skips/play-it-in-the-head.js';
import { rivalsReplyDownTheLane } from '../skips/reply-down-your-lane.js';
import { diceOfTheDay } from '../skips/dice-of-the-day.js';
import { pointsLying, trueOdds } from '../rules/take-out-or-draw-with-true-odds.js';
import { shadeAtEnd } from '../rules/where-the-shade-will-be-next-end.js';
import { whereTheSunBegins } from '../bank/shade-posts-on-the-bank.js';
import { ringAround } from '../play/the-stone-nobody-swept.js';
import { onTheScreen } from '../camera/where-the-camera-stands.js';

const SUN = '<svg viewBox="-12 -12 24 24"><g stroke="#f08a00" stroke-width="2.6" stroke-linecap="round"><path d="M0-7.6V-10.6M0 7.6V10.6M7.6 0H10.6M-7.6 0H-10.6M5.4-5.4 7.5-7.5M-5.4 5.4-7.5 7.5M5.4 5.4 7.5 7.5M-5.4-5.4-7.5-7.5"/></g><circle r="5.2" fill="#f08a00"/></svg>';

export const planShot = {
  play(seed, asked) {
    const match = endSixUntilTheChoice(seed);
    const situation = situationOf(match);
    const draw = whatItWins(DRAW_DOWN_OUR_LANE, situation, seed);
    const hit = whatItWins(HIT_ON_THE_FROST, situation, seed);
    const goldsBest = situation.stones.find((s) => s.inPlay && Math.hypot(s.x - HIT_ON_THE_FROST.x, s.y - HIT_ON_THE_FROST.y) < 0.5);
    // Bracken answers down the glass that our own brushes made.
    const reply = rivalsReplyDownTheLane(situation, draw.after.stones.filter((s) => s.inPlay), RIVAL.hand, seed, { turns: [DRAW_DOWN_OUR_LANE.turn] });
    return {
      match, rival: RIVAL, hour: hourNow(match), panels: { board: true, map: false, gauge: false },
      camera: (asked.get('camera') ?? '0.78,12.2,-2.75,0.78,0,-2.45,36').split(',').map(Number), up: [-1, 0, 0], focus: [0, 0, 3.5], reach: 10,
      view: {
        side: 'red', broom: draw.thrown.broom, stone: null, sweeping: false, phase: 'call', time: 0.6, seconds: 0,
        skipAt: [0.62, 2.5, Math.PI], otherSkipAt: [-0.62, 2.5], waitFartherBack: 3,
      },
      dress({ stage, show }) {
        // From straight above reeds are only a smudge on the snow.
        show.life.reeds.visible = false;
        const place = document.getElementById('skip-shouts');
        const tag = (kind, words, x, y) => {
          const at = onTheScreen(stage.camera, x, 0, y, innerWidth, innerHeight);
          const one = document.createElement('div');
          one.className = kind;
          one.innerHTML = words;
          one.style.cssText = `left:${at.x}px;top:${at.y}px`;
          place.append(one);
        };
        const thin = (path) => path.filter((p, n) => (n % 3 === 0 || n === path.length - 1) && p[1] > -13);
        const rest = draw.after.thrown;
        show.lines.lay('call', thin(draw.after.path), { color: '#e01522', wide: 0.11, strength: 1 });
        show.lines.lay('call-ring', ringAround(rest.x, rest.y, 0.2), { color: '#e01522', wide: 0.08 });
        // The hit is drawn as far as the knock, with a ring around the stone it is meant for.
        const knock = hit.after.path.findIndex((p) => Math.hypot(p[0] - goldsBest.x, p[1] - goldsBest.y) < 0.33);
        show.lines.lay('other', thin(hit.after.path.slice(0, knock + 1)), { color: '#ff7a1a', wide: 0.11, dash: [0.24, 0.15], strength: 1 });
        show.lines.lay('other-ring', ringAround(goldsBest.x, goldsBest.y, 0.25), { color: '#ff7a1a', wide: 0.08 });
        tag('hit', `HIT FOR ${hit.points}: ${hit.often} IN 100`, -1.5, -5.6);
        tag('draw', `DRAW FOR ${draw.points}: ${draw.often} IN 100`, 0.2, -5.6);
        // What Bracken says to it hangs below the lane and points into the glass that both of us may use.
        const below = -5.6;
        const lane = draw.after.path.find((p) => p[1] > below)[0];
        show.lines.lay('reply', [[2.5, below], [lane + 0.42, below]], { color: '#ffd21a', wide: 0.1, strength: 1 });
        show.lines.lay('reply-tip', [[lane + 0.5, below - 0.2], [lane + 0.3, below], [lane + 0.5, below + 0.2]], { color: '#ffd21a', wide: 0.1, strength: 1 });
        tag('reply', `THEN BRACKEN HITS<br>DOWN OUR LANE: ${reply.made} IN ${reply.trials}`, 3.0, -5.6);
        show.posts.visible = false;
        const sunFrom = whereTheSunBegins(shadeAtEnd(match.day, match.end + 1), -2.2);
        tag('sunny', `${SUN} SUN HERE AT END ${match.end + 1}`, -2.75, sunFrom + 1.6);
      },
    };
  },
};

// One call as the game itself counts it: what lies there if it comes off, and how often that is so. Both sides throw with the same hand.
function whatItWins(call, situation, seed) {
  const thrown = broomAndWeight(call, situation);
  const after = playInTheHead(situation, thrown, { dt: 1 / 30, keepPath: true });
  const points = pointsLying(after.stones, situation.side);
  const { lies } = trueOdds(call, thrown, situation, RIVAL.hand,(s, a, sweep) => playInTheHead(s, a, { sweep, dt: 1 / 24 }), diceOfTheDay(seed * 31 + 5));
  return { thrown, after, points, often: lies[points] };
}
