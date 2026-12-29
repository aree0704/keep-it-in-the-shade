// Plays the real game in a browser with real mouse and key events: every menu, a whole match, a problem, practice, saving.
// CHROME=<path> node tools/play-test.mjs [menus|match|pace|modes|keeping|views|rivals|anything ...]
import { mkdirSync, writeFileSync } from 'node:fs';
import { openBrowser, serveFolder } from './browser.mjs';

const wanted = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const parts = wanted.length ? wanted : ['menus', 'match', 'modes'];
mkdirSync('.work/look', { recursive: true });
const server = await serveFolder();
const browser = await openBrowser({ width: 768, height: 480 });
const page = await browser.openPage();
let failed = 0;
const say = (ok, what) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); };
try {
  await page.go(`http://127.0.0.1:${server.port}/`);
  say(await page.until('Boolean(globalThis.keepItInTheShade)', 30), 'the title opens');
  await takeOver();
  // --slow=4 lets the browser compute at a quarter of its speed, like a busy computer.
  const slow = process.argv.find((a) => a.startsWith('--slow='));
  if (slow) await page.send('Emulation.setCPUThrottlingRate', { rate: Number(slow.slice(7)) });
  if (parts.includes('menus')) await menus();
  if (parts.includes('match')) await match();
  if (parts.includes('pace')) await pace();
  if (parts.includes('modes')) await modes();
  if (parts.includes('keeping')) await keeping();
  if (parts.includes('views')) await views();
  if (parts.includes('anything')) await anything();
  if (parts.includes('rivals')) await rivals(0, 1);
  // The same in two halves, for two browsers side by side.
  if (parts.includes('rivals-odd')) await rivals(0, 2);
  if (parts.includes('rivals-even')) await rivals(1, 2);
  say(page.problems.length === 0, `no console errors ${page.problems.slice(0, 4).join(' | ')}`);
  const outside = page.requests.filter((u) => !u.startsWith(`http://127.0.0.1:${server.port}/`) && !u.startsWith('data:') && !u.startsWith('blob:'));
  say(outside.length === 0, `no request leaves the machine ${outside.slice(0, 3).join(' ')}`);
} catch (error) {
  say(false, `stopped: ${error.message}`);
} finally {
  await browser.close();
  server.close();
}
process.exitCode = failed ? 1 : 0;

async function look(name) {
  console.log(`     ${name}: ${await page.run('player.drawOne()')}`);
  writeFileSync(`.work/look/${name}.jpg`, await page.jpeg(72));
}

async function menus() {
  await look('play-title');
  for (const [name, inside] of [['match', 'rival'], ['bonspiel', 'day'], ['problems', 'problem'], ['help', null], ['options', 'help']]) {
    const found = await page.run(`player.menu('${name}', ${inside ? `'${inside}'` : 'null'})`);
    say(found, `menu ${name} opens and closes`);
  }
}

async function match() {
  await page.run(`keepItInTheShade.match({ rival: 'bracken', loch: 'tower', ends: 4, friend: 0 })`);
  let state;
  await page.run('keepItInTheShade.options.rivalPace = 4');
  for (let i = 0; i < 16; i++) {
    state = await page.run('player.play(3)');
    if (i === 0 || i === 2 || i === 5) await look(`play-${i}`);
    if (state.over || state.stuck) break;
  }
  say(!state.stuck, `never stuck (${state.stuck || 'all phases moved on'})`);
  say(state.over, `a match of four ends is played to its end: ${state.said}`);
  say(/RODE \d+\sm OF YOUR LANE/.test(state.borrowed), `the rival is seen to ride your lane: ${state.borrowed}`);
  say(['STAYS FAST', 'THE SUN TAKES', 'IN THE LANE', 'THE HAMMER'].every((word) => state.signs.some((s) => s.includes(word))), `a newcomer sees what a lane does and what the hammer is: ${state.signs.join(' | ')}`);
  say(state.reasons.length > 0, `the rival says what its call does to the lanes: ${state.reasons.join(' | ')}`);
  say(state.compared > 0 &&!state.keptWrong.length, `a match kept in the browser comes back the same: ${state.compared} times compared ${state.keptWrong.slice(0, 3).join(' | ')}`);
  console.log(`     ${state.stones} stones thrown, ${state.minutes.toFixed(1)} minutes of play, ${state.seconds.toFixed(0)} s of computing; first end after ${(state.firstEnd / 60).toFixed(1)} minutes; took the other curl ${state.advised} times, heard of the free guard ${state.freeGuards} times; yours: ${state.yours}`);
}

