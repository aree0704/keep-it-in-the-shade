// Shot 4, the count: the stick lies over two stones, the counting stones are ringed, the card is hung, the hammer changes sides.
import { lochById } from '../lochs/twelve-lochs.js';
import { rivalById } from '../skips/eight-rival-skips.js';
import { countTheEnd, hourNow } from '../match/whole-match.js';
import { closestCall } from '../rules/score-the-end-nearest-stones-count.js';
import { matchAtEnd, playList } from './scripted-player.js';
import { PLACES } from '../camera/where-the-camera-stands.js';
import { measureOverTheStones } from '../play/measure-the-stones.js';

export const countShot = {
  play(seed) {
    const match = matchAtEnd({ loch: lochById('crows'), ends: 8, seed: seed + 14, hammer: 'gold', end: 6 });
    match.ice.polish.fill(0);
    match.hammer = 'red';
    playList(match, [
      { kind: 'draw', x: 0.95, y: -0.35, turn: 1 }, { kind: 'draw', x: -0.32, y: 0.22, turn: -1, swept: true, brush: [-22, -1.1] },
      { kind: 'draw', x: 0.62, y: 0.72, turn: 1 }, { kind: 'draw', x: 0.42, y: -0.5, turn: 1 },
      { kind: 'draw', x: -1.25, y: 0.7, turn: -1 }, { kind: 'draw', x: -0.6, y: -0.62, turn: -1, swept: true, brush: [-22, -1.3] },
    ]);
    match.stonesPlayed = 16;
    const hour = hourNow(match);
    const count = countTheEnd(match);
    match.cheer = count.side;
    return {
      match, rival: rivalById('pip'), hour, newest: match.end, panels: { board: false, gauge: false, map: false }, nextShade: false,
      camera: PLACES.count(-1),
      view: { side: 'red', broom: 0, stone: null, sweeping: false, phase: 'count', time: 0.9, seconds: 1, counting: closestCall(count) },
      dress({ stage, show }) {
        measureOverTheStones(stage.scene, count);
        const place = document.getElementById('what-the-brushes-did');
        const name = count.side === 'red' ? 'OTTERS' : 'PIP';
        const close = closestCall(count);
        place.hidden = false;
        place.innerHTML = `END ${match.end}: ${name} SCORE ${count.points}${close ? ` \u00b7 BY ${(close.by * 100).toFixed(0)}\u00a0cm` : ''}<br>RED ${match.score.red}, GOLD ${match.score.gold} \u00b7 HAMMER TO ${match.hammer === 'red' ? 'THE OTTERS' : 'PIP'}`;
        place.style.cssText = 'left:75.5%;top:2.5%;text-align:center;font-size:calc(var(--u) * 2.95)';
      },
    };
  },
};
