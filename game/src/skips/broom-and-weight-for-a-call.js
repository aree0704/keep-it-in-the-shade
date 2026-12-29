// Turns a call (guard, draw, freeze, tap, hit, peel) into the broom and the weight that make it on the present ice.
import { deliveryOf, slideAlone } from './play-it-in-the-head.js';

export function broomAndWeight(call, situation) {
  const sweep = call.swept ? SWEPT_SHARE : 0;
  if (call.kind === 'through') return { broom: call.x, speed: 3.1, turn: call.turn };
  if (STOPPING.has(call.kind)) return toRestAt(call.x, call.y, call.turn, situation.ice, sweep);
  const speed = call.speed ?? (call.kind === 'tap' ? tapWeight(call, situation.ice) : HITTING_SPEED[call.kind]);
  return toPassThrough(call.x, call.y, speed, call.turn, situation.ice, sweep);
}

export const STOPPING = new Set(['draw', 'guard', 'freeze']);
export const HITTING_SPEED = { hit: 2.7, peel: 3.35 };
export const SWEPT_SHARE = 0.68;

// A tap moves a stone up to the tee, or a little way back when it lies there already. The knock keeps about three quarters of the way.
function tapWeight(call, ice) {
  const stoneY = call.y + 0.28;
  const push = Math.max(0.7, -0.1 - stoneY);
  return toRestAt(call.x, call.y + push / 0.75, call.turn, ice, 0).speed;
}

function toRestAt(x, y, turn, ice, sweep) {
  let speed = 2.05 * Math.pow((y + 28.35) / 28.35, 0.4) * (sweep ? 0.965 : 1);
  let broom = x - turn * 1.45;
  for (let i = 0; i < 7; i++) {
    const rest = slideAlone(deliveryOf({ broom, speed, turn }), ice, { sweep });
    const missX = rest.x - x;
    const missY = rest.y - y;
    if (Math.abs(missX) < 0.015 && Math.abs(missY) < 0.02) break;
    broom -= missX * 0.95;
    speed -= missY * speed / (2.5 * Math.max(8, rest.y + 28.35));
    speed = Math.min(2.6, Math.max(1.6, speed));
  }
  return { broom: clampBroom(broom), speed, turn };
}

function toPassThrough(x, y, speed, turn, ice, sweep) {
  let broom = x - turn * 0.6;
  for (let i = 0; i < 5; i++) {
    const at = slideAlone(deliveryOf({ broom, speed, turn }), ice, { sweep, untilY: y });
    const miss = at.x - x;
    if (Math.abs(miss) < 0.008) break;
    broom -= miss * 0.97;
  }
  return { broom: clampBroom(broom), speed, turn };
}

function clampBroom(broom) {
  return Math.min(2.4, Math.max(-2.4, broom));
}
