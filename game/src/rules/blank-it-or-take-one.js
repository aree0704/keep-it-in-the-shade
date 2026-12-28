// The worth of the hammer: the chance to win from a score, the ends left and who throws last, so that a blank can beat a single.
export function chanceToWin(lead, endsLeft, haveHammer) {
  const ends = Math.min(MOST_ENDS, Math.max(0, endsLeft));
  const low = Math.floor(lead);
  const share = lead - low;
  const read = (d) => table()[ends][haveHammer ? 1 : 0][Math.min(FAR, Math.max(-FAR, d)) + FAR];
  return read(low) * (1 - share) + read(low + 1) * share;
}

// How an end goes for the side with the hammer: minus is stolen, nought is blank.
export const HAMMER_ENDS = [[-3, 0.015], [-2, 0.045], [-1, 0.14], [0, 0.12], [1, 0.26], [2, 0.27], [3, 0.1], [4, 0.05]];
const MOST_ENDS = 12;
const FAR = 12;
let made = null;

function table() {
  if (made) return made;
  const last = [[], []];
  for (let d = -FAR; d <= FAR; d++) {
    last[0].push(d > 0 ? 1 : d < 0 ? 0 : 0.35);
    last[1].push(d > 0 ? 1 : d < 0 ? 0 : 0.65);
  }
  made = [last];
  for (let ends = 1; ends <= MOST_ENDS; ends++) {
    const row = [[], []];
    for (let d = -FAR; d <= FAR; d++) {
      let without = 0;
      let withIt = 0;
      for (const [points, share] of HAMMER_ENDS) {
        const up = Math.min(FAR, Math.max(-FAR, d + points)) + FAR;
        const down = Math.min(FAR, Math.max(-FAR, d - points)) + FAR;
        withIt += share * made[ends - 1][points > 0 ? 0 : 1][up];
        without += share * made[ends - 1][points > 0 ? 1 : 0][down];
      }
      row[0].push(without);
      row[1].push(withIt);
    }
    made.push(row);
  }
  return made;
}

export function shouldBlank(lead, endsLeft) {
  return chanceToWin(lead, endsLeft - 1, true) > chanceToWin(lead + 1, endsLeft - 1, false);
}
