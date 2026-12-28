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
      { kind: 'guard', x: 0.42, y: -3.0, turn: 1 }, { kind: 'draw', x: -0.95, y: -0.35, turn: -1 },
      { kind: 'draw', x: 0.35, y: 0.42, turn: 1 }, { kind: 'draw', x: 1.12, y: 0.55, turn: 1, brush: [-24, -4.4] },
      { kind: 'draw', x: -0.42, y: 0.72, turn: -1 }, { kind: 'guard', x: -0.95, y: -2.5, turn: -1 },
    ]);
    match.stonesPlayed = 15;
    const call = { kind: 'draw', x: 0.02, y: -0.12, turn: -1, swept: true };
    let twin = null;
    const at = Number(asked.get('at') ?? -3.9);
    const { thrown, run } = playCall(match, call, { brush: [-24, 1], until: (r) => { twin ??= twinWithoutBrushes(r, match.ice); return r.stone.y > at; } });
    const path = [];
    const coming = restFromHere(run.stone, match.ice, path);
    const changed = whatTheBrushesChanged(twin, coming, [...run.path, ...path]);
    return {
      match, rival: rivalById('bracken'), hour: hourNow(match), hook: HOOK, counts: true,
      camera: [-2.3, 8.0, 4.5, 0.1, 0, -1.72, 36],
      view: { side: 'red', broom: thrown.broom, stone: run.stone, sweeping: true, offset: 0, brushes: 2, phase: 'running', time: 0.37, seconds: run.seconds, skipAt: [1.95, 1.05, -1.9] },
      dress({ show }) {
        show.lines.lay('twin', twin.path.filter((p, i) => i % 10 === 0 && p[1] > run.stone.y - 0.2), { color: '#ffffff', wide: 0.05, dash: [0.12, 0.1], strength: 0.95 });
        show.panels.gauge.show({ speed: run.thrown.speed, called: thrown.speed, shot: nameOfCall(call), note: 'HAMMER STONE', sweepers: match.sweepers.red, reading: brushReading(changed) });
      },
    };
  },
};
