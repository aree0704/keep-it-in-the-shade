// Shot 1, the cover: the hammer stone of end 6 comes in behind the brushes, round a guard, and its unswept twin stops short.
import { hourNow } from '../match/whole-match.js';
import { HAMMER_CALL, RIVAL, endSixUntilTheHammerStone, theHammerStone } from './one-match-in-four-pictures.js';
import { brushReading, restFromHere, whatTheBrushesChanged } from '../play/what-the-brushes-changed.js';
import { whereItWouldHaveStopped } from '../play/the-stone-nobody-swept.js';
import { bracketBetween, ringWhereItRests, theWayTheBrushesMade } from '../play/the-way-the-brushes-made.js';
import { diceOfTheDay } from '../skips/dice-of-the-day.js';
import { onTheScreen } from '../camera/where-the-camera-stands.js';
import { nameOfCall } from '../play/call-from-the-mouse.js';

const HOOK = 'SWEPT ICE STAYS FAST UNTIL THE SUN FINDS IT';

export const coverShot = {
  play(seed, asked) {
    const match = endSixUntilTheHammerStone(seed);
    const at = Number(asked.get('at') ?? -1.12);
    const { thrown, run, twin } = theHammerStone(match, (r) => r.stone.y > at);
    const path = [];
    const coming = restFromHere(run.stone, match.ice, path);
    const changed = whatTheBrushesChanged(twin, coming, [...run.path, ...path]);
    return {
      match, rival: RIVAL, hour: hourNow(match), hook: HOOK, counts: true, nextShade: false, panels: { board: true, gauge: true, map: false },
      camera: (asked.get('camera') ?? '0.1,8.7,4.3,-0.1,0,-1.42,38.6').split(',').map(Number),
      view: {
        side: 'red', broom: thrown.broom, stone: run.stone, sweeping: true, offset: 0, brushes: 2, phase: 'running', time: 0.37, seconds: run.seconds,
        skipAt: [2.35, 0.3, -0.72], otherSkipAt: [2.2, 3.4], onlyNextPost: true,
      },
      dress({ show, stage }) {
        whereItWouldHaveStopped(show.lines, twin, -20);
        theWayTheBrushesMade(show.lines, run.path, run.stone, -20);
        // One of Bracken's club has come down to the edge of the ice to see it; the rest have gone for tea.
        for (const { one, n } of show.life.watchers) {
          one.root.visible = n === 2;
          if (n === 2) one.root.position.set(Math.sign(one.root.position.x) * 3.2, 0.025, 2.75);
        }
        const [guest] = show.life.watchers.filter(({ one }) => one.root.visible);
        guest.one.root.rotation.y = Math.atan2(-Math.sign(guest.one.root.position.x) * 4.75, -2.95);
        // The planks lie along the side line, whichever way their guest is turned.
        guest.planks.rotation.y = -guest.one.root.rotation.y;
        stage.footprints.push({ x: guest.one.root.position.x, y: -guest.one.root.position.z, radius: 0.55, dark: 0.45 });
        // The dog has come along and sits beside the planks, looking at the rings.
        const dog = show.life.dog.group;
        const [dogAside, dogBack] = [4.65, 2.95];
        dog.position.set(Math.sign(guest.one.root.position.x) * dogAside, 0.03, dogBack);
        dog.rotation.y = -2.6;
        dog.scale.setScalar(1.5);
        stage.footprints.push({ x: dog.position.x, y: -dogBack, radius: 0.3, dark: 0.4 });
        show.life.kettle.visible = false;
        // The painted board hangs in the corner of the picture already.
        show.life.board.group.visible = false;
        const beside = twin.rest.x - 1.02;
        bracketBetween(show.lines, twin.rest, coming, beside);
        ringWhereItRests(show.lines, coming);
        const tag = (kind, words, x, y) => {
          const place = onTheScreen(stage.camera, x, 0, y, innerWidth, innerHeight);
          const one = document.createElement('div');
          one.className = kind;
          one.textContent = words;
          one.style.cssText = `left:${place.x}px;top:${place.y}px`;
          document.getElementById('skip-shouts').append(one);
        };
        // On two lines it leaves the sun's sign on the bank free.
        tag('unswept', 'WITHOUT\nBRUSHES', twin.rest.x - 0.3, twin.rest.y - 0.12);
        tag('farther', `+${changed.farther.toFixed(1)}\u00a0m`, beside - 0.32, (twin.rest.y + coming.y) / 2 - 0.75);
        // What the skip calls while a stone still needs its brushes, as in play.
        tag('hurry', 'HURRY!', 2.4, -1.3);
        // The rime the brushes throw up, seen a tenth of a second after the stroke.
        const dice = diceOfTheDay(match.seed);
        for (const side of [-0.16, 0.16]) show.life.breath.dust(run.stone.x + side, run.stone.y + 0.36, 22, 0.5, dice.roll);
        show.life.breath.move(0.11);
        show.panels.gauge.show({
          speed: run.thrown.speed, called: thrown.speed, call: HAMMER_CALL, shot: nameOfCall(HAMMER_CALL), note: 'HAMMER STONE',
          sweepers: match.sweepers.red, reading: brushReading(changed),
        });
      },
    };
  },
};
