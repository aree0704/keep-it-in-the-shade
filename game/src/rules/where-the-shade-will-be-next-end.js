// Looks ahead on the day: where the shade will lie at a coming end, so a lane can be swept where it will still be kept.
export function shadeAtEnd(day, end, stonesPlayed = 0) {
  const place = `${end}:${stonesPlayed}`;
  if (!day.known.has(place)) day.known.set(place, day.shadeAt(hourOfDay(day, end, stonesPlayed)));
  return day.known.get(place);
}

export function hourOfDay(day, end, stonesPlayed = 0) {
  const anEnd = (day.to - day.from) / day.ends;
  return day.from + anEnd * (end - 1 + stonesPlayed / 18);
}

// The stretches of the sheet that lie in the shade along one line x, as pairs of y from hack to back line.
export function shadedStretches(shade, x, from = -30, to = 2) {
  const stretches = [];
  let start = null;
  for (let y = from; y <= to + 1e-6; y += 0.25) {
    const shaded = shade.sunAt(x, y) < 0.5;
    if (shaded && start === null) start = y;
    if (!shaded && start !== null) { stretches.push([start, y]); start = null; }
  }
  if (start !== null) stretches.push([start, to]);
  return stretches;
}

// The posts on the bank: for each end, the place of the shade edge that crosses the sheet nearest to the house.
export function shadePosts(day) {
  const posts = [];
  for (let end = 1; end <= day.ends; end++) {
    const edges = shadedStretches(shadeAtEnd(day, end), 0).flat().filter((y) => y > -29.5 && y < 1.9);
    if (edges.length) posts.push({ end, y: edges.reduce((a, b) => (Math.abs(b + 4) < Math.abs(a + 4) ? b : a)), edges });
  }
  return posts;
}

export function staysShadedUntilTheHammer(day, end, x, y) {
  return 1 - shadeAtEnd(day, end, 15).sunAt(x, y);
}
