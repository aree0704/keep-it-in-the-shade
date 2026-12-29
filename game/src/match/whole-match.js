// A whole match without drawing: throw, sweep, knock, rest, rule on it, count the end, pass the hammer, let the sun move on.
import { STONES_A_SIDE, STONES_AN_END, newStone, whoThrows } from '../rules/sixteen-stones-an-end.js';
import { scoreTheEnd } from '../rules/score-the-end-nearest-stones-count.js';
import { hammerAfter, whatTheEndWas } from '../rules/hammer-passes-to-the-side-that-did-not-score.js';
import { breaksTheGuardRule, guardsUnderProtection } from '../rules/free-guard-zone.js';
import { brushTheIce, frostedSheet, polishAt, wearThePebble } from '../rules/brush-trail-polishes-a-lane.js';
import { letTheSunWork } from '../rules/sun-takes-the-lane-shade-keeps-it.js';
import { hourOfDay, shadeAtEnd } from '../rules/where-the-shade-will-be-next-end.js';
import { slideTheStone } from '../rules/stone-slides-slows-and-curls-late.js';
import { knockStones } from '../rules/one-stone-knocks-another.js';
import { STEP, stepTheStones, takeOffWhatIsShort } from '../rules/stone-rests-where-friction-stops-it.js';
import { freshSweepers, sweepAhead } from '../rules/sweeping-carries-farther-and-straighter.js';
import { deliveryOf } from '../skips/play-it-in-the-head.js';
import { diceOfTheDay } from '../skips/dice-of-the-day.js';
import { dayOnTheLoch } from './day-on-the-loch.js';

export const STONE_MINUTES = 2;
export const REST_MINUTES = 7;
const SUN_LOOKS = 10;
const physics = { slide: slideTheStone, knock: knockStones };

export function newMatch({ loch, ends = 8, seed = 1, hammer = 'gold' }) {
  const match = {
    loch, ends, seed, hammer, end: 1, stonesPlayed: 0, extra: 0,
    score: { red: 0, gold: 0 }, card: [], stones: [], thrown: null, running: null,
    ice: frostedSheet(), day: dayOnTheLoch(loch, ends), dice: diceOfTheDay(seed),
    sweepers: { red: freshSweepers(), gold: freshSweepers() },
    told: { lanes: 0, laneRides: 0, sweptMetres: 0, stones: 0, knocks: 0 }, over: false,
  };
  match.lanesAsSwept = match.ice.polish.slice();
  match.sweptBy = new Uint8Array(match.ice.polish.length);
  layOutTheStones(match);
  return match;
}

// The side whose brushes made the lane at a place; nothing on bare frost or on a lane that nobody remembers.
export function whoseLane({ ice, sweptBy }, x, y) {
  const c = Math.min(ice.columns - 1, Math.max(0, Math.round((x - ice.left) / ice.cell - 0.5)));
  const r = Math.min(ice.rows - 1, Math.max(0, Math.round((y - ice.start) / ice.cell - 0.5)));
  return [null, 'red', 'gold'][sweptBy[r * ice.columns + c]];
}

export function layOutTheStones(match) {
  match.stones = [];
  for (const side of ['red', 'gold']) for (let n = 1; n <= STONES_A_SIDE; n++) match.stones.push(newStone(side, n));
  match.stonesPlayed = 0;
  match.sweepers = { red: freshSweepers(), gold: freshSweepers() };
}

export function sideToThrow(match) {
  return whoThrows(match.stonesPlayed, match.hammer);
}

export function shadeNow(match) {
  return shadeAtEnd(match.day, Math.min(match.end, match.ends), match.stonesPlayed);
}

export function hourNow(match) {
  return hourOfDay(match.day, Math.min(match.end, match.ends), match.stonesPlayed + (match.running?.share ?? 0));
}

export function situationOf(match) {
  const side = sideToThrow(match);
  return {
    stones: match.stones, ice: match.ice, side, stonesPlayed: match.stonesPlayed, hammer: match.hammer, score: match.score,
    end: match.end, ends: match.ends + match.extra, day: match.day, breath: match.sweepers[side].breath,
  };
}

// The match as one skip sees it. A skip that forgets the sun plays every lane as it was swept, not as it is now.
export function situationFor(match, skip) {
  const situation = situationOf(match);
  if (skip.looksAtTheShade !== false) return situation;
  return { ...situation, ice: { ...match.ice, polish: match.lanesAsSwept } };
}

// Lets a stone go. The hand's error is put on here, once, and the wild frost gets its luck.
export function letGo(match, thrown, hand) {
  const side = sideToThrow(match);
  const number = Math.floor(match.stonesPlayed / 2) + 1;
  const stone = match.stones.find((s) => s.side === side && s.number === number);
  const actual = {
    ...thrown,
    speed: thrown.speed * (1 + match.dice.bell() * hand.weight),
    lineError: match.dice.bell() * hand.line,
    luck: match.dice.bell() * hand.frost,
  };
  Object.assign(stone, deliveryOf(actual), { out: false, short: false });
  match.thrown = stone;
  match.sweepers[side].metres = 0;
  match.sweepers[side].offset = 0;
  const run = {
    stone, side, thrown: actual, seconds: 0, share: 0, knocks: 0, sunLooked: 0, oldLaneMetres: 0, borrowedMetres: 0, wantsBrushes: false,
    guarded: guardsUnderProtection(match.stones, match.stonesPlayed, side),
    was: match.stones.map((s) => ({ stone: s, x: s.x, y: s.y, inPlay: s.inPlay })),
    iceBefore: match.ice.polish.slice(),
    world: null, path: [[stone.x, stone.y]],
  };
  run.world = {
    stones: match.stones,
    polishAt: (x, y) => polishAt(match.ice, x, y),
    sweptFor: (s) => (s === stone ? sweepAhead(match.ice, s, match.sweepers[side], run.wantsBrushes, STEP, brushTheIce) : 0),
    onKnock: (a, b, force) => { run.knocks++; match.told.knocks++; match.onKnock?.(a, b, force); },
    onOut: (s) => match.onOut?.(s),
  };
  match.running = run;
  return run;
}

