// Title, menus and the sheets that open over the loch: who to play, where, how it works, options, pause, the end of a match.
import { RIVAL_SKIPS } from '../skips/eight-rival-skips.js';
import { LOCHS } from '../lochs/twelve-lochs.js';
import { plainScore } from '../rules/club-scoreboard-hangs-the-end-number.js';
import { titleLine, trueCounts } from './true-counts.js';

export function titleAndMenus(game) {
  const place = document.getElementById('screens');
  const counts = document.getElementById('true-counts');
  const open = (html, act = {}) => {
    place.innerHTML = `<div>${html}</div>`;
    place.firstChild.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      game.sounds.wake();
      game.sounds.tick();
      const [name, ...rest] = button.dataset.do.split(':');
      act[name]?.(...rest, button);
    });
  };
  const button = (what, title, small = '', extra = '') => `<button data-do="${what}" ${extra}>${title}${small ? `<small>${small}</small>` : ''}</button>`;
  const choice = (what, value, now, label) => `<button data-do="${what}:${value}" class="${String(now) === String(value) ? 'on' : ''}">${label}</button>`;

  const screens = {
    close() { place.replaceChildren(); counts.hidden = true; },
    title() {
      const kept = game.saver.recallMatch();
      open(`<h1>KEEP IT IN<br>THE SHADE<small>SWEPT ICE STAYS FAST UNTIL THE SUN FINDS IT</small></h1><div class="menu">
        ${kept ? button('carryOn', 'CARRY ON', `End ${kept.match.end}, ${plainScore(kept.match)}`) : ''}
        ${button('quick', 'QUICK END', 'the last four stones, two minutes')}${button('match', 'PLAY A MATCH', 'against a skip or a friend')}${button('bonspiel', 'BONSPIEL', 'twelve lochs, twelve days')}
        ${button('problems', 'LAST STONE', '36 problems to solve')}${button('practice', 'PRACTICE', 'throw, look, take it back')}
        ${button('help', 'HOW IT WORKS')}${button('options', 'OPTIONS')}</div>`, {
        carryOn: () => game.start(kept), quick: () => game.quick(), match: () => screens.match(), bonspiel: () => screens.bonspiel(),
        problems: () => screens.problems(), practice: () => game.practice(), help: () => screens.help(() => screens.title()), options: () => screens.options(() => screens.title()),
      });
      place.firstChild.className = 'front';
      counts.hidden = false;
      counts.innerHTML = trueCounts();
      document.title = titleLine();
      game.tune.play();
    },
    match(pick = { rival: RIVAL_SKIPS[0].id, loch: LOCHS[0].id, ends: 4, friend: 0 }) {
      const again = (change) => screens.match({ ...pick, ...change });
      open(`<div class="sheet"><h2>A match</h2><div class="grid">${RIVAL_SKIPS.map((s) => `<button data-do="rival:${s.id}" class="${s.id === pick.rival && !pick.friend ? 'on' : ''}">${s.name}, ${s.animal}<small><b>${s.way}.</b> ${s.says}</small></button>`).join('')}</div>
        <div class="line"><b>Gold is thrown by</b>${choice('friend', 0, pick.friend, 'the skip above')}${choice('friend', 1, pick.friend, 'a friend at this keyboard')}</div>
        <div class="line"><b>Ends</b>${[4, 6, 8, 10].map((n) => choice('ends', n, pick.ends, n)).join('')}</div>
        <div class="line"><b>Loch</b>${LOCHS.map((l) => choice('loch', l.id, pick.loch, l.name)).join('')}</div>
        <p>${LOCHS.find((l) => l.id === pick.loch).says}</p>
        <div class="menu">${button('go', 'ONTO THE ICE')}${button('back', 'BACK')}</div></div>`, {
        rival: (id) => again({ rival: id, friend: 0 }), friend: (n) => again({ friend: Number(n) }), ends: (n) => again({ ends: Number(n) }), loch: (id) => again({ loch: id }),
        go: () => game.match(pick), back: () => screens.title(),
      });
    },
    bonspiel() {
      const state = game.bonspiel.state();
      open(`<div class="sheet"><h2>The Bonspiel: twelve lochs, twelve winter days</h2><p>One match a day, each on another loch with another timetable of shade. A win is two points, and the skips get better as the days go on.</p>
        <div class="grid">${LOCHS.map((l, i) => { const day = state.days[i]; return `<button data-do="day:${i}" class="${day ? 'done' : ''}" ${i > state.days.length ? 'disabled' : ''}>Day ${i + 1}: ${l.name}<small>${day ? `${day.won ? 'WON' : 'LOST'} ${day.red}-${day.gold}` : l.says}</small></button>`; }).join('')}</div>
        <p><b>${state.points}</b> points from ${state.days.length} days.</p><div class="menu">${button('fresh', 'START AGAIN')}${button('back', 'BACK')}</div></div>`, {
        day: (i) => game.bonspiel.play(Number(i)), fresh: () => { game.bonspiel.startAgain(); screens.bonspiel(); }, back: () => screens.title(),
      });
    },
    problems() {
      const solved = game.saver.recall('solved') ?? {};
      open(`<div class="sheet"><h2>Last stone: ${Object.keys(solved).length} of ${game.problems.length} solved</h2><p>One stone left, and the hammer is yours. The ice, the lanes and the shade are set; each can be solved.</p>
        <div class="grid six">${game.problems.map((p, i) => `<button data-do="problem:${i}" class="${solved[i] ? 'done' : ''}">${i + 1}. ${p.name}<small>${p.goalText}</small></button>`).join('')}</div><div class="menu">${button('back', 'BACK')}</div></div>`, {
        problem: (i) => game.problem(Number(i)), back: () => screens.title(),
      });
    },
    help(back) {
      open(`<div class="sheet"><h2>How it works</h2>
        <p><b>Swept ice stays fast until the sun finds it.</b> Your brushes polish frosted ice into a dark, glassy lane. Any stone, yours or theirs, runs farther and straighter in a lane, and always the same; wild frost is slow, curly and never twice alike. The lane stays for the rest of the match, but only in the shade. Where the sun lies it clouds back to frost within a few stones.</p>
        <p><b>So sweep where the shade will still be when the hammer comes.</b> The numbered posts and the dotted red line show where the shade will reach.</p>
        <table><tr><td><b>Call</b></td><td>Point at the ice and click. 1 guard, 2 draw, 3 freeze, 4 tap, 5 hit, 6 peel. Q or the wheel turns the handle.</td></tr>
        <tr><td><b>Throw</b></td><td>Move the broom left or right, hold the mouse or Space, let go at the red mark on the gauge.</td></tr>
        <tr><td><b>Sweep</b></td><td>Hold while the stone runs. The white line shows where it stops if nobody sweeps from now on. B: one brush or two.</td></tr>
        <tr><td><b>Lanes</b></td><td>They serve both sides. The call tells how much of a lane will last and what the rival can do down it; on the small map the amber ones are lost by the next end. Shut a lane with a guard, open it with a peel.</td></tr>
        <tr><td><b>Score</b></td><td>Eight stones a side. One side scores: a point for each stone nearer the tee than the rival\u2019s best. Who scores gives the hammer, the last stone, away; a blank end keeps it.</td></tr>
        <tr><td><b>Guards</b></td><td>Until the sixth stone of an end no rival guard may be knocked out; it would be put back.</td></tr>
        <tr><td><b>Other</b></td><td>M view from above, F faster, a click goes on when the rival throws or an end is counted, P pause, U take back in practice, Esc back.</td></tr></table>
        <div class="menu">${button('back', 'BACK')}</div></div>`, { back });
    },
    options(back) {
      const o = game.options;
      const set = (name) => (value) => { o[name] = Number(value); game.optionsChanged(); screens.options(back); };
      open(`<div class="sheet"><h2>Options</h2>
        <div class="line"><b>Help on the ice</b>${choice('help', 2, o.help, 'long path')}${choice('help', 1, o.help, 'last third')}${choice('help', 0, o.help, 'broom only')}</div>
        <div class="line"><b>Your hand</b>${choice('level', 0, o.level, 'steady')}${choice('level', 1, o.level, 'human')}</div>
        <div class="line"><b>Rival\u2019s stones run</b>${choice('rivalPace', 1, o.rivalPace, 'true speed')}${choice('rivalPace', 3, o.rivalPace, 'three times')}${choice('rivalPace', 5, o.rivalPace, 'five times')}</div>
        <div class="line"><b>Scoreboard</b>${choice('board', 0, o.board, 'the club\u2019s, end by end')}${choice('board', 1, o.board, 'the bare score')}</div>
        <div class="line"><b>Sound</b>${[0, 40, 80, 100].map((n) => choice('sound', n, o.sound, n || 'off')).join('')}</div>
        <div class="line"><b>Music</b>${[0, 30, 60, 100].map((n) => choice('music', n, o.music, n || 'off')).join('')}</div>
        <div class="line"><b>Picture</b>${choice('detail', 1, o.detail, 'full')}${choice('detail', 0.75, o.detail, 'lighter')}${choice('detail', 0.5, o.detail, 'lightest')}</div>
        <div class="menu">${button('back', 'BACK')}</div></div>`, { help: set('help'), level: set('level'), rivalPace: set('rivalPace'), board: set('board'), sound: set('sound'), music: set('music'), detail: set('detail'), back });
    },
    pause(carryOn) {
      open(`<h1>PAUSED</h1><div class="menu">${button('on', 'CARRY ON')}${button('help', 'HOW IT WORKS')}${button('options', 'OPTIONS')}${button('restart', 'START THIS AGAIN')}${button('leave', 'LEAVE', game.keepsThis() ? 'the match is kept' : '')}</div>`, {
        on: carryOn, help: () => screens.help(() => screens.pause(carryOn)), options: () => screens.options(() => screens.pause(carryOn)), restart: () => game.restart(), leave: () => game.leave(),
      });
    },
    over(title, words, again, more = null) {
      open(`<h1>${title}<small>${words}</small></h1><div class="menu">${more ? button('more', more.title) : ''}${button('again', 'AGAIN')}${button('leave', 'TO THE TITLE')}</div>`, {
        again, leave: () => game.leave(), more: () => more.act(),
      });
    },
  };
  return screens;
}
