// The computer skip: tries guards, draws and take-outs in its head on the real ice, and lays lanes where the shade will still be at the hammer.
import { broomAndWeight, STOPPING, SWEPT_SHARE } from '../skips/broom-and-weight-for-a-call.js';
import { playInTheHead } from '../skips/play-it-in-the-head.js';
import { worthOfTheStones } from '../skips/what-the-stones-are-worth.js';import { stonesLeft } from './sixteen-stones-an-end.js';
import { polishAt } from './brush-trail-polishes-a-lane.js';
import { staysShadedUntilTheHammer } from './where-the-shade-will-be-next-end.js';

export function* planTheShot(situation, skip, dice) {
  const calls = callsWorthTrying(situation, skip);
  const view = viewOf(situation, skip);
  const firstLook = [];
  for (const call of calls) {
    const thrown = broomAndWeight(call, situation);
    const seen = playInTheHead(situation, thrown, { dt: skip.quick ? 1 / 16 : 1 / 24, sweep: call.swept ? SWEPT_SHARE : 0, keepPath: true });
    const plan = { call, thrown, way: placesOnTheWay(seen.path) };
    // What does not hang on the hand: the skip's taste, and the roads it finds or leaves on the ice.
    plan.likes = liking(call, skip, situation) + ridesALane(plan, situation, skip) + (skip.worthOfTheRoad?.(plan, seen.stones, situation) ?? 0);
    plan.value = worthOfTheStones(seen.stones, situation.side, view) + plan.likes;
    firstLook.push(plan);
    yield;
  }
  firstLook.sort((a, b) => b.value - a.value);
  let best = null;
  for (const plan of firstLook.slice(0, skip.quick ? 5 : 8)) {
    let sum = 0;
    for (let i = 0; i < skip.trials; i++) sum += tryWithAShakyHand(plan, situation, skip, dice, view);
    plan.value = sum / skip.trials + plan.likes + laneWorth(plan, situation, skip);
    if (!best || plan.value > best.value) best = plan;
    yield;
  }
  return best;
}

function tryWithAShakyHand({ call, thrown }, situation, skip, dice, view) {
  const weightError = dice.bell() * skip.hand.weight;
  const luck = dice.bell() * skip.hand.frost;
  const attempt = { ...thrown, speed: thrown.speed * (1 + weightError), lineError: dice.bell() * skip.hand.line, luck };
  let sweep = call.swept ? SWEPT_SHARE : 0;
  if (STOPPING.has(call.kind)) sweep = Math.min(SWEPT_SHARE, Math.max(0, sweep + (luck - 2.5 * weightError) * 14));
  const seen = playInTheHead(situation, attempt, { dt: skip.quick ? 1 / 16 : 1 / 24, sweep });
  return worthOfTheStones(seen.stones, situation.side, view);
}

// What a swept lane is still worth when the hammer is thrown. A skip that does not look at the shade believes it all stays.
export function laneWorth(plan, situation, skip) {
  if (!plan.call.swept || !skip.lanes || !plan.way.length) return 0;
  const [hammerRoad, rivalRoad] = skip.roads ?? ROADS;
  const mine = situation.hammer === situation.side ? hammerRoad : rivalRoad;
  let kept = 0;
  for (const [x, y] of plan.way) {
    const fresh = (1 - polishAt(situation.ice, x, y)) * 0.55;
    kept += fresh * (skip.looksAtTheShade ? staysShadedUntilTheHammer(situation.day, situation.end, x, y) : 1);
  }
  // A lane serves both sides, so it is worth most when few stones are left before the hammer.
  const late = situation.stonesPlayed / 14;
  return kept / plan.way.length * mine * skip.lanes * late * late;
}

// What a lane that lasts is worth to the side with the hammer, and what it costs the side that must hand the rival the last stone.
const ROADS = [0.6, -1.6];

// Some skips look for the roads others have swept: the share of the way that already lies in an old lane.
function ridesALane({ call, way }, situation, skip) {
  if (!skip.rides || !STOPPING.has(call.kind) || !way.length) return 0;
  return way.filter(([x, y]) => polishAt(situation.ice, x, y) > 0.35).length / way.length * skip.rides;
}

