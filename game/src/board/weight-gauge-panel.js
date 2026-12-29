// The weight gauge on the screen, and the live reading of the brushes: what they have added so far.
import { fieldsOfTheGauge, nameOfWeight, placeOnGauge, sparedByTheIce } from '../rules/weight-gauge-guard-draw-hit-peel.js';

const COLORS = { LIGHT: '#9fb4bb', GUARD: '#3f7fc4', DRAW: '#0c7a72', HACK: '#c98a10', HIT: '#d4571f', PEEL: '#a3141c' };

export function weightGaugePanel(place) {
  place.innerHTML = `<div class="gauge-title"><small></small><span class="shot"></span></div>
    <div class="scale"><div class="mark">CALL</div><div class="zones">${Object.keys(COLORS).map((name) => `<div class="zone"><i style="background:${COLORS[name]}"></i><span style="color:${COLORS[name]}"></span></div>`).join('')}</div><div class="needle"></div></div>
    <div class="brushes"><span class="count">2 BRUSHES</span><div class="breath"><i></i></div><div class="reading"></div></div>`;
  const find = (q) => place.querySelector(q);
  const parts = { shot: find('.shot'), small: find('small'), mark: find('.mark'), needle: find('.needle'), count: find('.count'), breath: find('.breath i'), reading: find('.reading') };
  const zones = [...place.querySelectorAll('.zone')];
  const say = (part, text) => { if (part.textContent !== text) part.textContent = text; };
  let laid = -1;
  function layTheFields(spared) {
    if (Math.abs(spared - laid) < 0.002) return;
    laid = spared;
    const fields = [{ name: 'LIGHT', at: 0 }, ...fieldsOfTheGauge(spared)];
    fields.forEach((f, i) => {
      const wide = ((fields[i + 1]?.at ?? 1) - f.at) * 100;
      zones[i].style.width = `${wide.toFixed(2)}%`;
      // A name is written only where it fits under its own field.
      say(zones[i].lastElementChild, wide > f.name.length * 2.5 ? f.name : '');
    });
  }
  layTheFields(0);
  return {
    // reading: { speed, called, call, shot, sweepers, farther, straighter }
    show({ speed = null, called = null, call = null, shot = '', note = '', sweepers = null, reading = '' }) {
      const spared = called === null ? 0 : sparedByTheIce(called, call);
      layTheFields(spared);
      say(parts.shot, shot || (speed ? nameOfWeight(speed, spared) : 'WEIGHT'));
      say(parts.small, note);
      parts.needle.hidden = speed === null;
      if (speed !== null) parts.needle.style.left = `${(placeOnGauge(speed) * 100).toFixed(1)}%`;
      parts.mark.hidden = called === null;
      if (called !== null) parts.mark.style.left = `${(placeOnGauge(called) * 100).toFixed(1)}%`;
      if (sweepers) {
        // Metres cost breath: the bar fills as the sweepers spend it, and turns red when little is left.
        const used = Math.round((1 - sweepers.breath) * 100);
        say(parts.count, `${sweepers.brushes === 2 ? '2 BRUSHES' : '1 BRUSH'}, BREATH USED ${used}%`);
        parts.breath.style.width = `${used}%`;
        parts.breath.classList.toggle('spent', sweepers.breath < 0.25);
      }
      say(parts.reading, reading);
    },
  };
}
