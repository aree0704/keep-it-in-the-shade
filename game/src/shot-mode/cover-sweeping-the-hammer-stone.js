// Shot 1, the cover: the hammer stone of a late end comes in behind the brushes and bends round a guard.
import { lochById } from '../lochs/twelve-lochs.js';
import { rivalById } from '../skips/eight-rival-skips.js';
import { hourNow } from '../match/whole-match.js';
import { matchAtEnd, playCall, playList } from './scripted-player.js';
import { brushReading, restFromHere, twinWithoutBrushes, whatTheBrushesChanged } from '../play/what-the-brushes-changed.js';
import { nameOfCall } from '../play/call-from-the-mouse.js';

const HOOK = 'SWEPT ICE STAYS FAST UNTIL THE SUN FINDS IT';

export const coverShot = {
  play(seed, asked) {
    const match = matchAtEnd({ loch: lochById(asked.get('loch') ?? 'longwood'), ends: 8, seed: seed + 4, hammer: 'red', end: Number(asked.get('end') ?? 6) });
    match.ice.polish.fill(0);
    match.hammer = 'red';
    playList(match, [
      { kind: 'draw', x: -1.3, y: -0.1, turn: 1, swept: true, brush: [-24, 0.4] }, { kind: 'draw', x: 1.15, y: -0.35, turn: 1 },
      { kind: 'draw', x: 0.38, y: 0.4, turn: 1 }, { kind: 'guard', x: -0.38, y: -4.5, turn: -1 },
      { kind: 'draw', x: -0.38, y: 0.95, turn: 1 }, { kind: 'draw', x: 0.9, y: 0.95, turn: 1 },
    ]);
    match.stonesPlayed = 15;
    const call = { kind: 'draw', x: 0.02, y: -0.12, turn: -1, swept: true };
    let twin = null;
    const at = Number(asked.get('at') ?? -2.45);
    const { thrown, run } = playCall(match, call, { brush: [-24, 1], until: (r) => { twin ??= twinWithoutBrushes(r, match.ice); return r.stone.y > at; } });
    const path = [];
    const coming = restFromHere(run.stone, match.ice, path);
    const changed = whatTheBrushesChanged(twin, coming, [...run.path, ...path]);
    return {
      match, rival: rivalById('bracken'), hour: hourNow(match), hook: HOOK, counts: true, nextShade: false,
      camera: [-0.35, 7.4, 3.9, 0.22, 0, -1.62, 38],
      view: { side: 'red', broom: thrown.broom, stone: run.stone, sweeping: true, offset: 0, brushes: 2, phase: 'running', time: 0.37, seconds: run.seconds, skipAt: [2.0, 0.95, -2.2] },
      dress({ show }) {
        show.lines.lay('twin', twin.path.filter((p, i) => i % 10 === 0 && p[1] > run.stone.y - 0.2), { color: '#ffffff', wide: 0.05, dash: [0.12, 0.1], strength: 0.95 });
        show.panels.gauge.show({ speed: run.thrown.speed, called: thrown.speed, shot: nameOfCall(call), note: 'HAMMER STONE', sweepers: match.sweepers.red, reading: brushReading(changed) });
      },
    };
  },
};
