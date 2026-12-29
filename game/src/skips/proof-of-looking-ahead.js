// What `node tools/prove.mjs 400 8` printed: the same skip twice, same hand; one reads the shade, one forgets the sun.
export const LOOKING_AHEAD = { matches: 400, ends: 8, won: 238 };

// The figure as a player would say it: so many matches in five.
export function winsInFive({ won, matches } = LOOKING_AHEAD) {
  return Math.round(5 * won / matches);
}
