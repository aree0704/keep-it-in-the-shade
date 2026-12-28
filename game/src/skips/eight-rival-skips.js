// Eight rival skips, eight clubs of animals: each plays the same ice in a way of its own, not just better or worse.
export const RIVAL_SKIPS = [
  skip('bracken', 'Bracken', 'badger', 'Holds the centre', 'Guards every lane it sweeps and makes you come round.',
    { guards: 1.9, draws: 1.1, hits: 0.5 }, 0.16, true, 1.3),
  skip('pip', 'Pip', 'puffin', 'Knocks everything', 'Plays take-outs from the first stone to the last.',
    { guards: 0.1, draws: 0.5, hits: 2.2 }, 0, false, 1.25),
  skip('morag', 'Morag', 'highland cow', 'Steals your lanes', 'Hardly sweeps: it draws down the road you made.',
    { guards: 0.8, draws: 1.8, hits: 0.7 }, 0.02, true, 1.1),
  skip('sorrel', 'Sorrel', 'seal', 'Draws all day', 'A soft hand: draw after draw to the four-foot.',
    { guards: 0.9, draws: 2, hits: 0.5 }, 0.08, true, 0.95),
  skip('fergus', 'Fergus', 'fox', 'Freezes and taps', 'Lies against your best stone and dares you to move it.',
    { guards: 1, draws: 1.6, hits: 0.8 }, 0.08, true, 0.9),
  skip('hazel', 'Hazel', 'hare', 'Reads the clock', 'Sweeps for the end after this one.',
    { guards: 1.1, draws: 1.2, hits: 1 }, 0.24, true, 0.88),
  skip('tam', 'Tam', 'hedgehog', 'Blanks until it hurts', 'Keeps the hammer until it can take two.',
    { guards: 0.5, draws: 1, hits: 1.6 }, 0.06, true, 0.8),
  skip('isla', 'Isla', 'owl', 'Champion of the lochs', 'Does all of it, and looks three ends ahead.',
    { guards: 1.1, draws: 1.1, hits: 1.1 }, 0.2, true, 0.66),
];

function skip(id, name, animal, way, says, taste, lanes, looksAtTheShade, shakes) {
  return { id, name, animal, way, says, taste, lanes, looksAtTheShade, trials: 10, hand: handThatShakes(shakes) };
}

// The hand's error: weight as a share of the speed, line in metres at the tee, and what the wild frost does.
export function handThatShakes(much) {
  return { weight: 0.0075 * much, line: 0.075 * much, frost: 0.026 };
}

export function rivalById(id) {
  return RIVAL_SKIPS.find((s) => s.id === id) ?? RIVAL_SKIPS[0];
}