async function modes() {
  await page.run('player.hurry(false); keepItInTheShade.quick()');
  // Both ends are played until they are over, however long the computer needs for them; what counts is the time on the game's own clock.
  const playUntil = async (some, done) => {
    let state;
    for (let i = 0; i < 20; i++) { state = await page.run(some); if (done(state) || state.stuck) break; }
    return state;
  };
  const quick = await playUntil('player.play(9)', (state) => state.over);
  say(quick.over && !quick.stuck && quick.minutes < 2, `a quick end is scored within two minutes: ${quick.said}, ${quick.stones} stones, ${quick.minutes.toFixed(1)} minutes of play`);
  await page.run('keepItInTheShade.leave()');
  // A player in a hurry clicks on whenever a click goes on.
  await page.run(`keepItInTheShade.match({ rival: 'morag', loch: 'longwood', ends: 4, friend: 0 }); player.hurry(true)`);
  const brisk = await playUntil('player.play(9)', (state) => state.firstEnd > 0);
  say(!brisk.stuck && brisk.firstEnd > 0, `a full first end in a hurry: ${(brisk.firstEnd / 60).toFixed(1)} minutes of play`);
  await page.run('player.hurry(false); keepItInTheShade.leave()');
  for (const [what, start] of [['practice', 'keepItInTheShade.practice()'], ['the first problem', 'keepItInTheShade.problem(0)'], ['the last problem', 'keepItInTheShade.problem(35)'], ['a Bonspiel day', 'keepItInTheShade.bonspiel.play(0)'], ['a friend at the keyboard', `keepItInTheShade.match({ rival: 'isla', loch: 'clockhand', ends: 4, friend: 1 })`]]) {
    await page.run(start);
    const state = await page.run('player.play(5, 3)');
    say(!state.stuck && (state.stones > 0 || state.over), `${what}: ${state.stones} stones, ${state.over ? state.said : `phase ${state.phase}`}`);
    // A stone is taken back when the next one may be called, not while one is running.
    if (what === 'practice') await page.run(`player.until('call', 0.1)`);
    if (what === 'practice') say(await page.run('player.takeBack()'), 'practice: a stone is taken back');
    say(await page.run('player.pause()'), `${what}: pause and carry on`);
    await page.run('keepItInTheShade.leave()');
  }
}

// How long does a first end of sixteen stones take with the options a new player finds, and in which phases does the time go?
async function pace() {
  await page.run(`keepItInTheShade.match({ rival: 'bracken', loch: 'tower', ends: 4, friend: 0 })`);
  let state;
  for (let i = 0; i < 8; i++) { state = await page.run('player.play(4, 8)'); if (state.firstEnd || state.stuck || state.stones >= 8) break; }
  if (!state.firstEnd) await page.run(`player.until('count', 0.1)`);
  state = await page.run('player.play(0.1)');
  const spent = Object.entries(state.spent).sort((a, b) => b[1] - a[1]).map(([part, s]) => `${part} ${s.toFixed(0)}`).join(', ');
  say(state.firstEnd > 0 && state.firstEnd < 255, `a first end takes less than four and a quarter minutes: ${(state.firstEnd / 60).toFixed(1)}; seconds in ${spent}`);
}

