// One day on one loch: from the hour and the bank it makes the shade over the sheet, and remembers what it has made.
import { sunOverTheLoch } from '../sun-and-shade/sun-over-the-loch.js';
import { shadeOverTheSheet } from '../sun-and-shade/shade-of-trees-and-tower.js';
import { SHEET } from '../rules/sheet-house-and-hog-lines.js';

export function dayOnTheLoch(loch, ends) {
  return {
    loch, ends, from: loch.from, to: loch.to,
    known: new Map(),
    sunAt: (hour) => sunOverTheLoch(hour, loch),
    shadeAt: (hour) => shadeOverTheSheet(sunOverTheLoch(hour, loch), loch.casters, SHEET),
  };
}
