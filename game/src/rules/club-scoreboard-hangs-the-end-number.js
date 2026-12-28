// The club scoreboard: points run along the middle, and each side hangs the number of the end under the total it has reached.
export function hangTheCards(card) {
  const total = { red: 0, gold: 0 };
  const board = { red: [], gold: [], blanks: [], total };
  for (const e of card) {
    if (!e.side) { board.blanks.push(e.end); continue; }
    total[e.side] += e.points;
    board[e.side].push({ under: total[e.side], end: e.end });
  }
  return board;
}

export function pointsAlongTheMiddle(board, atLeast = 10) {
  const most = Math.max(atLeast, board.total.red + 1, board.total.gold + 1);
  return Array.from({ length: Math.min(16, most) }, (_, i) => i + 1);
}

export function plainScore(match) {
  return `RED ${match.score.red}, GOLD ${match.score.gold}`;
}
