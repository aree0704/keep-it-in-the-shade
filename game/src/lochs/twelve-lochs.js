// Twelve lochs, twelve timetables of shade: what stands on the bank, which way the sheet points, from which hour to which.
export const LOCHS = [
  loch('tower', 'Tower Loch', 122, 10.4, 15, 'The wood keeps the hack end; the old tower reaches for the rings.',
    [wood(9.5, -27, -8.5, 15), tower(9, -1.6, 2, 16)]),
  loch('longwood', 'Long Wood', 118, 10.2, 15, 'One long shade that walks slowly up to the house.',
    [wood(9, -30, -3, 16)]),
  loch('noongap', 'Noon Gap', 112, 10, 15, 'A gap between two woods lets the sun through at midday.',
    [wood(9, -29, -14, 15), wood(9, -7, 6, 15)]),
  loch('clockhand', 'Clock Hand', 100, 10, 15, 'One tall tower, one narrow shade: it turns like the hand of a clock.',
    [tower(8.5, -9, 2.6, 22), wood(16, -36, -28, 12)]),
  loch('twice', 'Twice Shaded', 125, 10, 15.2, 'Two shades, and an hour of sun between them.',
    [wood(9, -24, -13, 14), wood(10, -4, 1, 17), tower(8, -8.5, 1.4, 12)]),
  loch('retreat', 'Turnback', 238, 10, 15, 'In the morning the house is shaded; by the last end it is bare.',
    [wood(-9, -16, 4, 15)]),
  loch('henhill', 'Hen Hill', 120, 10, 15, 'A round hill, a round shade, wide in the morning and gone by three.',
    [hill(16, -12, 12, 11), wood(9, 0, 5, 12)]),
  loch('millers', "Miller's Dam", 230, 10, 15.2, 'The mill and its poplars: stripes of shade, close together.',
    [tower(-8.5, -4, 2.6, 13), poplar(-9, -9.5), poplar(-9, -13), poplar(-9, -16.5), poplar(-9, -20), poplar(-9, -23.5)]),
  loch('narrows', 'The Narrows', 60, 10, 14.8, 'Steep banks on both sides: the sun looks in for two ends only.',
    [wood(8, -34, -11, 18), wood(8, -5, 7, 18), wood(-9, -20, 4, 14)]),
  loch('crows', 'Crow Wood', 135, 10.3, 15.2, 'The shade comes last to the rings, and stays.',
    [wood(8.5, -22, 0, 17), tower(8, 3.5, 1.6, 12)]),
  loch('sisters', 'Three Sisters', 128, 10, 15, 'Three towers, three hands: count which one comes when.',
    [tower(9, -20, 2.4, 17), tower(9, -11, 2, 15), tower(9, -2, 1.7, 14)]),
  loch('longday', 'Last Light', 110, 11, 15.6, 'A late start, a low sun and shades as long as the loch.',
    [wood(12, -28, -12, 14), tower(10, -4.5, 2.2, 15), wood(12, 2, 8, 12)]),
];

function loch(id, name, heading, from, to, says, groups) {
  return { id, name, heading, from, to, says, casters: groups.flat() };
}

export function lochById(id) {
  return LOCHS.find((l) => l.id === id) ?? LOCHS[0];
}

function wood(x, fromY, toY, height) {
  const trees = [];
  const step = 1.55;
  const count = Math.max(2, Math.round((toY - fromY) / step) + 1);
  for (let i = 0; i < count; i++) {
    const wobble = Math.sin(i * 12.9898 + x * 3.1) * 0.5 + 0.5;
    trees.push({
      kind: 'pine', shape: 0, x: x + Math.sign(x) * (i % 3) * 1.7 + wobble * 0.5,
      y: fromY + (toY - fromY) * i / (count - 1), radius: 2 + wobble * 0.6, height: height * (0.82 + wobble * 0.3),
    });
  }
  return trees;
}

function poplar(x, y) {
  return { kind: 'pine', shape: 0, x, y, radius: 1.25, height: 17 };
}

function tower(x, y, radius, height) {
  return { kind: 'tower', shape: 1, x, y, radius, height };
}

function hill(x, y, radius, height) {
  return { kind: 'hill', shape: 2, x, y, radius, height };
}
