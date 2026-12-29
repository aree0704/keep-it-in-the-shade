// Shot 2, the skip's plan in end 6, straight from above: our lane is Bracken's road too, so the call is a guard on it.
import { hourNow, situationOf } from '../match/whole-match.js';
import { GUARD_THE_LANE, RIVAL, endSixUntilThePlan } from './one-match-in-four-pictures.js';
import { broomAndWeight } from '../skips/broom-and-weight-for-a-call.js';
import { playInTheHead } from '../skips/play-it-in-the-head.js';
import { rivalsReplyDownTheLane } from '../skips/reply-down-your-lane.js';
import { shadeAtEnd } from '../rules/where-the-shade-will-be-next-end.js';
import { whereTheSunBegins } from '../bank/shade-posts-on-the-bank.js';
import { ringAround } from '../play/the-stone-nobody-swept.js';
import { onTheScreen } from '../camera/where-the-camera-stands.js';

const SUN = '<svg viewBox="-12 -12 24 24"><g stroke="#f08a00" stroke-width="2.6" stroke-linecap="round"><path d="M0-7.6V-10.6M0 7.6V10.6M7.6 0H10.6M-7.6 0H-10.6M5.4-5.4 7.5-7.5M-5.4 5.4-7.5 7.5M5.4 5.4 7.5 7.5M-5.4-5.4-7.5-7.5"/></g><circle r="5.2" fill="#f08a00"/></svg>';

export const planShot = {
  play(seed, asked) {
    const match = endSixUntilThePlan(seed);
    const situation = situationOf(match);
    const thrown = broomAndWeight(GUARD_THE_LANE, situation);
    const guarded = playInTheHead(situation, thrown, { dt: 1 / 30, keepPath: true });
    // The reply with the curl of the lane: it rides our glass for more than twenty metres.
    const downTheLane = { turns: [GUARD_THE_LANE.turn] };
    const open = rivalsReplyDownTheLane(situation, situation.stones, RIVAL.hand, seed, downTheLane);
    const shut = rivalsReplyDownTheLane(situation, guarded.stones.filter((s) => s.inPlay), RIVAL.hand, seed, downTheLane);
    return {
      match, open, shut, path: guarded.path, rival: RIVAL, hour: hourNow(match), panels: { board: true, map: false, gauge: false },
      camera: (asked.get('camera') ?? '0.62,10.9,-2.75,0.62,0,-2.75,35').split(',').map(Number), up: [-1, 0, 0], focus: [0, 0, 3.5], reach: 10,
      view: {
        side: 'red', broom: thrown.broom, stone: null, sweeping: false, phase: 'call', time: 0.6, seconds: 0,
        skipAt: [0.75, 2.75, Math.PI], otherSkipAt: [-0.75, 2.75], waitFartherBack: 3,
      },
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
        const thin = (path) => path.filter((p, n) => (n % 3 === 0 || n === path.length - 1) && p[1] > -12);
        // Our guard runs up the lane and stops in it; Bracken's stone would run on down the same lane to our best stone.
        const guard = guarded.thrown;
        show.lines.lay('call', thin(guarded.path), { color: '#e01522', wide: 0.1, strength: 1 });
        show.lines.lay('call-ring', ringAround(guard.x, guard.y, 0.2), { color: '#e01522', wide: 0.07 });
        const knock = open.path.findIndex((p) => Math.hypot(p[0] - open.target.x, p[1] - open.target.y) < 0.33);
        show.lines.lay('reply', thin(open.path.slice(0, knock + 1)).filter((p) => p[1] > guard.y + 0.3), { color: '#ffd21a', wide: 0.1, dash: [0.22, 0.14], strength: 1 });
        show.lines.lay('reply-ring', ringAround(open.target.x, open.target.y, 0.25), { color: '#ffd21a', wide: 0.07 });
        tag('hit', `DOWN OUR LANE BRACKEN HITS ${open.made} IN ${open.trials}`, guard.x - 0.55, guard.y - 1.05);
        tag('draw', `WITH OUR GUARD: ${shut.made} IN ${shut.trials}`, guard.x + 0.95, guard.y - 1.5);
        show.posts.visible = false;
        const sunFrom = whereTheSunBegins(shadeAtEnd(match.day, match.end + 1), -2.2);
        tag('sunny', `${SUN} SUN HERE AT END ${match.end + 1}`, -1.95, sunFrom + 1.6);
      },
    };
  },
};
