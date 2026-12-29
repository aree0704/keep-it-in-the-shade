// The small map of the sheet: lanes, stones, the shade now, and the dotted edge of the shade at the next end.
import { shadeAtEnd, shadePosts } from '../rules/where-the-shade-will-be-next-end.js';
import { clockText } from '../sun-and-shade/sun-over-the-loch.js';
import { HOUSE, LINES } from '../rules/sheet-house-and-hog-lines.js';
import { polishAt } from '../rules/brush-trail-polishes-a-lane.js';

const FROM = -30.5;
const TO = 2.5;

export function shadeMapPanel(place) {
  place.innerHTML = '<h2></h2><canvas width="250" height="560"></canvas>';
  const title = place.querySelector('h2');
  const canvas = place.querySelector('canvas');
  const pen = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const px = (x) => w * 0.42 - x / 5 * w * 0.72;
  const py = (y) => 6 + (y - FROM) / (TO - FROM) * (h - 12);
  const unit = (h - 12) / (TO - FROM);
  let last = '';
  let dottedFor = null;
  let dots = [];
  const shadePainted = smallPicture((shade, x, y, out) => {
    const sun = shade.sunAt(x, y);
    out[0] = 122 + 133 * sun; out[1] = 176 + 72 * sun; out[2] = 230 + 2 * sun; out[3] = 255;
  });
  // A lane that the shade will still keep at the next end is dark glass; one that the sun will find is amber.
  const lanesPainted = smallPicture(({ ice, coming }, x, y, out) => {
    const polish = polishAt(ice, x, y);
    out[3] = polish < 0.22 ? 0 : Math.min(255, polish * 330);
    if (!out[3]) return;
    const dies = coming && coming.sunAt(x, y) >= 0.5;
    out[0] = dies ? 214 : 4; out[1] = dies ? 112 : 74; out[2] = dies ? 14 : 74;
  });
  return {
    show(match, shade, hour) {
      const next = Math.min(match.ends, match.end + 1);
      const place_ = `${match.end}/${match.stonesPlayed}/${Math.round(hour * 30)}/${match.running ? Math.floor(match.running.seconds * 3) : 'still'}/${match.stones.filter((s) => s.inPlay).length}`;
      if (place_ === last) return;
      last = place_;
      title.innerHTML = `SHADE ${clockText(hour)}${next > match.end ? `<small>dotted: at end ${next}</small><small class="dies">amber: lanes lost</small>` : ''}`;
      pen.fillStyle = '#f3e9d2';
      pen.fillRect(0, 0, w, h);
      const sheet = [px(2.5), py(FROM), px(-2.5) - px(2.5), py(TO) - py(FROM)];
      pen.drawImage(shadePainted(shade), ...sheet);
      house(pen, px, py, unit);
      const coming = shadeAtEnd(match.day, next);
      pen.drawImage(lanesPainted({ ice: match.ice, coming: next > match.end ? coming : null }), ...sheet);
      if (coming !== dottedFor) { dottedFor = coming; dots = edgeOf(coming); }
      pen.fillStyle = '#d14a1c';
      pen.beginPath();
      for (const [x, y] of dots) { pen.moveTo(px(x) + 2.7, py(y)); pen.arc(px(x), py(y), 2.7, 0, 7); }
      pen.fill();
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
    },
  };
}

function house(pen, px, py, unit) {
  const ring = (r, color) => { pen.beginPath(); pen.ellipse(px(0), py(0), r * unit * 2.1, r * unit, 0, 0, 7); pen.fillStyle = color; pen.fill(); };
  ring(HOUSE.twelveFoot, '#2a59ad'); ring(HOUSE.eightFoot, '#eef4f7'); ring(HOUSE.fourFoot, '#2a59ad'); ring(HOUSE.button, '#b4522a');
  pen.fillStyle = '#2a59ad';
  for (const y of [LINES.hog, LINES.throwingHog]) pen.fillRect(px(2.5), py(y) - 1, px(-2.5) - px(2.5), 2);
}

// Paints the sheet as one small image, 10 cm of ice across and 15 cm along to a dot: the map is drawn while stones run and must cost nothing.
function smallPicture(paintDot) {
  const across = 50;
  const along = 220;
  const canvas = document.createElement('canvas');
  canvas.width = across;
  canvas.height = along;
  // Kept in plain memory, not on the graphics card: it is written far more often than anything reads it.
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  const picture = pen.createImageData(across, along);
  const out = [0, 0, 0, 0];
  return (what) => {
    for (let r = 0; r < along; r++) for (let c = 0; c < across; c++) {
      // Seen from behind the house: the thrower's right is on the left of the map.
      paintDot(what, 2.5 - (c + 0.5) * 5 / across, FROM + (r + 0.5) * (TO - FROM) / along, out);
      picture.data.set(out, (r * across + c) * 4);
    }
    pen.putImageData(picture, 0, 0);
    return canvas;
  };
}

function edgeOf(shade) {
  const dots = [];
  for (let x = -2.4; x <= 2.41; x += 0.3) for (let y = FROM; y < TO; y += 0.12) {
    if ((shade.sunAt(x, y) < 0.5) !== (shade.sunAt(x, y + 0.12) < 0.5)) dots.push([x, y]);
  }
  return dots;
}
