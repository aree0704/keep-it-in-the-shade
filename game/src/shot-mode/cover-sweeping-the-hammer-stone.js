// Shot 1, the cover: the hammer stone of end 6 comes in behind the brushes, round a guard, and its unswept twin stops short.
import { hourNow } from '../match/whole-match.js';
import { HAMMER_CALL, RIVAL, endSixUntilTheHammerStone, theHammerStone } from './one-match-in-four-pictures.js';
import { brushReading, restFromHere, whatTheBrushesChanged } from '../play/what-the-brushes-changed.js';
import { whereItWouldHaveStopped } from '../play/the-stone-nobody-swept.js';
import { theWayTheBrushesMade } from '../play/the-way-the-brushes-made.js';
import { WHILE_YOUR_STONE_RUNS } from '../play/what-to-do-while-it-runs.js';
import { diceOfTheDay } from '../skips/dice-of-the-day.js';
import { onTheScreen } from '../camera/where-the-camera-stands.js';
import { nameOfCall } from '../play/call-from-the-mouse.js';
import { pointsLying } from '../rules/take-out-or-draw-with-true-odds.js';

const HOOK = 'SWEPT ICE STAYS FAST UNTIL THE SUN FINDS IT';
const BRACKEN_STANDS = [-3.05, -3.45, 0.45];

export const coverShot = {
  play(seed, asked) {
    const match = endSixUntilTheHammerStone(seed);
    const at = Number(asked.get('at') ?? -1.12);
    const { thrown, run, twin } = theHammerStone(match, (r) => r.stone.y > at);
    const path = [];
    const coming = restFromHere(run.stone, match.ice, path);
    const changed = whatTheBrushesChanged(twin, coming, [...run.path, ...path]);
    // What the end is worth when this stone comes to rest where it is going.
    const worth = pointsLying(match.stones.map((s) => (s === run.stone ? { ...s, x: coming.x, y: coming.y } : s)), 'red');
    const look = asked.get('look') ?? 'game';
    return {
      match, rival: RIVAL, hour: hourNow(match), look, hook: look === 'game' ? '' : HOOK, counts: look === 'poster', help: look === 'poster' ? '' : WHILE_YOUR_STONE_RUNS, nextShade: false, panels: { board: true, gauge: true, map: false },
      camera: (asked.get('camera') ?? '0.1,7.6,5.0,-0.1,0,-1.95,45.6').split(',').map(Number),
      view: {
        side: 'red', broom: thrown.broom, stone: run.stone, sweeping: true, offset: 0, brushes: 2, phase: 'running', time: 0.37, seconds: run.seconds,
        skipAt: [2.35, 0.3, -0.72], otherSkipAt: BRACKEN_STANDS, waitFartherBack: 7, onlyNextPost: true,
      },
      dress({ show, stage }) {
        whereItWouldHaveStopped(show.lines, twin, -20);
        theWayTheBrushesMade(show.lines, run.path, run.stone, -20);
        // Bracken's skip watches from the side line, both feet on the ice; the onlookers have gone for tea.
        for (const { one } of show.life.watchers) one.root.visible = false;
        stage.footprints.push({ x: BRACKEN_STANDS[0], y: BRACKEN_STANDS[1], radius: 0.42, dark: 0.4 });
        show.life.dog.group.visible = false;
        show.life.kettle.visible = show.life.sled.visible = false;
        // So steeply from above reeds are only scribbles on the snow.
        show.life.reeds.visible = false;
        // The painted board hangs in the corner of the picture already.
        show.life.board.group.visible = false;
        const tag = (kind, words, x, y) => {
          const place = onTheScreen(stage.camera, x, 0, y, innerWidth, innerHeight);
          const one = document.createElement('div');
          one.className = kind;
          one.textContent = words;
          one.style.cssText = `left:${place.x}px;top:${place.y}px`;
          document.getElementById('skip-shouts').append(one);
        };
        // Two ways on the ice, each up to its stone, and one label at the end of the shorter one.
        tag('unswept', `UNSWEPT:\n${changed.farther.toFixed(1)}\u00a0m SHORT`, twin.rest.x - 0.34, twin.rest.y + 0.1);
        // What the skip calls while a stone still needs its brushes, as in play.
        tag('hurry', 'HURRY!', 2.4, -1.3);
        // The rime the brushes throw up, seen a tenth of a second after the stroke.
        const dice = diceOfTheDay(match.seed);
        for (const side of [-0.16, 0.16]) show.life.breath.dust(run.stone.x + side, run.stone.y + 0.36, 22, 0.5, dice.roll);
        show.life.breath.move(0.11);
        show.panels.gauge.show({
          speed: run.thrown.speed, called: thrown.speed, call: HAMMER_CALL, shot: nameOfCall(HAMMER_CALL), note: `STONE ${match.stonesPlayed + 1}, THE LAST: FOR ${worth} POINTS`, // picture 2 is stone 14 of the same end
          sweepers: match.sweepers.red, reading: brushReading(changed),
        });
      },
    };
  },
};
