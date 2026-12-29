// Shot 4, the count of the same end 6: the stick over two stones, the counting stones ringed, the card hung, the hammer passed on.
import { hourOfDay } from '../rules/where-the-shade-will-be-next-end.js';
import { closestCall } from '../rules/score-the-end-nearest-stones-count.js';
import { RIVAL, endSixCounted } from './one-match-in-four-pictures.js';
import { PLACES } from '../camera/where-the-camera-stands.js';
import { measureOverTheStones } from '../play/measure-the-stones.js';

const ORDER = ['', 'FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH', 'SEVENTH', 'EIGHTH'];

export const countShot = {
  play(seed, asked) {
    const { match, count } = endSixCounted(seed);
    match.cheer = count.side;
    return {
      match, rival: RIVAL, hour: hourOfDay(match.day, match.end, 16), newest: match.end, panels: { board: false, gauge: false, map: false }, nextShade: false,
      camera: asked.has('camera') ? asked.get('camera').split(',').map(Number) : PLACES.count(-1), reach: 6.5, focus: [-1.2, 0, 0],
      view: { side: 'red', broom: 0, stone: null, sweeping: false, phase: 'count', time: 0.9, seconds: 1, counting: closestCall(count), onlyNextPost: true },
      dress({ stage, show }) {
        measureOverTheStones(stage.scene, count);
        show.posts.visible = false;
        // Whoever would be cut by the frame or stand hidden behind another waits outside the picture.
        for (const { one, n } of show.life.watchers) if (n === 0 || n === 3) one.root.visible = false;
        show.crews.crews.gold.sweeperB.root.visible = false;
        const place = document.getElementById('what-the-brushes-did');
        const close = closestCall(count);
        const name = (side) => (side === 'red' ? 'THE OTTERS' : RIVAL.name.toUpperCase());
        const cm = `${(close.by * 100).toFixed(0)}\u00a0cm`;
        const measured = close.missed ? `A ${ORDER[close.missed]} POINT: ${cm} SHORT` : `THE LAST POINT: BY ${cm}`;
        place.hidden = false;
        place.innerHTML = `OTTERS SCORE ${count.points}<br><small>${measured}</small><br><small>HAMMER TO ${name(match.hammer)}</small>`;
        place.className = 'count';
      },
    };
  },
};
