// The weight gauge on the screen, and the live reading of the brushes: what they have added so far.
import { GAUGE, WEIGHTS, nameOfWeight, placeOnGauge } from '../rules/weight-gauge-guard-draw-hit-peel.js';

const COLORS = { LIGHT: '#9fb4bb', GUARD: '#3f7fc4', DRAW: '#0c7a72', HACK: '#c98a10', HIT: '#d4571f', PEEL: '#a3141c' };

export function weightGaugePanel(place) {
  const stops = [{ name: 'LIGHT', at: 0 }, ...WEIGHTS.map((w) => ({ name: w.name, at: placeOnGauge(w.from) }))];
  const zones = stops.map((s, i) => {
    const wide = ((stops[i + 1]?.at ?? 1) - s.at) * 100;
    return `<div class="zone" style="width:${wide.toFixed(2)}%;background:${COLORS[s.name]}">${wide > 9 ? s.name : ''}</div>`;
  }).join('');
  place.innerHTML = `<div class="gauge-title"><small></small><span class="shot"></span></div>
    <div class="scale"><div class="zones">${zones}</div><div class="mark">CALL</div><div class="needle"></div></div>
    <div class="brushes"><span class="count">2 BRUSHES</span><div class="breath"><i></i></div><div class="reading"></div></div>`;
  const find = (q) => place.querySelector(q);
  const parts = { shot: find('.shot'), small: find('small'), mark: find('.mark'), needle: find('.needle'), count: find('.count'), breath: find('.breath i'), reading: find('.reading') };
  const say = (part, text) => { if (part.textContent !== text) part.textContent = text; };
  return {
    // reading: { speed, called, shot, sweepers, farther, straighter }
    show({ speed = null, called = null, shot = '', note = '', sweepers = null, reading = '' }) {
      say(parts.shot, shot || (speed ? nameOfWeight(speed) : 'WEIGHT'));
      say(parts.small, note);
      parts.needle.hidden = speed === null;
      if (speed !== null) parts.needle.style.left = `${(placeOnGauge(speed) * 100).toFixed(1)}%`;
      parts.mark.hidden = called === null;
      if (called !== null) parts.mark.style.left = `${(placeOnGauge(called) * 100).toFixed(1)}%`;
      if (sweepers) {
        say(parts.count, sweepers.brushes === 2 ? '2 BRUSHES' : '1 BRUSH');
        parts.breath.style.width = `${Math.round(sweepers.breath * 100)}%`;
      }
      say(parts.reading, reading);
    },
  };
}

export const GAUGE_SECONDS = GAUGE.fullSeconds;