// Somebody who presses anything at any time, in every mode: the ice must stay sound and the match must still be playable afterwards.
async function anything() {
  for (const [what, start] of [['a match', `keepItInTheShade.match({ rival: 'hazel', loch: 'crows', ends: 4, friend: 0 })`], ['a friend', `keepItInTheShade.match({ rival: 'pip', loch: 'sisters', ends: 4, friend: 1 })`], ['practice', 'keepItInTheShade.practice()'], ['a quick end', 'keepItInTheShade.quick()'], ['a problem', 'keepItInTheShade.problem(7)'], ['the title', 'keepItInTheShade.leave()']]) {
    await page.run(start);
    const { wrong, presses, seen } = await page.run('player.pressAnything(9)');
    say(!wrong.length, `anything pressed in ${what}: ${presses} presses, ${seen} ${wrong.slice(0, 3).join(' | ')}`);
    await page.run('keepItInTheShade.leave()');
  }
  await page.run(`keepItInTheShade.match({ rival: 'tam', loch: 'tower', ends: 4, friend: 0 })`);
  const after = await page.run('player.play(9, 3)');
  say(after.stones === 3 && !after.stuck, 'and after all that a match is played as ever');
}

// Every rival club and every loch once: some stones are played on it and one frame is really drawn.
async function rivals(from, every) {
  const names = await page.run(`Promise.all([import('/src/lochs/twelve-lochs.js'), import('/src/skips/eight-rival-skips.js')]).then(([l, s]) => ({ lochs: l.LOCHS.map((o) => o.id), rivals: s.RIVAL_SKIPS.map((o) => o.id) }))`);
  for (let i = from; i < names.lochs.length; i += every) {
    const rival = names.rivals[i % names.rivals.length];
    await page.run(`keepItInTheShade.match({ rival: '${rival}', loch: '${names.lochs[i]}', ends: 4, friend: 0 })`);
    const state = await page.run('player.play(6, 3)');
    say(!state.stuck && state.stones > 0, `${rival} on ${names.lochs[i]}: ${state.stones} stones, ${await page.run('player.drawOne()')}`);
    await page.run('keepItInTheShade.leave()');
  }
}

// The title draws whole frames by itself, slowly without a graphics card: it gets a minute to finish one and let go.
async function takeOver() {
  await page.send('Runtime.evaluate', { expression: 'keepItInTheShade.byHand = true' }, 60);
  await page.run(`(${PLAYER_CODE.toString()})()`);
}

// The page is closed in the middle of a Bonspiel day and opened again; then every setting of the options is played.
async function keeping() {
  const open = async () => {
    await page.go(`http://127.0.0.1:${server.port}/`);
    await page.until('Boolean(globalThis.keepItInTheShade)', 30);
    await takeOver();
  };
  const where = `(() => { const { match } = keepItInTheShade.playing; return [match.loch.id, match.end, match.stonesPlayed, match.hammer, match.score.red, match.score.gold].join(); })()`;
  await page.run('keepItInTheShade.bonspiel.play(0)');
  await page.run('keepItInTheShade.options.rivalPace = 5');
  await page.run('player.play(9, 11)');
  // The game saves before every stone: the page is closed on the player's turn.
  await page.run(`player.until('call', 0.1)`);
  const left = await page.run(where);
  await open();
  say(await page.run(`player.press('carryOn')`), 'after the page is opened again the title offers to carry on');
  const found = await page.run(where);
  say(found === left, `the match goes on where it was left: ${left} and ${found}`);
  // Closed while an end is counted, the match must come back as the next end finds it: score, hammer and the ice after the quiet minute.
  say(await page.run(`player.until('count', 0.5)`), 'an end is counted');
  const closed = await page.run('player.keptAndPlayedOn()');
  say(closed.same, `a match closed during the count comes back at the next end: ${closed.said}`);
  await page.run('keepItInTheShade.restart()');
  say(await page.run(`keepItInTheShade.playing.match.end === 1 && keepItInTheShade.playing.match.loch.id === 'tower' && keepItInTheShade.playing.match.ends === 4`), 'a day of the Bonspiel starts again as that day');
  let state;
  for (let i = 0; i < 9; i++) { state = await page.run('player.play(9)'); if (state.over || state.stuck) break; }
  say(state.over && !state.stuck, `the day is played to its end: ${state.said}`);
  const days = await page.run('JSON.stringify(keepItInTheShade.bonspiel.state())');
  say(JSON.parse(days).days.length === 1, `the day is written down: ${days}`);
  say(await page.run('!keepItInTheShade.saver.recallMatch()'), 'a finished match is not offered again');
  for (const [help, level, detail] of [[0, 0, 0.5], [2, 2, 0.75], [1, 1, 1]]) {
    await page.run(`Object.assign(keepItInTheShade.options, { help: ${help}, level: ${level}, detail: ${detail} }); keepItInTheShade.optionsChanged(); keepItInTheShade.match({ rival: 'isla', loch: 'sisters', ends: 10, friend: 0 })`);
    const played = await page.run('player.play(12, 2)');
    say(played.stones === 2 && !played.stuck, `help ${help}, level ${level}, picture ${detail}: ${played.stones} stones played`);
    await page.run('keepItInTheShade.leave()');
  }
}

