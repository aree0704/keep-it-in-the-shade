// A few small signs on the ice, each shown once and never again: what your lane does, who takes it, and what the hammer is.
import { onTheScreen } from '../camera/where-the-camera-stands.js';
import { polishAt } from '../rules/brush-trail-polishes-a-lane.js';

export function signsForANewcomer(saver, camera) {
  const place = document.getElementById('signs-on-the-ice');
  const seen = { ...(saver?.recall('signs') ?? {}) };
  let standing = [];

  function put(kind, words, where, seconds) {
    const sign = document.createElement('div');
    sign.className = kind;
    sign.textContent = words;
    place.append(sign);
    standing.push({ sign, where, left: seconds });
  }
  function once(id) {
    if (seen[id]) return false;
    seen[id] = 1;
    saver?.keep('signs', seen);
    return true;
  }

  return {
    // After your first swept stone: how long the game should wait, so that there is time to read. Nothing to show, no wait.
    laneIsMade(run, ice, shade) {
      const near = run.path.filter(([x, y]) => y > -10 && y < 1 && polishAt(ice, x, y) > 0.4);
      const kept = near.filter(([x, y]) => shade.sunAt(x, y) < 0.3);
      const taken = near.filter(([x, y]) => shade.sunAt(x, y) > 0.7);
      const middle = (points) => points[Math.floor(points.length / 2)];
      // Each half of the rule waits for its own first moment: a lane may lie wholly in the shade or wholly in the sun.
      const showKept = kept.length > 7 && once('kept');
      const showTaken = taken.length > 7 && once('taken');
      if (showKept) put('kept', 'YOUR LANE STAYS FAST IN THE SHADE', () => middle(kept), LONG);
      if (showTaken) put('taken', 'THE SUN TAKES YOUR LANE BACK', () => middle(taken), LONG);
      return showKept || showTaken ? LONG : 0;
    },
    // The first stone that comes up an older lane, whoever threw it.
    stoneRidesALane(stone) {
      if (stone.y > -13 && stone.y < -3 && once('ride')) put('kept', 'IN THE LANE: FASTER, STRAIGHTER', () => [stone.x, stone.y - 0.5], 3);
    },
    // Your first hammer stone.
    hammerInHand() {
      if (once('hammer')) put('hammer', 'THE HAMMER: NOBODY CAN ANSWER THIS STONE', () => [0, 2.1], 7);
    },
    move(dt) {
      if (!standing.length) return;
      for (const one of standing) {
        one.left -= dt;
        const at = onTheScreen(camera, one.where()[0], 0.05, one.where()[1], innerWidth, innerHeight);
        const half = one.sign.offsetWidth / 2 + 8;
        one.sign.style.left = `${Math.round(Math.max(half, Math.min(innerWidth - half, at.x)))}px`;
        one.sign.style.top = `${Math.round(at.y)}px`;
        if (one.left <= 0) one.sign.remove();
      }
      standing = standing.filter((one) => one.left > 0);
    },
    lift() {
      for (const one of standing) one.sign.remove();
      standing = [];
    },
  };
}

const LONG = 5;
