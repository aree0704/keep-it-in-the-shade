// Thirty-six last stones, from plain to rare. The number sets the ice; the goal is what tools/solve-problems.mjs proves can be scored.
const LIST = [
  [69, 1, 'A tap home'], [153, 1, 'Past the crowd'], [42, 2, 'Bump and stay'], [26, 2, 'The long way in'], [52, 1, 'Behind the tee'], [64, 2, 'Quiet weight'],
  [19, 2, 'Clear the button'], [34, 2, 'Around the wing'], [36, 2, 'Sweep it there'], [20, 2, 'Down the old lane'], [22, 1, 'Back wall'], [94, 2, 'Hit and lie'],
  [12, 2, 'Knock on the door'], [53, 3, 'Three for the brave'], [67, 3, 'Wide and hard'], [98, 1, 'One hole only'], [101, 3, 'Out goes the best'], [118, 2, 'Left of everything'],
  [102, 1, 'Deep draw'], [5, 3, 'Peel for three'], [88, 1, 'Button or nothing'], [86, 2, 'Short of the crowd'], [54, 2, 'Thin on the left'], [57, 3, 'Push it over'],
  [75, 3, 'Far corner'], [130, 2, 'Straight through frost'], [71, 3, 'The stone behind'], [121, 2, 'To the back ring'], [39, 1, 'Round two guards'], [58, 3, 'Both of them out'],
  [61, 2, 'Narrow gate'], [112, 1, 'Needle'], [8, 2, 'The Narrows'], [14, 3, 'Noon gap'], [66, 3, 'Hen Hill nudge'], [68, 2, 'The last lane'],
];

export const LAST_STONE_PROBLEMS = LIST.map(([seed, goal, name]) => ({ seed, goal, name, goalText: `Score ${['', 'one', 'two', 'three', 'four'][goal]}` }));
