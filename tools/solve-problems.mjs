// Looks for good last-stone problems, or proves the 36 that are in the game.
// node tools/solve-problems.mjs            proves every problem of the game
// node tools/solve-problems.mjs find 1 90  prints seeds with a rare, sure answer
import { spawn } from 'node:child_process';
import { LAST_STONE_PROBLEMS } from '../game/src/problems/thirty-six-last-stones.js';
import { setTheProblem } from '../game/src/problems/set-the-last-stone.js';
import { solveTheLastStone, pointsFor } from '../game/src/problems/solve-the-last-stone.js';
import { situationOf } from '../game/src/match/whole-match.js';

const [mode, from, to] = process.argv.slice(2);

// Would the answer still work if no lane had ever been swept?
function withoutLanes(match, answer) {
  const situation = situationOf(match);
  return pointsFor({ ...situation, ice: { ...match.ice, polish: new Float32Array(match.ice.polish.length) } }, answer.thrown);
}

if (mode === 'find') {
  for (let seed = Number(from); seed < Number(to); seed++) {
    const { match } = setTheProblem({ seed, goal: 1 });
    const { best, answer, share } = solveTheLastStone(match);
    if (best < 1 || answer.sure < 0.4 || share > 0.1) continue;
    const c = answer.call;
    console.log(`${seed} goal ${best} ${c.kind}${c.swept ? ' swept' : ''} at ${c.x.toFixed(2)},${c.y.toFixed(2)} turn ${c.turn} sure ${answer.sure.toFixed(2)} share ${share.toFixed(3)} lane ${withoutLanes(match, answer) < best ? 'NEEDED' : '-'} stones ${match.stones.filter((s) => s.inPlay).length} loch ${match.loch.id}`);
  }
} else if (mode === 'part') {
  const sum = { solved: 0, lanes: 0, missed: [] };
  LAST_STONE_PROBLEMS.forEach((problem, i) => {
    if (i % Number(to) !== Number(from)) return;
    const { match } = setTheProblem(problem);
    const { best, answer } = solveTheLastStone(match);
    if (best >= problem.goal && answer.sure >= 0.4) sum.solved++; else sum.missed.push(`${i + 1} (${problem.name}): best ${best}, sure ${answer.sure}`);
    if (withoutLanes(match, answer) < best) sum.lanes++;
  });
  console.log(JSON.stringify(sum));
} else {
  const sums = await Promise.all([0, 1, 2, 3].map((n) => new Promise((done) => {
    const child = spawn(process.execPath, [process.argv[1], 'part', n, 4]);
    let text = '';
    child.stdout.on('data', (d) => { text += d; });
    child.on('exit', () => done(JSON.parse(text)));
  })));
  const add = (name) => sums.reduce((a, s) => a + s[name], 0);
  for (const s of sums) for (const m of s.missed) console.log(`NOT solved: ${m}`);
  console.log(`${add('solved')} of ${LAST_STONE_PROBLEMS.length} problems solved; in ${add('lanes')} the answer only works because of an older lane`);
  process.exitCode = add('solved') === LAST_STONE_PROBLEMS.length ? 0 : 1;
}
