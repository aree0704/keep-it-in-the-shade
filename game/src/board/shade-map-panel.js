// The small map of the sheet: lanes, stones, the shade now, and the dotted edge of the shade at the next end.
import { shadeAtEnd, shadePosts } from '../rules/where-the-shade-will-be-next-end.js';
import { clockText } from '../sun-and-shade/sun-over-the-loch.js';
import { HOUSE, LINES } from '../rules/sheet-house-and-hog-lines.js';

const FROM = -30.5;
const TO = 2.5;

export function shadeMapPanel(place) {
  place.innerHTML = '<h2></h2><canvas width="250" height="560"></canvas><p></p>';
  const title = place.querySelector('h2');
  const words = place.querySelector('p');
  const canvas = place.querySelector('canvas');
  const pen = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const px = (x) => w * 0.42 - x / 5 * w * 0.72;
  const py = (y) => 6 + (y - FROM) / (TO - FROM) * (h - 12);
  const unit = (h - 12) / (TO - FROM);
  let last = '';
  return {
    show(match, shade, hour) {
      const next = Math.min(match.ends, match.end + 1);
      const place_ = `${match.end}/${match.stonesPlayed}/${Math.round(hour * 30)}/${match.running ? Math.floor(match.running.seconds * 3) : 'still'}/${match.stones.filter((s) => s.inPlay).length}`;
      if (place_ === last) return;
      last = place_;
      title.innerHTML = `SHADE ${clockText(hour)}${next > match.end ? `<small>dotted: at end ${next}</small>` : ''}`;
      pen.fillStyle = '#f3e9d2';
      pen.fillRect(0, 0, w, h);
      const coming = shadeAtEnd(match.day, next);
      const cell = 0.25;
      for (let y = FROM; y < TO; y += cell) for (let x = -2.5; x < 2.5; x += cell) {
        const sun = shade.sunAt(x + cell / 2, y + cell / 2);
        pen.fillStyle = `rgb(${Math.round(122 + 133 * sun)},${Math.round(176 + 72 * sun)},${Math.round(230 + 2 * sun)})`;
        pen.fillRect(px(x + cell), py(y), w * 0.72 * cell / 5 + 1, unit * cell + 1);
      }
      house(pen, px, py, unit);
      lanes(pen, match.ice, px, py, unit);
      pen.fillStyle = '#d14a1c';
      for (let x = -2.4; x <= 2.41; x += 0.3) for (let y = FROM; y < TO; y += 0.12) {
        if ((coming.sunAt(x, y) < 0.5) !== (coming.sunAt(x, y + 0.12) < 0.5)) { pen.beginPath(); pen.arc(px(x), py(y), 2.7, 0, 7); pen.fill(); }
      }
      for (const s of match.stones) {
        if (!s.inPlay || s.y < FROM) continue;
        pen.beginPath(); pen.arc(px(s.x), py(s.y), 5.6, 0, 7);
        pen.fillStyle = s.side === 'red' ? '#c9141f' : '#ffcc00'; pen.fill();
        pen.lineWidth = 1.6; pen.strokeStyle = '#1b2a30'; pen.stroke();
      }
      pen.font = '700 21px Narrow'; pen.textAlign = 'left'; pen.textBaseline = 'middle';
      let above = -Infinity;
      for (const post of shadePosts(match.day).sort((a, b) => a.y - b.y)) {
        const at = Math.max(py(post.y), above + 19);
        above = at;
        pen.fillStyle = post.end === next ? '#d14a1c' : post.end < next ? '#a9a08a' : '#16323b';
        pen.fillText(`${post.end}`, w * 0.86, at);
        pen.fillRect(w * 0.79, py(post.y) - 1, 11, 2.4);
      }
      words.textContent = next === match.end ? 'Last end: this is the shade for the hammer.' : 'Lanes outside the shade will die.';
    },
  };
}

function house(pen, px, py, unit) {
  const ring = (r, color) => { pen.beginPath(); pen.ellipse(px(0), py(0), r * unit * 2.1, r * unit, 0, 0, 7); pen.fillStyle = color; pen.fill(); };
  ring(HOUSE.twelveFoot, '#2a59ad'); ring(HOUSE.eightFoot, '#eef4f7'); ring(HOUSE.fourFoot, '#2a59ad'); ring(HOUSE.button, '#b4522a');
  pen.fillStyle = '#2a59ad';
  for (const y of [LINES.hog, LINES.throwingHog]) pen.fillRect(px(2.5), py(y) - 1, px(-2.5) - px(2.5), 2);
}

function lanes(pen, ice, px, py, unit) {
  const step = 3;
  for (let r = 0; r < ice.rows; r += step) {
    const y = ice.start + r * ice.cell;
    if (y < FROM || y > TO) continue;
    for (let c = 0; c < ice.columns; c += 2) {
      const polish = ice.polish[r * ice.columns + c];
      if (polish < 0.22) continue;
      pen.fillStyle = `rgba(4,74,74,${Math.min(1, polish * 1.3)})`;
      pen.fillRect(px(ice.left + (c + 2) * ice.cell), py(y), px(0) - px(ice.cell * 2) + 0.6, unit * ice.cell * step + 0.6);
    }
  }
}