// One step of the running stone; false when everything lies still and the throw has been ruled on.
export function runOneStep(match) {
  const run = match.running;
  const wasY = run.stone.y;
  const moving = stepTheStones(run.world, physics);
  run.seconds += STEP;
  run.share = Math.min(1, run.seconds / 26);
  if (Math.floor(run.share * SUN_LOOKS) > run.sunLooked) {
    run.sunLooked++;
    letTheSunWork(match.ice, shadeNow(match), STONE_MINUTES / SUN_LOOKS);
  }
  const gone = run.stone.y - wasY;
  if (gone > 0 && run.stone.inPlay) {
    const c = Math.round((run.stone.x - match.ice.left) / match.ice.cell - 0.5);
    const r = Math.round((run.stone.y - match.ice.start) / match.ice.cell - 0.5);
    const under = Math.max(0, r) * match.ice.columns + Math.min(99, Math.max(0, c));
    // Once for every row of cells that the stone crosses.
    if (r !== run.wornRow) { run.wornRow = r; wearThePebble(match.ice, run.stone.x, run.stone.y); }
    if (run.iceBefore[under] > 0.4) {
      run.oldLaneMetres += gone;
      if (match.sweptBy[under] === (run.side === 'red' ? 2 : 1)) run.borrowedMetres += gone;
    }
    if (Math.floor(run.seconds * 10) !== Math.floor((run.seconds - STEP) * 10)) run.path.push([run.stone.x, run.stone.y]);
  }
  if (moving) return true;
  takeOffWhatIsShort(run.world);
  run.ruleBroken = breaksTheGuardRule(run.guarded);
  if (run.ruleBroken) for (const w of run.was) if (w.stone !== run.stone) Object.assign(w.stone, { x: w.x, y: w.y, inPlay: w.inPlay });
  if (run.ruleBroken) run.stone.inPlay = false;
  return false;
}

export function afterTheStone(match) {
  const run = match.running;
  const { polish } = match.ice;
  const mark = run.side === 'red' ? 1 : 2;
  for (let i = 0; i < polish.length; i++) {
    if (polish[i] > match.lanesAsSwept[i]) match.lanesAsSwept[i] = polish[i];
    // Whoever brushed a cell last has made that piece of the lane.
    if (polish[i] > run.iceBefore[i] + 0.02) match.sweptBy[i] = mark;
  }
  match.told.stones++;
  match.told.sweptMetres += match.sweepers[run.side].metres;
  if (run.oldLaneMetres > 5) match.told.laneRides++;
  // The metres each side has ridden in lanes that the other side's brushes made.
  match.told.borrowed ??= { red: 0, gold: 0 };
  match.told.borrowed[run.side] += run.borrowedMetres;
  for (const side of ['red', 'gold']) match.sweepers[side].breath = Math.min(1, match.sweepers[side].breath + 0.22);
  letTheSunWork(match.ice, shadeNow(match), STONE_MINUTES * (1 - run.sunLooked / SUN_LOOKS));
  match.running = null;
  match.stonesPlayed++;
  return match.stonesPlayed < STONES_AN_END;
}

export function countTheEnd(match) {
  const result = scoreTheEnd(match.stones);
  const was = whatTheEndWas(match.hammer, result);
  if (result.side) match.score[result.side] += result.points;
  const entry = { end: match.end, side: result.side, points: result.points, was, hammer: match.hammer, total: { ...match.score } };
  match.card.push(entry);
  match.hammerBefore = match.hammer;
  match.hammer = hammerAfter(match.hammer, result);
  if (match.end >= match.ends + match.extra) {
    if (match.score.red === match.score.gold) match.extra++; else match.over = true;
  }
  return { ...result, was };
}

// The quiet minute between ends: the rings are cleared, the lanes stay, the shade moves on in a few steps.
export function goToTheNextEnd(match) {
  clearTheRings(match);
  for (let part = 1; part <= REST_PARTS; part++) letTheMinutePass(match, part);
}

export const REST_PARTS = 8;

export function clearTheRings(match) {
  match.end++;
  layOutTheStones(match);
}

// One part of the quiet minute; returns the hour, so that a drawing can move its sun along.
export function letTheMinutePass(match, part) {
  const last = Math.min(match.end, match.ends);
  const before = hourOfDay(match.day, Math.max(1, last - 1), last === match.end ? 16 : 0);
  const hour = before + (hourOfDay(match.day, last) - before) * part / REST_PARTS;
  letTheSunWork(match.ice, match.day.shadeAt(hour), REST_MINUTES / REST_PARTS);
  return hour;
}
