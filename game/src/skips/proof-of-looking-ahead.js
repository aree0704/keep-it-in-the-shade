// What `node tools/prove.mjs 400 8` printed: the same skip twice, same hand; one reads the shade, one forgets the sun.
export const LOOKING_AHEAD = { matches: 400, ends: 8, won: 240 };

export function winsInAHundred({ won, matches } = LOOKING_AHEAD) {
  return Math.round(100 * won / matches);
}
