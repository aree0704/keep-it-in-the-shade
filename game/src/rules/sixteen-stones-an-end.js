// An end is sixteen stones, eight a side in turn; the side without the hammer begins and the hammer stone is the last.
export function whoThrows(stonesPlayed, hammer) {
  const first = hammer === 'red' ? 'gold' : 'red';
  return stonesPlayed % 2 === 0 ? first : hammer;
}

export const STONES_A_SIDE = 8;
export const STONES_AN_END = 16;

export function isHammerStone(stonesPlayed) {
  return stonesPlayed === STONES_AN_END - 1;
}

export function stonesLeft(stonesPlayed, side, hammer) {
  const left = STONES_AN_END - stonesPlayed;
  return side === hammer ? Math.ceil(left / 2) : Math.floor(left / 2);
}

export function newStone(side, number) {
  return { id: `${side}-${number}`, side, number, x: 0, y: 0, vx: 0, vy: 0, spin: 0, angle: 0, inPlay: false };
}