// Every view a player meets in a match, one look copy each: view-call, view-push, view-run and so on.
async function views() {
  await page.run(`keepItInTheShade.match({ rival: 'sorrel', loch: 'tower', ends: 4, friend: 0 })`);
  await page.run('keepItInTheShade.options.rivalPace = 5');
  for (const [name, phase, held, side] of [['call', 'call', 0.55], ['push', 'push', 0.62], ['run', 'run', 7, 'red'], ['house', 'run', 15, 'red'], ['settle', 'settle', 0.6, 'red'], ['count', 'count', 2.2], ['rest', 'rest', 2.6]]) {
    say(await page.run(`player.until('${phase}', ${held}, ${side ? `'${side}'` : 'null'})`), `view ${name}`);
    await look(`view-${name}`);
  }
  // One stone ahead: the rival's reply down our lane, drawn on the ice while a shot is called.
  await page.run('player.drawToTheTee()');
  // It needs a stone of ours as shot stone, which a tester's hand does not give in every end: up to three tries.
  let seen = false;
  for (let tries = 0; tries < 3 && !seen; tries++) seen = await page.run(`player.until('call', 0.8, null, '.danger')`);
  say(seen, `view danger: ${await page.run(`document.querySelector('.danger')?.innerText ?? ''`)}`);
  await look('view-danger');
}

