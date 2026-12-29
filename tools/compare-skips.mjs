// Do the eight rival skips really play differently? Everybody meets everybody, without drawing, and the calls are counted.
// node tools/compare-skips.mjs [rounds 4] [ends 8] [parts 4]
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { playMatch } from './prove.mjs';
import { RIVAL_SKIPS } from '../game/src/skips/eight-rival-skips.js';
import { standsOnALane } from '../game/src/skips/shut-the-lane-or-open-it.js';

const KINDS = ['guard', 'draw', 'freeze', 'tap', 'hit', 'peel', 'through'];

function pairings(rounds) {
  const list = [];
  for (let round = 0; round < rounds; round++) {
    for (let a = 0; a < RIVAL_SKIPS.length; a++) for (let b = a + 1; b < RIVAL_SKIPS.length; b++) list.push(round % 2 ? [b, a] : [a, b]);
  }
  return list;
}

function part(which, parts, rounds, ends) {
  const table = RIVAL_SKIPS.map(() => ({ matches: 0, wins: 0, stones: 0, swept: 0, rides: 0, shut: 0, ends: 0, blanks: 0, calls: Object.fromEntries(KINDS.map((k) => [k, 0])) }));
  pairings(rounds).forEach(([red, gold], i) => {
    if (i % parts !== which) return;
    const sides = { red, gold };
    const skip = (n) => ({ ...RIVAL_SKIPS[n], quick: true, trials: 6 });
    let ice = null;
    const match = playMatch(1000 + i, ends, skip(red), skip(gold), (plan, run, side, metres) => {
      const row = table[sides[side]];
      row.stones++;
      if (plan.call.kind === 'guard' && run.stone.inPlay && standsOnALane(ice, run.stone) >= 0.5) row.shut++;
      row.calls[plan.call.kind]++;
      row.swept += metres;
      if (run.oldLaneMetres >= 5) row.rides++;
    }, (begun) => { ice = begun.ice; });
    for (const side of ['red', 'gold']) {
      const row = table[sides[side]];
      row.matches++;
      if (match.score[side] > match.score[side === 'red' ? 'gold' : 'red']) row.wins++;
      for (const e of match.card) if (e.hammer === side) { row.ends++; if (e.was === 'blank') row.blanks++; }
    }
  });
  return table;
}

if (process.argv[2] === 'part') {
  console.log(JSON.stringify(part(...process.argv.slice(3).map(Number))));
} else {
  const [rounds = 4, ends = 8, parts = 4] = process.argv.slice(2).map(Number);
  const started = performance.now();
  const tables = await Promise.all(Array.from({ length: parts }, (_, i) => new Promise((done, fail) => {
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), 'part', i, parts, rounds, ends]);
    let text = '';
    child.stdout.on('data', (d) => { text += d; });
    child.stderr.on('data', (d) => { process.stderr.write(d); });
    child.on('exit', (code) => (code === 0 ? done(JSON.parse(text)) : fail(new Error(`part ${i} stopped with ${code}`))));
  })));
  const add = (a, b) => Object.fromEntries(Object.keys(a).map((k) => [k, typeof a[k] === 'object' ? add(a[k], b[k]) : a[k] + b[k]]));
  const all = tables.reduce((a, b) => a.map((row, i) => add(row, b[i])));
  console.log(`skip      won  ${KINDS.map((k) => k.padStart(7)).join('')}   swept/stone  old lanes  blanks with hammer  guards on a lane`);
  all.forEach((row, i) => {
    const of = (n, total) => `${Math.round(100 * n / Math.max(1, total))}%`;
    console.log(`${RIVAL_SKIPS[i].name.padEnd(8)} ${of(row.wins, row.matches).padStart(4)}  ${KINDS.map((k) => of(row.calls[k], row.stones).padStart(7)).join('')}   ${(row.swept / row.stones).toFixed(1).padStart(6)} m  ${of(row.rides, row.stones).padStart(9)}  ${of(row.blanks, row.ends).padStart(6)}  ${of(row.shut, row.calls.guard).padStart(18)}`);
  });
  console.error(`${((performance.now() - started) / 1000).toFixed(1)} s`);
}
