// Keeps options, the match in hand, the Bonspiel and solved problems in this browser, and nowhere else.
import { goToTheNextEnd, newMatch } from '../match/whole-match.js';
import { lochById } from '../lochs/twelve-lochs.js';
import { rivalById } from '../skips/eight-rival-skips.js';

const storageName = 'keep-it-in-the-shade/1';

export function keptInTheBrowser() {
  let all = {};
  try { all = JSON.parse(localStorage.getItem(storageName) ?? '{}'); } catch { all = {}; }
  const write = () => { try { localStorage.setItem(storageName, JSON.stringify(all)); } catch { /* a full or closed store loses only the save */ } };
  return {
    recall: (name) => all[name],
    keep(name, value) { all[name] = value; write(); },
    forget(name) { delete all[name]; write(); },
    keepMatch(setup) { all.match = packMatch(setup); write(); },
    recallMatch: () => (all.match ? unpackMatch(all.match) : null),
  };
}

function packMatch({ match, rival, humans, mode, bonspiel }) {
  return {
    mode, humans, bonspiel, rival: rival.id, loch: match.loch.id, ends: match.ends, seed: match.seed,
    counted: Boolean(match.counted), end: match.end, extra: match.extra, stonesPlayed: match.stonesPlayed, hammer: match.hammer, score: match.score, card: match.card, told: match.told,
    dice: match.dice.state, breath: [match.sweepers.red.breath, match.sweepers.gold.breath],
    stones: match.stones.map((s) => [+s.x.toFixed(4), +s.y.toFixed(4), +s.angle.toFixed(2), s.inPlay ? 1 : 0]),
    polish: packPolish(match.ice.polish), sweptBy: packPolish(match.sweptBy),
    // The traffic is only looked at, so a dozen steps are enough and keep the save small.
    worn: packPolish(match.ice.worn.map((v) => Math.round(v * 12) / 12)),
  };
}

function unpackMatch(kept) {
  const match = newMatch({ loch: lochById(kept.loch), ends: kept.ends, seed: kept.seed, hammer: kept.hammer });
  Object.assign(match, { end: kept.end, extra: kept.extra, stonesPlayed: kept.stonesPlayed, score: kept.score, card: kept.card, told: kept.told });
  match.dice.state = kept.dice;
  match.sweepers.red.breath = kept.breath[0];
  match.sweepers.gold.breath = kept.breath[1];
  kept.stones.forEach(([x, y, angle, inPlay], i) => Object.assign(match.stones[i], { x, y, angle, inPlay: inPlay === 1 }));
  unpackPolish(kept.polish, match.ice.polish);
  match.lanesAsSwept.set(match.ice.polish);
  if (kept.sweptBy) unpackPolish(kept.sweptBy, match.sweptBy);
  if (kept.worn) unpackPolish(kept.worn, match.ice.worn);
  // Closed while an end was being counted: the rings are cleared and the quiet minute passes, as they would have.
  if (kept.counted) goToTheNextEnd(match);
  return { mode: kept.mode, humans: kept.humans, bonspiel: kept.bonspiel, rival: rivalById(kept.rival), match, keep: true };
}

// Runs of equal polish, in 60 steps, one letter and a count each: a sheet with a few lanes takes a few kilobytes.
export function packPolish(polish) {
  let text = '';
  for (let i = 0; i < polish.length;) {
    const level = Math.round(polish[i] * 60);
    let n = 1;
    while (i + n < polish.length && Math.round(polish[i + n] * 60) === level) n++;
    text += String.fromCharCode(64 + level) + (n > 1 ? `${n} ` : '');
    i += n;
  }
  return text;
}

export function unpackPolish(text, polish) {
  let i = 0;
  for (let at = 0; at < text.length;) {
    const level = (text.charCodeAt(at++) - 64) / 60;
    let n = 1;
    if (text.charCodeAt(at) >= 48 && text.charCodeAt(at) <= 57) {
      const space = text.indexOf(' ', at);
      n = Number(text.slice(at, space));
      at = space + 1;
    }
    polish.fill(level, i, i + n);
    i += n;
  }
  return polish;
}