// Every metre and a half of the stone's way, from where the brushes can begin to where the rings do.
function placesOnTheWay(path) {
  const places = [];
  let next = -21;
  for (const place of path) if (place[1] >= next && place[1] < -1) { places.push(place); next += 1.5; }
  return places;
}

function liking(call, skip, situation) {
  const taste = skip.taste;
  if (call.kind === 'through') return taste.blanks && situation.stonesPlayed === 15 ? (taste.blanks - 1) * 0.05 : 0;
  const soft = call.kind === 'freeze' || call.kind === 'tap' ? taste.freezes : 0;
  const kind = soft || (call.kind === 'hit' || call.kind === 'peel' ? taste.hits : call.kind === 'guard' ? taste.guards : taste.draws);
  return (kind - 1) * 0.05;
}

export function viewOf(situation, skip) {
  const { side, hammer, score, ends, end } = situation;
  const rival = side === 'red' ? 'gold' : 'red';
  const after = situation.stonesPlayed + 1;
  return {
    lead: score[side] - score[rival], endsLeft: ends - end + 1, hammerIsMine: hammer === side,
    myLeft: stonesLeft(after, side, hammer), rivalLeft: stonesLeft(after, rival, hammer), taste: skip.taste,
  };
}

export function callsWorthTrying(situation, skip) {
  const calls = [];
  const inPlay = situation.stones.filter((s) => s.inPlay);
  const rivals = inPlay.filter((s) => s.side !== situation.side);
  const own = inPlay.filter((s) => s.side === situation.side);
  const byTee = (a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y);
  const spots = skip.quick ? [[0, -0.05], [0.7, 0], [-0.7, 0]] : [[0, 0], [0.5, -0.25], [-0.5, -0.25], [0, 0.6], [1, 0.1], [-1, 0.1], [0, -1.2]];
  for (const g of inPlay) if (g.y < -1.9 && spots.length < 9) spots.push([g.x * 0.9, -0.15]);
  for (const turn of [1, -1]) {
    for (const [x, y] of spots) {
      calls.push({ kind: 'draw', x, y, turn });
      if (skip.lanes && situation.breath > (skip.restedFrom ?? 0.75)) calls.push({ kind: 'draw', x, y, turn, swept: true });
    }
    if (situation.stonesPlayed < 13) {
      const guards = [[0, -3], [1.05, -3], [-1.05, -3]];
      if (!skip.quick) guards.push([0, -4.4]);
      const best = own.filter((s) => Math.hypot(s.x, s.y) < 1.97).sort(byTee)[0];
      if (best) guards.push([best.x * 0.85, -2.6]);
      // Some skips put their guards on the lanes, wherever those run.
      for (const x of skip.guardSpots?.(situation.ice) ?? []) guards.push([x, -3.4]);
      for (const [x, y] of guards) calls.push({ kind: 'guard', x, y, turn });
    }
    const guardsHeld = situation.stonesPlayed < 5;
    const targets = rivals.filter((s) => !(guardsHeld && s.y < -1.9)).sort(byTee).slice(0, skip.quick ? 2 : 4);
    for (const t of targets) {
      const kind = t.y < -1.9 ? 'peel' : 'hit';
      for (const off of skip.quick ? [0, 0.1] : [-0.13, 0, 0.13]) {
        calls.push({ kind, x: t.x + off * turn, y: t.y - 0.27, turn, target: t.id });
      }
    }
    const lies = rivals.filter((s) => Math.hypot(s.x, s.y) < 1.2).sort(byTee)[0];
    if (lies) calls.push({ kind: 'freeze', x: lies.x, y: lies.y - 0.31, turn, target: lies.id });
    const front = own.filter((s) => s.y < -0.8 && Math.abs(s.x) < 1).sort(byTee)[0];
    if (front && (!skip.quick || skip.taste.freezes)) calls.push({ kind: 'tap', x: front.x, y: front.y - 0.28, turn, target: front.id });
  }
  if (situation.hammer === situation.side) calls.push({ kind: 'through', x: 2.1, y: 3, turn: 1 });
  return calls;
}
