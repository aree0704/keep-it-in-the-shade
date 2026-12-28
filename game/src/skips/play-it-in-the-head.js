// Plays a throw without drawing it, on the present ice with the present stones: used for odds, for computer skips and for the shadow of a shot.
import { slideTheStone } from '../rules/stone-slides-slows-and-curls-late.js';
import { knockStones } from '../rules/one-stone-knocks-another.js';
import { playUntilAllRest } from '../rules/stone-rests-where-friction-stops-it.js';
import { polishAt } from '../rules/brush-trail-polishes-a-lane.js';
import { breaksTheGuardRule, guardsUnderProtection } from '../rules/free-guard-zone.js';

const physics = { slide: slideTheStone, knock: knockStones };
const HACK = -38.41;
const RELEASE = -28.35;

// The stone as it is let go at the near hog line, on its way to the broom.
export function deliveryOf(thrown) {
  const run = -HACK;
  const length = Math.hypot(thrown.broom, run);
  const line = (thrown.broom + (thrown.lineError ?? 0)) / run;
  return {
    x: line * (RELEASE - HACK), y: RELEASE,
    vx: thrown.speed * line / Math.hypot(1, line), vy: thrown.speed / Math.hypot(1, line),
    spin: thrown.turn * 0.75, angle: 0, luck: thrown.luck ?? 0, inPlay: true, length,
  };
}

export function playInTheHead(situation, thrown, { dt = 1 / 24, sweep = 0, keepPath = false } = {}) {
  const stone = Object.assign(deliveryOf(thrown), { side: situation.side, id: 'thrown' });
  const others = [];
  for (const s of situation.stones) {
    if (s.inPlay) others.push({ x: s.x, y: s.y, vx: 0, vy: 0, spin: 0, angle: 0, luck: 0, inPlay: true, side: s.side, id: s.id });
  }
  const guarded = guardsUnderProtection(others, situation.stonesPlayed, situation.side);
  const ice = situation.ice;
  const world = {
    stones: [stone, ...others],
    polishAt: (x, y) => polishAt(ice, x, y),
    sweptFor: sweep > 0 ? (s) => (s === stone && s.y > SWEPT_FROM && s.y < 0.6 ? sweep : 0) : null,
  };
  const path = keepPath ? [[stone.x, stone.y]] : null;
  playUntilAllRest(world, physics, keepPath ? () => path.push([stone.x, stone.y]) : null, dt);
  if (breaksTheGuardRule(guarded)) {
    for (const s of others) { const was = situation.stones.find((o) => o.id === s.id); Object.assign(s, { x: was.x, y: was.y, inPlay: true }); }
    stone.inPlay = false;
    return { stones: world.stones, thrown: stone, path, ruleBroken: true };
  }
  return { stones: world.stones, thrown: stone, path, ruleBroken: false };
}

export const SWEPT_FROM = -22;

// The stone alone on the ice, from any state: where it rests, or its x when it passes a line.
export function slideAlone(start, ice, { dt = 1 / 24, sweep = 0, untilY = Infinity, path = null } = {}) {
  const stone = { ...start };
  for (let i = 0; i < 2400; i++) {
    const beforeX = stone.x;
    const beforeY = stone.y;
    if (path) path.push([stone.x, stone.y]);
    const swept = sweep > 0 && stone.y > SWEPT_FROM && stone.y < 0.6 ? sweep : 0;
    const going = slideTheStone(stone, polishAt(ice, stone.x, stone.y), dt, swept);
    if (stone.y >= untilY) {
      const share = (untilY - beforeY) / (stone.y - beforeY);
      return { x: beforeX + (stone.x - beforeX) * share, y: untilY, passed: true };
    }
    if (!going || stone.y > 6) break;
  }
  return { x: stone.x, y: stone.y, passed: false };
}
