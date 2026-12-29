// Proves the depth in numbers: whole matches, skip against skip, without drawing, and always the same for the same seeds.
// node tools/prove.mjs [matches 200] [ends 8] [parts 4]   parts run side by side in child processes
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { newMatch, situationFor, sideToThrow, letGo, runOneStep, afterTheStone, countTheEnd, goToTheNextEnd } from '../game/src/match/whole-match.js';
import { planTheShot } from '../game/src/rules/skip-plans-the-end-around-the-shade.js';
import { sweepersJudge } from '../game/src/skips/when-the-sweepers-sweep.js';
import { handThatShakes } from '../game/src/skips/eight-rival-skips.js';
import { LOCHS } from '../game/src/lochs/twelve-lochs.js';

// The same skip twice, with the same hand. One looks at the shade; the other forgets the sun and plays every lane as it was swept.
const plain = { taste: { guards: 1, draws: 1, hits: 1.15 }, lanes: 0.14, trials: 5, quick: true, hand: handThatShakes(0.8) };
const LOOKS = { ...plain, looksAtTheShade: true };
const BLIND = { ...plain, looksAtTheShade: false };

// `told` hears of every stone: the plan, the run, the side that threw it and the metres it swept.
export function playMatch(seed, ends, red, gold, told = null, begun = null) {
  const match = newMatch({ loch: LOCHS[seed % LOCHS.length], ends, seed, hammer: seed % 4 < 2 ? 'red' : 'gold' });
  begun?.(match);
  const skips = { red, gold };
  while (!match.over) {
    const skip = skips[sideToThrow(match)];
    const seen = situationFor(match, skip);
    const plan = lastOf(planTheShot(seen, skip, match.dice));
    const run = letGo(match, plan.thrown, skip.hand);
    let step = 0;
    do { if (step++ % 24 === 0) run.wantsBrushes = sweepersJudge(run.stone, plan.call, seen.ice, skip); } while (runOneStep(match));
    told?.(plan, run, run.side, match.sweepers[run.side].metres);
    if (afterTheStone(match)) continue;
    countTheEnd(match);
    if (!match.over) goToTheNextEnd(match);
  }
  return match;
}

function lastOf(steps) {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

function part(first, last, ends) {
  const sum = { matches: 0, looksWins: 0, ends: 0, hammer: 0, blank: 0, steal: 0, two: 0, stones: 0, rides: 0, swept: 0 };
  for (let seed = first; seed < last; seed++) {
    const looksIsRed = seed % 2 === 0;
    const match = playMatch(seed, ends, looksIsRed ? LOOKS : BLIND, looksIsRed ? BLIND : LOOKS);
    sum.matches++;
    if ((match.score.red > match.score.gold) === looksIsRed) sum.looksWins++;
    for (const e of match.card) {
      sum.ends++;
      if (e.was === 'blank') sum.blank++; else if (e.was === 'steal') sum.steal++; else sum.hammer++;
      if (e.side === e.hammer && e.points >= 2) sum.two++;
    }
    sum.stones += match.told.stones; sum.rides += match.told.laneRides; sum.swept += match.told.sweptMetres;
  }
  return sum;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'part') {
    console.log(JSON.stringify(part(...process.argv.slice(3).map(Number))));
  } else {
    const [matches = 200, ends = 8, parts = 4] = process.argv.slice(2).map(Number);
    const started = performance.now();
    const each = Math.ceil(matches / parts);
    const sums = await Promise.all(Array.from({ length: parts }, (_, i) => new Promise((done, fail) => {
      const child = spawn(process.execPath, [process.argv[1], 'part', i * each, Math.min(matches, (i + 1) * each), ends]);
      let text = '';
      child.stdout.on('data', (d) => { text += d; });
      child.stderr.on('data', (d) => { process.stderr.write(d); });
      child.on('exit', (code) => (code === 0 ? done(JSON.parse(text)) : fail(new Error(`part ${i} stopped with ${code}`))));
    })));
    const all = sums.reduce((a, b) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + b[k]])));
    const percent = (n, of) => `${(100 * n / of).toFixed(1)}%`;
    console.log(`${all.matches} matches of ${ends} ends, ${all.ends} ends, ${all.stones} stones`);
    console.log(`hammer scores ${percent(all.hammer, all.ends)} (two or more ${percent(all.two, all.ends)}), blank ${percent(all.blank, all.ends)}, stolen ${percent(all.steal, all.ends)}`);
    console.log(`stones that rode an older lane for 5 m or more: ${percent(all.rides, all.stones)}; swept ${(all.swept / all.stones).toFixed(1)} m a stone`);
    console.log(`the skip that looks at the shade beat its twin that does not: ${all.looksWins} of ${all.matches} (${percent(all.looksWins, all.matches)})`);
    console.error(`${((performance.now() - started) / 1000).toFixed(1)} s`);
  }
}