function PLAYER_CODE() {
  const game = globalThis.keepItInTheShade;
  const canvas = document.getElementById('rink');
  const send = (type, x, y, target = canvas) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0 }));
  const press = (code) => { dispatchEvent(new KeyboardEvent('keydown', { code })); dispatchEvent(new KeyboardEvent('keyup', { code })); };
  const buttons = () => [...document.querySelectorAll('#screens button')];
  const click = (what) => { const b = buttons().find((o) => o.dataset.do === what || o.dataset.do.startsWith(`${what}:`)); b?.click(); return Boolean(b); };
  const totals = { seconds: 0, minutes: 0, stones: 0, firstEnd: 0, yours: '', advised: 0, freeGuards: 0, compared: 0, keptWrong: [], borrowed: '', reasons: [], signs: [], spent: {} };
  game.byHand = true;
  let phase = '';
  let oddsUp = 0;
  let held = 0;
  let spot = 0;
  let turned = false;
  let teeOnly = false;
  let hurried = false;
  // Where the test player points, in shares of the window; over the rings and a little before them.
  const SPOTS = [[0.5, 0.6], [0.44, 0.35], [0.56, 0.66], [0.52, 0.55], [0.4, 0.62]];
  // Guard, draw, hit, freeze, draw, peel, tap: every call of the card comes up again and again.
  const CALLS_IN_TURN = [1, 2, 5, 3, 2, 6, 4];
  // Each time a stone is to be called, what the browser has kept must be the match on the ice.
  function compareWithTheKept(p) {
    const kept = game.saver.recallMatch()?.match;
    if (!kept) return;
    totals.compared++;
    const worst = kept.ice.polish.reduce((most, v, i) => Math.max(most, Math.abs(v - p.match.ice.polish[i])), 0);
    const apart = kept.stones.length !== p.match.stones.length || kept.stones.some((s, i) => {
      const o = p.match.stones[i];
      return s.inPlay !== o.inPlay || (s.inPlay && Math.hypot(s.x - o.x, s.y - o.y) >= 0.01);
    });
    const wrong = [];
    if (worst >= 0.05) wrong.push(`polish ${worst.toFixed(2)} off`);
    const traffic = kept.ice.worn.reduce((most, v, i) => Math.max(most, Math.abs(v - p.match.ice.worn[i])), 0);
    if (traffic >= 0.06) wrong.push(`traffic ${traffic.toFixed(2)} off`);
    if (kept.stonesPlayed !== p.match.stonesPlayed) wrong.push(`${kept.stonesPlayed} stones played, not ${p.match.stonesPlayed}`);
    if (kept.score.red !== p.match.score.red || kept.score.gold !== p.match.score.gold) wrong.push('another score');
    if (apart) wrong.push('stones moved');
    if (wrong.length) totals.keptWrong.push(`end ${p.match.end}: ${wrong.join(', ')}`);
  }
  function turnTheClock(dt) {
    const p = game.playing;
    if (p.phase !== phase) { phase = p.phase; held = 0; turned = false; if (phase === 'call') { compareWithTheKept(p); press(`Digit${CALLS_IN_TURN[totals.stones % CALLS_IN_TURN.length]}`); } }
    held += dt;
    if (!totals.firstEnd) { const part = `${phase} ${phase === 'run' ? `${p.running?.side} ${p.running?.stone.y < -15 ? 'far' : 'near'}` : ''}`.trim(); totals.spent[part] = (totals.spent[part] ?? 0) + dt; }
    const tag = document.getElementById('what-the-brushes-did');
    if (phase === 'settle' && held <= dt * 1.5 && !tag.hidden && tag.textContent.includes('LANE')) totals.borrowed = tag.textContent;
    for (const { textContent } of document.querySelectorAll('#signs-on-the-ice div')) if (!totals.signs.includes(textContent)) totals.signs.push(textContent);
    const why = phase === 'watch' && held > 0.3 && /(to shut|to guard|to open|down|swept).*/.exec(document.getElementById('help-line').innerText)?.[0].replace(/\d+/, 'n');
    if (why && !totals.reasons.includes(why)) totals.reasons.push(why);
    const tee = teeOnly &&game.stage.camera.position.clone().set(0, 0, 0).project(game.stage.camera);
    const [sx, sy] = tee ? [0.5 + tee.x / 2, 0.5 - tee.y / 2] : SPOTS[spot % SPOTS.length];
    const x = sx * innerWidth;
    const y = sy * innerHeight;
    if (phase === 'call') {
      send('pointermove', x, y, window);
      if (held > 0.6 && held < 0.65 && document.getElementById('help-line')?.textContent.includes('free guard')) totals.freeGuards++;
      // Like a new player it follows the advice of the help line once, and turns the curl.
      if (held > 0.6 && p.odds && !turned && document.getElementById('help-line')?.textContent.includes('the other curl')) { press('KeyQ'); turned = true; totals.advised++; held = 0.2; } else if (held > 0.6 && (oddsUp = p.odds ? oddsUp + dt : 0) > (teeOnly ? 0.6 : 0)) { send('pointerdown', x, y); send('pointerup', x, y, window); }
    } else if (phase === 'aim' && held > 0.3) send('pointerdown', x, y);
    else if (phase === 'push') {
      const needle = parseFloat(document.querySelector('.needle').style.left);
      const mark = parseFloat(document.querySelector('.mark').style.left);
      if (needle >= mark - 0.4) { send('pointerup', x, y, window); spot++; totals.stones++; totals.yours += `${p.call.kind}(${p.call.x.toFixed(1)},${p.call.y.toFixed(1)})${p.odds?.made ?? '?'} `; }
    } else if (phase === 'run' && p.running?.side === 'red') {
      const wants = p.running.stone.y > -18 && p.running.stone.y < -8;
      if (wants !== p.sweepsNow) { send(wants ? 'pointerdown' : 'pointerup', x, y, wants ? canvas : window); p.sweepsNow = wants; }
    }
    if (hurried && ((phase === 'watch' && held > 0.6) || (phase === 'settle' && held > 0.8) || (phase === 'count' && held > 1.5) || (phase === 'rest' && held > 1))) { send('pointerdown', x, y); send('pointerup', x, y, window); }
    game.tick(dt);
    totals.minutes += dt / 60;
    if (!totals.firstEnd && p.match.card.length) totals.firstEnd = totals.minutes * 60;
    return held > 70 ? phase : '';
  }
  globalThis.player = {
    press: click,
    // In a hurry or not; the clock of the first end starts again.
    hurry(on) { hurried = on; totals.minutes = 0; totals.firstEnd = 0; },
    // From now on every shot is a draw to the tee, wherever the camera shows it.
    drawToTheTee() { teeOnly = true; CALLS_IN_TURN.splice(0, CALLS_IN_TURN.length, 2); },
    // Draws one frame and waits until it is really there; the rest of the test plays behind the curtain.
    drawOne() {
      const { stage } = game;
      const { info } = stage.renderer;
      info.autoReset = false;
      info.reset();
      stage.curtain = false;
      const start = performance.now();
      game.tick(1 / 60);
      const gl = stage.renderer.getContext();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      stage.curtain = true;
      return `${(info.render.triangles / 1e6).toFixed(2)} million triangles, ${info.render.calls} calls, ${((performance.now() - start) / 1000).toFixed(1)} s in software`;
    },
    menu(what, inside) {
      if (!click(what)) return false;
      const there = !inside || buttons().some((b) => b.dataset.do.startsWith(inside));
      const back = click('back');
      return there && back && buttons().some((b) => b.dataset.do === 'match');
    },
    // Plays for some seconds of computing; `most` stops after so many stones of the test player, and then at least one is waited for.
    // The clock stands still while the odds of a call are counted: a busy computer needs longer for them, and the player waits.
    play(seconds, most = Infinity) {
      game.stage.curtain = true;
      const start = performance.now();
      const before = totals.stones;
      let stuck = '';
      let spent = 0;
      while (!stuck && (spent < seconds * 1000 || (most !== Infinity && totals.stones === before))) {
        const from = performance.now();
        stuck = turnTheClock(1 / 30);
        if (game.playing.phase !== 'call' || game.playing.odds) spent += performance.now() - from;
        if (document.querySelector('#screens h1')) break;
        if (totals.stones - before >= most && game.playing.phase === 'call') break;
      }
      totals.seconds += (performance.now() - start) / 1000;
      const p = game.playing;
      return { ...totals, stones: most === Infinity ? totals.stones : totals.stones - before, phase: p.phase, stuck, over: Boolean(document.querySelector('#screens h1')), said: document.querySelector('#screens h1')?.innerText.replace(/\s+/g, ' ') ?? '' };
    },
    // Plays on until a phase has lasted so long, so that it can be looked at; `side` waits for a stone of that side.
    until(want, heldFor, side = null, shown = null) {
      game.stage.curtain = true;
      for (let i = 0; i < 9000; i++) {
        if (turnTheClock(1 / 30)) return false;
        if (phase === want && held >= heldFor && (!side || game.playing.running?.side === side) && (!shown || document.querySelector(shown))) return true;
        if (document.querySelector('#screens h1')) return false;
      }
      return false;
    },
    pressAnything(seconds) {
      game.stage.curtain = true;
      const wrong = new Set();
      const seen = new Set();
      let presses = 0;
      let state = 12345;
      const roll = () => { state = (state * 1103515245 + 12345) % 2147483648; return state / 2147483648; };
      const KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'KeyQ', 'KeyM', 'KeyF', 'KeyB', 'KeyP', 'KeyU', 'Space', 'Escape', 'ArrowLeft', 'ArrowRight'];
      const start = performance.now();
      while (performance.now() - start < seconds * 1000) {
        const x = roll() * innerWidth, y = roll() * innerHeight, dice = roll();
        presses++;
        if (dice < 0.3) send('pointermove', x, y, window);
        else if (dice < 0.5) send('pointerdown', x, y);
        else if (dice < 0.68) send('pointerup', x, y, window);
        else if (dice < 0.72) canvas.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: roll() - 0.5 }));
        else if (dice < 0.74) canvas.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }));
        else if (dice < 0.9) dispatchEvent(new KeyboardEvent(roll() < 0.5 ? 'keydown' : 'keyup', { code: KEYS[Math.floor(roll() * KEYS.length)] }));
        else if (buttons().length) { const list = buttons().filter((b) => !b.disabled); list[Math.floor(roll() * list.length)].click(); }
        for (let i = Math.floor(roll() * 12); i >= 0; i--) game.tick(1 / 30);
        const p = game.playing;
        if (!p) { seen.add('title'); continue; }
        seen.add(p.phase);
        const { match } = p;
        if (match.stones.some((s) => ![s.x, s.y, s.vx, s.vy].every(Number.isFinite))) wrong.add(`a stone is nowhere in ${p.phase}`);
        if (!Number.isFinite(match.score.red + match.score.gold) || match.stonesPlayed > 16 || match.stonesPlayed < 0) wrong.add(`the count is off in ${p.phase}`);
        if (/NaN|undefined|null/.test(document.body.innerText)) wrong.add(`words without sense in ${p.phase}: ${/.{0,30}(NaN|undefined|null).{0,20}/.exec(document.body.innerText)[0]}`);
      }
      for (const code of KEYS) dispatchEvent(new KeyboardEvent('keyup', { code }));
      send('pointerup', 0, 0, window);
      const ice = game.playing?.match.ice.polish;
      if (ice?.some((v) => !(v >= 0 && v <= 1))) wrong.add('the ice holds polish that cannot be');
      return { wrong: [...wrong], presses, seen: [...seen].join(' ') };
    },
    // Takes the match out of the browser's store as it is kept now, plays the real one on to its next stone, and compares the two.
    keptAndPlayedOn() {
      const kept = game.saver.recallMatch().match;
      const p = game.playing;
      for (let i = 0; i < 900 && !['call', 'think'].includes(p.phase); i++) game.tick(1 / 30);
      const line = (m) => [m.end, m.stonesPlayed, m.hammer, m.score.red, m.score.gold].join();
      const off = kept.ice.polish.reduce((most, v, i) => Math.max(most, Math.abs(v - p.match.ice.polish[i])), 0);
      return { same: line(kept) === line(p.match) && off < 0.05, said: `${line(kept)} and ${line(p.match)}, polish ${off.toFixed(3)} off` };
    },
    takeBack() {
      const p = game.playing;
      const before = p.match.stonesPlayed;
      press('KeyU');
      return p.match.stonesPlayed === before - 1;
    },
    pause() {
      press('KeyP');
      const there = buttons().some((b) => b.dataset.do === 'on');
      if (!there) return Boolean(document.querySelector('#screens h1'));
      click('on');
      return !buttons().length;
    },
  };
  return true;
}
