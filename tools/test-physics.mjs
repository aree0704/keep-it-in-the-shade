// Checks the physics against the sport: stopping, hog-to-hog time, late curl, sweeping, lanes, knocks and the shade edge.
import { slideTheStone } from '../game/src/rules/stone-slides-slows-and-curls-late.js';
import { knockStones } from '../game/src/rules/one-stone-knocks-another.js';
import { playUntilAllRest, STEP } from '../game/src/rules/stone-rests-where-friction-stops-it.js';
import { brushTheIce, frostedSheet, polishAt } from '../game/src/rules/brush-trail-polishes-a-lane.js';
import { freshSweepers, sweepAhead } from '../game/src/rules/sweeping-carries-farther-and-straighter.js';
import { letTheSunWork } from '../game/src/rules/sun-takes-the-lane-shade-keeps-it.js';
import { WEIGHTS } from '../game/src/rules/weight-gauge-guard-draw-hit-peel.js';
import { shadeOverTheSheet, sunReaching } from '../game/src/sun-and-shade/shade-of-trees-and-tower.js';
import { sunOverTheLoch } from '../game/src/sun-and-shade/sun-over-the-loch.js';
import { LINES, SHEET } from '../game/src/rules/sheet-house-and-hog-lines.js';

const physics = { slide: slideTheStone, knock: knockStones };
let failed = 0;
const check = (name, ok, seen) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${seen}`); };

function deliver(speed, spin = 0.75, { ice = null, sweepFrom = Infinity, sweepTo = 99, others = [], x = 0, vx = 0 } = {}) {
  const stone = { x, y: LINES.throwingHog, vx, vy: speed, spin, angle: 0, inPlay: true, side: 'red' };
  const world = { stones: [stone, ...others], polishAt: (px, py) => (ice ? polishAt(ice, px, py) : 0) };
  const sweepers = freshSweepers();
  const seen = { hogToHog: 0, atHog: 0, path: [], stone, turns: 0, others, sweepers };
  if (sweepFrom < Infinity) {
    world.sweptFor = (s) => (s === stone && ice
      ? sweepAhead(ice, s, sweepers, s.y > sweepFrom && s.y < sweepTo, STEP, brushTheIce) : 0);
  }
  seen.time = playUntilAllRest(world, physics, (w, n) => {
    if (!seen.hogToHog && stone.y >= LINES.hog) seen.hogToHog = n * STEP;
    if (n % 30 === 0) seen.path.push([stone.x, stone.y]);
  });
  seen.turns = stone.angle / Math.PI / 2;
  return seen;
}

for (const w of WEIGHTS) {
  const d = deliver(w.speed);
  console.log(`${w.name.padEnd(6)} ${w.speed.toFixed(2)} m/s  rests y ${d.stone.y.toFixed(2)} x ${d.stone.x.toFixed(2)}  hog to hog ${d.hogToHog.toFixed(1)} s  all ${d.time.toFixed(1)} s  turns ${d.turns.toFixed(1)}${d.stone.inPlay ? '' : '  out'}`);
}
const draw = deliver(2.05);
check('a draw takes 13 to 16 s hog to hog', draw.hogToHog > 13 && draw.hogToHog < 16, draw.hogToHog.toFixed(1));
check('a draw stops in the house', Math.abs(draw.stone.y) < 1.83, draw.stone.y.toFixed(2));
check('a draw curls 1.2 to 1.8 m, as four to six feet on real ice', draw.stone.x > 1.2 && draw.stone.x < 1.8, draw.stone.x.toFixed(2));
const slopeAt = (y) => { const i = draw.path.findIndex((p) => p[1] > y); const [a, b] = [draw.path[i - 2], draw.path[i]]; return (b[0] - a[0]) / (b[1] - a[1]); };
check('it hooks as it dies: the way turns twice as much in the last 6 m as in the 6 m before', slopeAt(draw.stone.y - 0.3) - slopeAt(draw.stone.y - 6) > 2 * (slopeAt(draw.stone.y - 6) - slopeAt(draw.stone.y - 12)), `${(Math.atan(slopeAt(draw.stone.y - 0.3)) * 57.3).toFixed(1)} degrees at the end, ${(Math.atan(slopeAt(draw.stone.y - 6)) * 57.3).toFixed(1)} six metres before`);
const half = draw.path.find((p) => p[1] > LINES.throwingHog + (draw.stone.y - LINES.throwingHog) * 0.6);
check('more than half of the curl comes in the last 40%', half[0] < draw.stone.x * 0.5, `${half[0].toFixed(2)} of ${draw.stone.x.toFixed(2)}`);
check('the other handle curls left', deliver(2.03, -0.75).stone.x < -0.9, deliver(2.03, -0.75).stone.x.toFixed(2));

const ice = frostedSheet();
const swept = deliver(2.05, 0.75, { ice, sweepFrom: -18 });
check('sweeping the last 17 m carries 0.8 to 2.4 m farther', swept.stone.y - draw.stone.y > 0.8 && swept.stone.y - draw.stone.y < 2.4, `${(swept.stone.y - draw.stone.y).toFixed(2)} m farther, ${(draw.stone.x - swept.stone.x).toFixed(2)} m straighter, breath ${swept.sweepers.breath.toFixed(2)}`);
const mid = swept.path.find((p) => p[1] > -8);
check('one pass leaves a lane', polishAt(ice, mid[0], mid[1]) > 0.45, polishAt(ice, mid[0], mid[1]).toFixed(2));
const rider = deliver(2.05, 0.75, { ice });
check('the next stone rides the lane', rider.stone.y > draw.stone.y + 0.3, `${(rider.stone.y - draw.stone.y).toFixed(2)} m farther, x ${rider.stone.x.toFixed(2)}`);

const target = { x: 0, y: 0, vx: 0, vy: 0, spin: 0, angle: 0, inPlay: true, side: 'gold' };
// The aim allows for what a hit curls on its way to the tee, a little less than its whole curl.
const aside = deliver(2.7).path.find((p) => p[1] > -0.28)[0];
const hit = deliver(2.7, 0.75, { others: [target], x: -aside });
check('a hit takes the stone out and stays', !target.inPlay && hit.stone.inPlay, `shooter ${hit.stone.x.toFixed(2)}, ${hit.stone.y.toFixed(2)}; target out ${!target.inPlay}; ${hit.hogToHog.toFixed(1)} s`);

const loch = { heading: 120 };
const casters = [{ x: 9, y: -10, radius: 2, height: 15, shape: 1 }];
const sun = sunOverTheLoch(12, loch);
const shade = shadeOverTheSheet(sun, casters, SHEET);
const edgeY = -10 - 9 * sun.towardsY / sun.towardsX;
check('the tower shades the sheet where the sun says', sunReaching(0, edgeY, 0, sun, casters) === 0 && shade.sunAt(0, edgeY) < 0.02, `centre of the shadow at y ${edgeY.toFixed(2)}, altitude ${(sun.altitude * 57.3).toFixed(1)}`);
const lane = frostedSheet();
for (let y = -30; y < 0; y += 0.03) brushTheIce(lane, 0, y, 1);
letTheSunWork(lane, shade, 6);
check('sun takes the lane, shade keeps it', polishAt(lane, 0, edgeY) > 0.9 && polishAt(lane, 0, edgeY + 6) < 0.3, `shade ${polishAt(lane, 0, edgeY).toFixed(2)}, sun ${polishAt(lane, 0, edgeY + 6).toFixed(2)}`);
const t0 = performance.now();
for (let i = 0; i < 200; i++) deliver(2.03, 0.75, { ice });
console.log(`200 deliveries in ${(performance.now() - t0).toFixed(0)} ms`);
process.exitCode = failed ? 1 : 0;
