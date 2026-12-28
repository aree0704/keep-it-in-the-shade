// Follows the edges of a coming shade across the sheet, so that they can be dotted on the ice.
export function edgesAcrossTheSheet(shade) {
  const tracks = [];
  for (let x = -2.5; x <= 2.501; x += 0.125) {
    const found = [];
    let before = shade.sunAt(x, -31) < 0.5;
    for (let y = -30.9; y <= 2.5; y += 0.1) {
      const now = shade.sunAt(x, y) < 0.5;
      if (now !== before) found.push(y - 0.05);
      before = now;
    }
    for (const y of found) {
      const track = tracks.find((t) => Math.abs(t.x - x) < 0.2 && Math.abs(t.points[t.points.length - 1][1] - y) < 0.75);
      if (track) { track.points.push([x, y]); track.x = x; } else tracks.push({ x, points: [[x, y]] });
    }
  }
  return tracks.map((t) => t.points).filter((p) => p.length > 6);
}
