// After a knock every stone that flies draws streaks of rime behind it, as long as the way it really went in the last moment.
const STRANDS = [[-0.105, 0.62, 0.03], [-0.035, 1, 0.042], [0.04, 0.84, 0.036], [0.11, 0.55, 0.03]];
const SLOWEST = 0.55;
const LONGEST = 0.85;

export function streaksAfterAKnock(lines) {
  const ways = new Map();
  const names = (id) => ['wide', ...STRANDS.keys()].map((n) => `streak-${id}-${n}`);
  const lift = (id) => { for (const name of names(id)) lines.lift(name); ways.delete(id); };
  return {
    knock(...stones) { for (const s of stones) ways.set(s.id, [[s.x, s.y]]); },
    // Once a frame, or once for a still: the way grows with the stone and is let go when the stone slows.
    follow(stones) {
      for (const [id, way] of [...ways]) {
        const stone = stones.find((s) => s.id === id);
        if (!stone?.inPlay || Math.hypot(stone.vx, stone.vy) < SLOWEST) { lift(id); continue; }
        const [lastX, lastY] = way[way.length - 1];
        if (Math.hypot(stone.x - lastX, stone.y - lastY) < 0.02) continue;
        way.push([stone.x, stone.y]);
        while (way.length > 2 && lengthOf(way) > LONGEST) way.shift();
        const [wide, ...strands] = names(id);
        lines.lay(wide, way, { color: '#eaf6ff', wide: 0.27, strength: 0.42, fade: 0.9, height: 0.007 });
        strands.forEach((name, i) => {
          const [aside, share, thick] = STRANDS[i];
          lines.lay(name, besideTheWay(way, aside, share), { color: '#ffffff', wide: thick, strength: 0.95, fade: 0.8, height: 0.009 });
        });
      }
    },
    lift() { for (const id of [...ways.keys()]) lift(id); },
  };
}

function lengthOf(way) {
  return way.reduce((sum, p, i) => sum + (i ? Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) : 0), 0);
}

// The last `share` of the way, moved sideways: one strand of the streak.
function besideTheWay(way, aside, share) {
  const [ax, ay] = way[0];
  const [bx, by] = way[way.length - 1];
  const length = Math.hypot(bx - ax, by - ay) || 1;
  const nx = -(by - ay) / length * aside;
  const ny = (bx - ax) / length * aside;
  const start = [ax + (bx - ax) * (1 - share), ay + (by - ay) * (1 - share)];
  const kept = way.filter((p) => (p[0] - start[0]) * (bx - ax) + (p[1] - start[1]) * (by - ay) > 0);
  return [start, ...kept].map(([x, y]) => [x + nx, y + ny]);
}
