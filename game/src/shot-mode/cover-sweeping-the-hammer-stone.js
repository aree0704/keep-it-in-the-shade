// Shot 1, the cover: the hammer stone of a late end comes in behind the brushes and bends round a guard.
import { lochById } from '../lochs/twelve-lochs.js';
import { rivalById } from '../skips/eight-rival-skips.js';
import { hourNow } from '../match/whole-match.js';
import { matchAtEnd, playCall, playList } from './scripted-player.js';
import { brushReading, restFromHere, twinWithoutBrushes, whatTheBrushesChanged } from '../play/what-the-brushes-changed.js';
import { whereItWouldHaveStopped } from '../play/the-stone-nobody-swept.js';
import { diceOfTheDay } from '../skips/dice-of-the-day.js';
import { onTheScreen } from '../camera/where-the-camera-stands.js';
import { nameOfCall } from '../play/call-from-the-mouse.js';

const HOOK = 'SWEPT ICE STAYS FAST UNTIL THE SUN FINDS IT';

export const coverShot = {
  play(seed, asked) {
    const match = matchAtEnd({ loch: lochById(asked.get('loch') ?? 'longwood'), ends: 8, seed: seed + 3, hammer: 'red', end: Number(asked.get('end') ?? 6) });
    match.ice.polish.fill(0);
    match.hammer = 'red';
    playList(match, [
      { kind: 'draw', x: 0.38, y: 0.4, turn: 1 }, { kind: 'draw', x: 1.2, y: 0.2, turn: 1 },
      { kind: 'draw', x: -0.38, y: 0.95, turn: 1 }, { kind: 'guard', x: -0.38, y: -4.5, turn: -1 },
      { kind: 'draw', x: 0.9, y: 0.95, turn: 1, skip: 1 },
      // The last stone before the hammer: its lane runs on into the sun, which is taking that part of it now.
      { kind: 'draw', x: -1.35, y: 0.1, turn: 1, swept: true, brush: [-24, 0.4] },
    ]);
    match.stonesPlayed = 15;
    const call = { kind: 'draw', x: 0.02, y: -0.12, turn: -1, swept: true };
    let twin = null;
    const at = Number(asked.get('at') ?? -0.62);
    const { thrown, run } = playCall(match, call, { brush: [-24, 1], until: (r) => { twin ??= twinWithoutBrushes(r, match.ice); return r.stone.y > at; } });
    const path = [];
    const coming = restFromHere(run.stone, match.ice, path);
    const changed = whatTheBrushesChanged(twin, coming, [...run.path, ...path]);
    return {
      match, rival: rivalById('bracken'), hour: hourNow(match), hook: HOOK, counts: true, nextShade: false, panels: { board: true, gauge: true, map: false },
      camera: (asked.get('camera') ?? '0.75,7.0,4.2,-0.1,0,-1.95,41').split(',').map(Number),
      view: { side: 'red', broom: thrown.broom, stone: run.stone, sweeping: true, offset: 0, brushes: 2, phase: 'running', time: 0.37, seconds: run.seconds, skipAt: [2.3, 0.85, -1.85], otherSkipAt: [2.2, 3.4] },
      dress({ show, stage }) {
        whereItWouldHaveStopped(show.lines, twin, -9);
        const tag = (kind, words, x, y) => {
          const place = onTheScreen(stage.camera, x, 0, y, innerWidth, innerHeight);
          const one = document.createElement('div');
          one.className = kind;
          one.textContent = words;
          one.style.cssText = `left:${place.x}px;top:${place.y}px`;
          document.getElementById('skip-shouts').append(one);
        };
        tag('unswept', 'STOPS HERE UNSWEPT', twin.rest.x - 0.24, twin.rest.y);
        tag('sun', 'THE SUN TAKES IT', -2.62, -1.35);
        tag('shade', 'THE SHADE KEEPS IT', 1.62, -3.55);
        // The rime the brushes throw up, seen a tenth of a second after the stroke.
        const dice = diceOfTheDay(match.seed);
        for (const side of [-0.16, 0.16]) show.life.breath.dust(run.stone.x + side, run.stone.y + 0.36, 26, 0.55, dice.roll);
        show.life.breath.move(0.11);
        show.panels.gauge.show({ speed: run.thrown.speed, called: thrown.speed, shot: nameOfCall(call), note: 'HAMMER STONE', sweepers: match.sweepers.red, reading: brushReading(changed) });
      },
    };
  },
};
