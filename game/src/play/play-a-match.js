// Plays a match on the stage: call, broom, push, sweep, rest, count, and the quiet minute while the shade moves on.
import { situationFor, situationOf, sideToThrow, letGo, runOneStep, afterTheStone, countTheEnd, clearTheRings, letTheMinutePass, REST_PARTS, hourNow, layOutTheStones, shadeNow, whoseLane } from '../match/whole-match.js';
import { streaksAfterAKnock } from '../stones/streaks-after-a-knock.js';
import { STEP } from '../rules/stone-rests-where-friction-stops-it.js';
import { whereOnTheSheet } from '../rules/sheet-house-and-hog-lines.js';
import { isHammerStone } from '../rules/sixteen-stones-an-end.js';
import { guardsUnderProtection } from '../rules/free-guard-zone.js';
import { shouldBlank } from '../rules/blank-it-or-take-one.js';
import { metresOfLane, polishAt } from '../rules/brush-trail-polishes-a-lane.js';
import { weightOnTheGauge, GAUGE, nameOfWeight, sparedByTheIce } from '../rules/weight-gauge-guard-draw-hit-peel.js';
import { planTheShot } from '../rules/skip-plans-the-end-around-the-shade.js';
import { trueOdds } from '../rules/take-out-or-draw-with-true-odds.js';
import { broomAndWeight, STOPPING } from '../skips/broom-and-weight-for-a-call.js';
import { playInTheHead } from '../skips/play-it-in-the-head.js';
import { sweepersJudge } from '../skips/when-the-sweepers-sweep.js';
import { diceOfTheDay } from '../skips/dice-of-the-day.js';
import { PLACES, cameraWalk, iceUnderTheMouse, onTheScreen } from '../camera/where-the-camera-stands.js';
import { CALLS, callAndOddsPanel, oddsText } from '../board/call-and-odds-panel.js';
import { skipCallsOut } from '../audio/skip-calls-out.js';
import { callFromTheMouse, nameOfCall } from './call-from-the-mouse.js';
import { brushReading, restFromHere, twinWithoutBrushes, whatTheBrushesChanged } from './what-the-brushes-changed.js';
import { metresOnTheLane, thinkOfTheReply } from '../skips/reply-down-your-lane.js';
import { howLongTheLaneWillLast, laneInWords } from '../skips/how-long-the-lane-will-last.js';
import { whyTheRivalCallsIt } from '../skips/why-the-rival-calls-it.js';
import { liftTheTwin, ringAround, whereItWouldHaveStopped } from './the-stone-nobody-swept.js';
import { liftTheSweptWay, theWayTheBrushesMade } from './the-way-the-brushes-made.js';
import { shoutOver } from './shouts-over-heads.js';
import { yourHand } from './your-own-hand.js';
import { measureOverTheStones } from './measure-the-stones.js';
import { WHILE_YOUR_STONE_RUNS } from './what-to-do-while-it-runs.js';
import { signsForANewcomer } from './signs-for-a-newcomer.js';

const SAFE = { trials: 60 };
const EMPTY_WAY = -15;

export function playAMatch({ stage, show, input, sounds, options, saver, setup, onOver, onEndCounted, onBack }) {
  const { match, rival, humans } = setup;
  const walk = cameraWalk(stage.camera);
  const hand = yourHand(saver);
  const signs = signsForANewcomer(saver, stage.camera);
  let readingTime = 0;
  const dice = diceOfTheDay(match.seed * 31 + 7);
  const canvasSize = () => [innerWidth, innerHeight];
  const brushTag = document.getElementById('what-the-brushes-did');
  const helpLine = document.getElementById('help-line');
  let phase = 'call';
  let since = 0;
  let time = 0;
  let kind = 'draw';
  let turn = -1;
  let call = null;
  let thrown = null;
  let odds = null;
  let oddsWaits = 0;
  let solvedAt = '';
  let lockedX = 0;
  let speed = null;
  let thinking = null;
  let plan = null;
  let run = null;
  let twin = null;
  let reading = null;
  let nextReading = 0;
  let steps = 0;
  let count = null;
  let advice = '';
  let danger = '';
  let laneWord = '';
  let thoughts = [];
  let tally = null;
  let rimeWaits = 0;
  let newest = 0;
  let restPart = 0;
  let restHour = 0;
  let lanesLeft = 0;
  let undo = null;
  let lastWord = '';
  let mapView = false;
  let ended = false;
  let liftTheStick = () => {};
  const callPanel = callAndOddsPanel(show.places.call, pick);

  const streaks = streaksAfterAKnock(show.lines);

  show.begin(match, rival);
  show.nextShade();
  match.onKnock = (a, b, force) => {
    sounds.knock(force);
    streaks.knock(a, b);
    if (force > 0.8) walk.feel(force);
    show.life.breath.dust((a.x + b.x) / 2, (a.y + b.y) / 2, Math.round(Math.min(330, 8 + force * force * 39)), Math.min(1.9, force * 0.66));
  };
  walk.jump(PLACES.call());

  function change(next) { phase = next; since = 0; }
  const human = () => humans[sideToThrow(match)];
  function pick(what) {
    if (phase !== 'call' && phase !== 'aim') return;
    if (what === 'handle') turn = -turn; else { kind = what; change('call'); }
    solvedAt = '';
    sounds.tick();
  }

  function beginStone() {
    call = null; thrown = null; odds = null; speed = null; run = null; twin = null; reading = null; plan = null; lastWord = ''; solvedAt = ''; danger = ''; laneWord = '';
    match.cheer = null;
    brushTag.hidden = true;
    show.lines.lift('path'); show.lines.lift('coming'); show.lines.lift('broom'); liftTheTwin(show.lines); liftTheSweptWay(show.lines);
    if (saver && setup.keep) saver.keepMatch(setup);
    signs.lift();
    if (human()) {
      change('call');
      if (isHammerStone(match.stonesPlayed) && !setup.oneStone) signs.hammerInHand();
    } else {
      change('think');
      thinking = planTheShot(situationFor(match, rival), { ...rival, quick: options.level === 0 }, match.dice);
    }
  }

  function solve() {
    const [w, h] = canvasSize();
    const point = iceUnderTheMouse(stage.camera, input.x, input.y, w, h);
    if (!point) return;
    const wanted = callFromTheMouse(kind, turn, point, match.stones, sideToThrow(match));
    const stamp = `${wanted.kind}${wanted.turn}${wanted.x.toFixed(2)}${wanted.y.toFixed(2)}`;
    if (stamp === solvedAt) return;
    solvedAt = stamp;
    call = wanted;
    const situation = situationOf(match);
    thrown = broomAndWeight(call, situation);
    odds = null;
    tally = null;
    thoughts = [];
    danger = '';
    laneWord = '';
    liftTheReply();
    oddsWaits = 0.14;
    drawPath();
  }

  function drawPath() {
    if (options.help === 0 && phase !== 'aim') { show.lines.lift('path'); return; }
    const seen = playInTheHead(situationOf(match), thrown, { dt: 1 / 30, keepPath: true });
    const last = Math.floor(seen.path.length * (options.help === 2 ? 0.55 : 0.68));
    const color = sideToThrow(match) === 'red' ? '#c4161f' : '#d19a00';
    if (options.help > 0) show.lines.lay('path', seen.path.slice(last).filter((_, i, all) => i % 3 === 0 || i === all.length - 1), { color, wide: 0.06, dash: [0.16, 0.1], strength: 0.95, fade: 0.25 });
    show.lines.lay('broom', [[thrown.broom, 0.3], [thrown.broom * 0.86, -5.4]], { color: '#16323b', wide: 0.022, strength: 0.4 });
  }

  // `portion`: so many trials now, the rest in the next frames.
  function countOdds(portion) {
    const situation = situationOf(match);
    const newDice = () => diceOfTheDay(match.seed + match.stonesPlayed * 17 + match.end);
    const oddsOf = (what, throwIt, trials, dice = newDice()) => trueOdds(what, throwIt, situation, human() ? hand.spread() : rival.hand, (s, attempt, sweep) => playInTheHead(s, attempt, { sweep, dt: 1 / 20 }), dice, trials);
    const wanted = human() ? 100 : SAFE.trials;
    // The throw as it was called: the broom may be moved while the counting goes on.
    tally ??= { made: 0, swept: 0, trials: 0, lies: new Array(9).fill(0), dice: newDice(), thrown: { ...thrown } };
    const part = oddsOf(call, tally.thrown, Math.min(portion, wanted - tally.trials), tally.dice);
    for (const n of ['made', 'swept', 'trials']) tally[n] += part[n];
    part.lies.forEach((often, n) => { tally.lies[n] += often; });
    if (tally.trials < wanted) return;
    odds = { ...part, made: tally.made, swept: tally.swept, trials: tally.trials, lies: tally.lies };
    tally = null;
    advice = '';
    // The rest of the thinking waits for the next frames, one small step in each, so that the picture never stands still.
    lookAtTheLane(situation);
    thoughts = [lookOneStoneAhead(situation), adviseOnTheCall(situation, oddsOf)];
  }

  // What would the brushes leave behind on this way, and for whom?
  function lookAtTheLane(situation) {
    laneWord = '';
    if (!human() || options.help === 0 || setup.oneStone || !STOPPING.has(call.kind)) return;
    const { path } = playInTheHead(situation, thrown, { dt: 1 / 24, keepPath: true });
    laneWord = laneInWords(howLongTheLaneWillLast(path, match.day, match.end), {
      hammer: match.hammer === situation.side ? 'your' : humans[match.hammer] ? 'the other side\u2019s' : `${rival.name}\u2019s`,
      isTheHammer: isHammerStone(match.stonesPlayed), nextEnd: match.end < match.ends ? match.end + 1 : 0,
    });
  }

  function* adviseOnTheCall(situation, oddsOf) {
    if (!human() || odds.made > 25 || setup.oneStone) return;
    if (guardsUnderProtection(match.stones, match.stonesPlayed, sideToThrow(match)).some((g) => g.stone.id === call.target) && call.kind !== 'freeze') {
      advice = 'A <b>free guard</b>: until the sixth stone of the end it may not be knocked out. Draw round it.';
      return;
    }
    // A guard in the way is often no guard for the other curl: try it, and say so when it is much better.
    const other = { ...call, turn: -call.turn };
    const otherThrow = broomAndWeight(other, situation);
    yield;
    const { made, trials } = oddsOf(other, otherThrow, 30);
    if (made / trials > odds.made / odds.trials + 0.2) advice = `The road is blocked. <b>Q</b>, the other curl: <b>${Math.round(made * 100 / trials)}</b> in 100.`;
    else if (odds.made <= 10 && STOPPING.has(call.kind) && match.stonesPlayed >= 5) advice = 'Blocked both ways: draw elsewhere, or clear the road with <b>5</b> hit or <b>6</b> peel.';
  }

  // If the call comes off as meant, what will the rival do next to the stone that lies best, and down whose lane?
  function* lookOneStoneAhead(situation) {
    danger = '';
    liftTheReply();
    if (options.help === 0 || setup.oneStone || match.stonesPlayed >= 15) return;
    if (!human()) {
      const metres = metresOnTheLane(match.ice, playInTheHead(situation, thrown, { dt: 1 / 24, keepPath: true }).path, 0.4, (x, y) => whoseLane(match, x, y) === (situation.side === 'red' ? 'gold' : 'red'));
      const why = plan ? whyTheRivalCallsIt(plan, situation, { whose: (x, y) => whoseLane(match, x, y), ridden: metres }) : '';
      danger = why && `, ${why}`;
      return;
    }
    const stones = playInTheHead(situation, thrown, { dt: 1 / 24 }).stones.filter((s) => s.inPlay);
    const reply = yield* thinkOfTheReply(situation, stones, rival.hand, match.seed + match.stonesPlayed, { trials: 50, thick: [0], whose: (x, y) => whoseLane(match, x, y) === situation.side });
    if (!reply) return;
    const share = Math.round(reply.made * 100 / reply.trials);
    const who = humans[situation.side === 'red' ? 'gold' : 'red'] ? 'The other side' : rival.name;
    danger = share === 0 ? `Then ${who} has <b>no way</b> to hit your best stone.` : share < 40 ? `Then ${who} can hit your best stone only <b>${share}</b> in 100.`
      : `Then ${who} hits your best stone <b>${share}</b> in 100${reply.onLane > 4 ? `, <b>${reply.onLane.toFixed(0)}\u00a0m</b> down your lane` : ''}.`;
    const color = situation.side === 'red' ? '#ffd21a' : '#e01522';
    // The way ends at the first stone it meets, whether that is the one it is meant for or not.
    const knock = reply.path.findIndex((p) => stones.some((s) => Math.hypot(p[0] - s.x, p[1] - s.y) < 0.33));
    show.lines.lay('reply', reply.path.slice(0, knock < 0 ? undefined : knock + 1).filter((p, i) => i % 3 === 0 && p[1] > -13), { color, wide: 0.07, dash: [0.2, 0.16], strength: 0.95, fade: 0.2 });
    show.lines.lay('reply-ring', ringAround(reply.target.x, reply.target.y, 0.2), { color: situation.side === 'red' ? '#e01522' : '#ffd21a', wide: 0.06 });
  }

  function liftTheReply() {
    show.lines.lift('reply');
    show.lines.lift('reply-ring');
  }

  function release(finalSpeed) {
    thoughts = [];
    liftTheReply();
    undo = { stones: match.stones.map((s) => ({ ...s })), polish: match.ice.polish.slice(), fresh: match.ice.fresh.slice(), dice: match.dice.state, breath: { ...match.sweepers } };
    const mine = human();
    run = letGo(match, { ...thrown, speed: finalSpeed, turn: call.turn }, mine ? { weight: 0, line: options.level === 0 ? 0.012 : 0.03, frost: rival.hand.frost } : rival.hand);
    if (mine) hand.remember(finalSpeed / thrown.speed - 1);
    speed = run.thrown.speed;
    run.stone.releasedX = run.stone.x;
    twin = twinWithoutBrushes(run, match.ice);
    steps = 0;
    nextReading = 0;
    show.lines.lift('broom');
    change('run');
  }

  function look() {
    const path = [];
    const coming = restFromHere(run.stone, match.ice, path);
    reading = whatTheBrushesChanged(twin, coming, [...run.path, ...path]);
    if (run.stone.y > -20 && options.help > 0) show.lines.lay('coming', path.filter((_, i) => i % 3 === 0), { color: '#ffffff', wide: 0.04, strength: 0.7 });
    if (match.sweepers[run.side].metres > 1 && run.knocks === 0) {
      whereItWouldHaveStopped(show.lines, twin, Math.max(-22, run.stone.y - 9), run.side);
      theWayTheBrushesMade(show.lines, run.path, run.stone, Math.max(-22, run.stone.y - 9));
    }
    if (!STOPPING.has(call.kind) || run.knocks) return;
    const short = call.y - coming.y;
    say(short > 0.45 ? 'HURRY' : short < -0.4 && match.sweepers[run.side].working ? 'WHOA' : run.stone.y > -12 && short > 0.1 ? 'CLEAN' : '');
  }

  function say(word) {
    if (word === lastWord) return;
    lastWord = word;
    if (!word) { shoutOver(null); return; }
    skipCallsOut(sounds, run && run.side === 'gold' ? rival.animal : 'otter', word);
    shoutOver(`${word}!`, () => {
      const crew = show.crews.crews[run?.side ?? 'red'].skip.root.position;
      return onTheScreen(stage.camera, crew.x, 1.6, -crew.z, ...canvasSize());
    }, 1.3);
  }

  function stopped() {
    sounds.still();
    lastWord = '';
    shoutOver(null);
    show.lines.lift('coming');
    streaks.lift();
    const metres = match.sweepers[run.side].metres;
    const changed = metres > 0.5 && run.knocks === 0 && run.stone.inPlay ? whatTheBrushesChanged(twin, run.stone, run.path) : null;
    run.said = run.ruleBroken ? 'FREE GUARD: PUT BACK' : run.stone.short ? 'SHORT OF THE HOG LINE' : borrowedLane() ? borrowedLane() : changed ? `SWEPT ${metres.toFixed(0)}\u00a0m: ${changed.farther.toFixed(1)}\u00a0m FARTHER, ${changed.straighter.toFixed(1)}\u00a0m STRAIGHTER` : run.stone.inPlay && run.stone.y > -6.4 ? `RESTS: ${whereOnTheSheet(run.stone.x, run.stone.y).toUpperCase()}` : '';
    brushTag.hidden = !run.said;
    brushTag.textContent = run.said;
    match.cheer = null;
    readingTime = humans[run.side] && metres > 3 && !setup.oneStone ? signs.laneIsMade(run, match.ice, shadeNow(match)) : 0;
    change('settle');
  }

  // The rival's stone came up a lane that your brushes made: say so, it is the price of every lane.
  function borrowedLane() {
    if (run.borrowedMetres < 6 || (humans[run.side] && !humans[run.side === 'red' ? 'gold' : 'red'])) return '';
    const whose = humans[run.side] ? (run.side === 'red' ? 'GOLD\u2019S' : 'RED\u2019S') : 'YOUR';
    return `RODE ${run.borrowedMetres.toFixed(0)}\u00a0m OF ${whose} LANE`;
  }

  function next() {
    const more = afterTheStone(match);
    if (setup.oneStone) { count = countTheEnd(match); ended = true; brushTag.hidden = true; onOver?.(match, count); return; }
    if (more) { beginStone(); return; }
    brushTag.hidden = true;
    show.lines.lift('path'); liftTheTwin(show.lines); liftTheSweptWay(show.lines);
    count = countTheEnd(match);
    if (setup.oneEnd) match.over = true;
    match.counted = !match.over;
    if (saver && setup.keep && match.counted) saver.keepMatch(setup);
    newest = match.card[match.card.length - 1].end;
    match.cheer = count.side;
    liftTheStick = measureOverTheStones(stage.scene, count);
    sounds.card();
    if (count.side) skipCallsOut(sounds, count.side === 'red' ? 'otter' : rival.animal, 'YES');
    onEndCounted?.(match, count);
    change('count');
  }

  function startRest() {
    liftTheStick();
    if (match.over) { ended = true; onOver?.(match, count); return; }
    newest = 0;
    match.cheer = null;
    clearTheRings(match);
    match.counted = false;
    restPart = 0;
    restHour = hourNow(match);
    lanesLeft = metresOfLane(match.ice);
    show.nextShade();
    change('rest');
  }

  input.on = (name) => {
    if (ended) return;
    if (name === 'back') { if (phase === 'aim') { change('call'); solvedAt = ''; } else onBack?.(); return; }
    if (name === 'pause') { onBack?.(); return; }
    if (name === 'map') { mapView = !mapView; return; }
    if (name === 'handle') { if (phase === 'call' || phase === 'aim') pick('handle'); return; }
    if (name === 'brushes') { const s = match.sweepers[sideToThrow(match)]; s.brushes = s.brushes === 2 ? 1 : 2; return; }
    if (name.startsWith('call-')) { pick(CALLS[Number(name.slice(5)) - 1]); return; }
    if (name === 'undo' && setup.practice && undo && phase !== 'run') { takeBack(); return; }
    if (name === 'press') {
      sounds.wake();
      if (phase === 'call' && call) { lockedX = input.x; change('aim'); sounds.tick(); } else if (phase === 'aim' && since > 0.12) change('push');
      else if (phase === 'settle' && since > 0.3) next();
      else if (phase === 'count' && since > 1) startRest();
      // Whoever has seen enough goes on: the rival lets go at once, the rest of the quiet minute passes in one breath.
      else if (phase === 'watch' && since > 0.5) release(thrown.speed);
      else if (phase === 'rest' && since > 0.8) since = REST_PARTS * 0.55 + 0.7;
    }
    if (name === 'release' && phase === 'push') {
      if (since < 0.12) { change('aim'); return; }
      release(weightOnTheGauge(since));
    }
  };

  function takeBack() {
    match.ice.polish.set(undo.polish);
    match.ice.fresh.set(undo.fresh);
    match.stones.forEach((s, i) => Object.assign(s, undo.stones[i]));
    match.dice.state = undo.dice;
    if (match.stonesPlayed > 0) match.stonesPlayed--;
    match.running = null;
    undo = null;
    beginStone();
  }

  function think() {
    const until = performance.now() + 7;
    while (thinking && performance.now() < until) {
      const step = thinking.next();
      if (step.done) { plan = step.value; thinking = null; }
    }
    if (plan && since > 0.7) {
      ({ call, thrown } = plan);
      odds = null;
      tally = null;
      drawPath();
      change('watch');
    }
  }

  function advance(dt) {
    since += dt;
    time += dt;
    if (thoughts[0]?.next().done) thoughts.shift();
    // Whoever clicks quickly does not wait for the odds, and a rival's call shows first: the counting goes on meanwhile.
    if ((phase === 'aim' || phase === 'watch') && !odds) countOdds(20);
    if (phase === 'call') {
      solve();
      if (call && !odds && (oddsWaits -= dt) < 0) countOdds(25);
    } else if (phase === 'aim') {
      const [w] = canvasSize();
      const moved = (lockedX - input.x) / w * 7;
      const broom = Math.max(-2.4, Math.min(2.4, thrown.base ?? thrown.broom));
      thrown.base = broom;
      const wanted = Math.max(-2.4, Math.min(2.4, broom + moved));
      if (Math.abs(wanted - thrown.broom) > 0.004) { thrown.broom = wanted; drawPath(); }
    } else if (phase === 'push') {
      speed = weightOnTheGauge(since);
      if (since > GAUGE.fullSeconds + 0.5) release(speed);
    } else if (phase === 'think') think();
    else if (phase === 'watch') {
      if (since > 1.1) speed = 1.5 + (thrown.speed - 1.5) * Math.min(1, (since - 1.1) / 0.5);
      if (since > 1.7) release(thrown.speed);
    } else if (phase === 'run') runOn(dt);
    else if (phase === 'settle') { if (since > Math.max(readingTime, run.said ? 1.7 : 0.8)) next(); } else if (phase === 'count') { if (since > 5.5) startRest(); } else if (phase === 'rest') {
      while (restPart < REST_PARTS && since > (restPart + 1) * 0.55) { restPart++; restHour = letTheMinutePass(match, restPart); lanesLeft = metresOfLane(match.ice); if (restPart % 2) sounds.crackle(); }
      if (since > REST_PARTS * 0.55 + 0.6) beginStone();
    }
  }

  // The empty way up the sheet goes quickly, a little less so while you sweep; the last fifteen metres of your own stone,
  // where it is decided, run at true speed. With the brushes up, the last crawl and what rolls on after a knock hurry too.
  function howFastItRuns(stone, mine, sweeping) {
    const far = stone.y < EMPTY_WAY;
    const slow = Math.hypot(stone.vx, stone.vy);
    if (mine) return far ? (sweeping ? 2 : 3.5) : !sweeping && (run.knocks > 0 || slow < 0.4) ? 2 : 1;
    if (options.rivalPace === 1) return 1;
    return options.rivalPace * (far ? 2 : slow < 0.6 ? 1.5 : 1);
  }

  function runOn(dt) {
    const mine = humans[run.side];
    const fast = input.keys.has('KeyF') ? 4 : howFastItRuns(run.stone, mine, input.held);
    steps += dt * fast / STEP;
    const sweepers = match.sweepers[run.side];
    const wasTired = sweepers.breath;
    while (steps >= 1) {
      steps--;
      if (mine) {
        run.wantsBrushes = input.held;
        const [w, h] = canvasSize();
        const point = iceUnderTheMouse(stage.camera, input.x, input.y, w, h);
        // Near the stone the mouse leads the brushes a little to one side; far from it they sweep straight ahead of the stone.
        const beside = point ? point.x - run.stone.x : 9;
        const wish = options.level > 0 && Math.abs(beside) < 0.8 && Math.abs(point.y - run.stone.y) < 2.5 ? Math.max(-0.24, Math.min(0.24, beside * 0.6)) : 0;
        sweepers.offset += (wish - sweepers.offset) * 0.05;
      } else if (Math.floor(run.seconds / STEP) % 24 === 0) run.wantsBrushes = sweepersJudge(run.stone, call, situationFor(match, rival).ice, rival);
      if (!runOneStep(match)) { stopped(); return; }
    }
    if (Math.floor(wasTired * 12) !== Math.floor(sweepers.breath * 12) && sweepers.working) sounds.pant(1 - sweepers.breath);
    if (run.oldLaneMetres > 2 && run.knocks === 0) signs.stoneRidesALane(run.stone);
    if ((nextReading -= dt) < 0) { nextReading = 0.16; look(); }
    const s = run.stone;
    sounds.running(s.inPlay ? Math.hypot(s.vx, s.vy) : 0, polishAt(match.ice, s.x, s.y), sweepers.working ? 1 : 0, run.seconds);
  }

  function eye(dt) {
    if (mapView && phase !== 'push') { walk.walk(PLACES.plan(), dt, 4); return; }
    if (phase === 'push' || (phase === 'watch' && since > 0.9)) walk.walk(PLACES.push(), dt, 7);
    else if (phase === 'run') walk.walk(PLACES.run(run.stone), dt, run.stone.y < -27 ? 5 : 3);
    else if (phase === 'count') walk.walk(PLACES.count(show.far), dt, 2);
    else if (phase === 'rest') walk.walk(PLACES.rest(show.far), dt, 1.6);
    else walk.walk(PLACES.call(), dt, 2.8);
  }

  function boards() {
    const side = sideToThrow(match);
    const mine = human();
    const playing = ['call', 'aim', 'push', 'think', 'watch', 'run', 'settle'].includes(phase);
    // While the end is counted the painted board on the bank does the talking.
    show.panelsVisible({ board: phase !== 'count', map: phase !== 'push' && phase !== 'count', gauge: playing, call: mine && (phase === 'call' || phase === 'aim') });
    const sweepers = match.sweepers[run ? run.side : side];
    const who = side === 'red' ? 'OTTERS' : rival.name.toUpperCase();
    show.panels.gauge.show({
      speed: phase === 'push' || phase === 'run' || phase === 'settle' || (phase === 'watch' && since > 1.1) ? speed : null,
      called: thrown && options.help > 0 ? (plan ? plan.thrown.speed : thrown.speed) : null,
      call,
      shot: phase === 'push' ? nameOfWeight(speed, thrown && options.help > 0 ? sparedByTheIce(plan ? plan.thrown.speed : thrown.speed, call) : 0) : call ? nameOfCall(call) : `${who} TO THROW`,
      note: phase === 'run' || phase === 'settle' ? `${speed.toFixed(2)}\u00a0m/s` : isHammerStone(match.stonesPlayed) ? 'HAMMER STONE' : `STONE ${Math.min(16, match.stonesPlayed + 1)} OF 16`,
      sweepers,
      reading: reading && match.sweepers[run?.side ?? side].metres > 0.5 && run?.knocks === 0 ? brushReading(reading) : '',
    });
    if (mine) callPanel.show({ kind, turn, text: `${oddsText(odds)}${laneWord ? `<br><span class="lane">${laneWord}</span>` : ''}${danger ? `<br><span class="danger">${danger}</span>` : ''}` });
    const words = {
      call: `<b>Point</b> where the stone should go, <b>click</b> to call it. ${(odds && advice) || blankAdvice() || 'Keys 1-6 the shot, Q the curl, M from above.'}`,
      aim: 'Move the <b>broom</b> left or right, then <b>hold</b> to push out of the hack. Right click: call again.',
      push: 'Let go at the <b>red mark</b>: the weight you set is the weight you play.',
      run: mine ? WHILE_YOUR_STONE_RUNS : `${rival.name}: ${call ? nameOfCall(call) : 'on its way'}${danger}. F: faster.`,
      think: `${rival.name} looks at the ice and the clock\u2026`,
      watch: call ? `${rival.name} calls: ${nameOfCall(call)}${odds ? `, ${Math.round(odds.made * 100 / odds.trials)} in 100` : ''}${danger}` : '',
      settle: '', count: endWords(), rest: `The quiet minute: the shade moves on, lanes in the sun cloud over. <b>${lanesLeft.toFixed(0)}\u00a0m</b> of lane are left. Click: go on.`,
    }[phase];
    helpLine.hidden = !words;
    if (words && helpLine.innerHTML !== words) helpLine.innerHTML = words;
    if (!brushTag.hidden && run) {
      const at = onTheScreen(stage.camera, run.stone.x, 0.1, Math.min(1.8, run.stone.y), ...canvasSize());
      brushTag.style.left = `${Math.max(180, Math.min(innerWidth - 180, at.x))}px`;
      brushTag.style.top = `${Math.max(innerHeight * 0.3, Math.min(innerHeight * 0.66, at.y - innerHeight * 0.13))}px`;
    }
  }

  // With the hammer stone in hand and nobody else to come: is one point worth giving the hammer away?
  function blankAdvice() {
    if (setup.oneStone || setup.practice || setup.oneEnd || !isHammerStone(match.stonesPlayed)) return '';
    const side = sideToThrow(match);
    const lead = match.score[side] - match.score[side === 'red' ? 'gold' : 'red'];
    const endsLeft = match.ends + match.extra - match.end + 1;
    if (endsLeft < 2) return 'Last stone of the last end.';
    return shouldBlank(lead, endsLeft) ? 'Two or none: here a <b>blank</b> is worth more than one point.' : 'Here <b>one point</b> is worth more than keeping the hammer.';
  }

  function endWords() {
    if (!count) return '';
    if (!count.side) return 'Blank end: the hammer stays where it was.';
    const name = count.side === 'red' ? 'Otters' : rival.name;
    const how = `${count.was === 'steal' ? 'steal' : 'score'}${count.side === 'red' ? '' : 's'}`;
    return `<b>${name} ${how} ${count.points}</b>. The hammer ${count.was === 'steal' ? 'stays with' : 'goes to'} ${match.hammer === 'red' ? 'the otters' : rival.name}.`;
  }

  beginStone();
  return {
    match,
    get phase() { return phase; },
    get call() { return call; },
    get aim() { return thrown; },
    get odds() { return odds; },
    get running() { return run; },
    stop() { ended = true; signs.lift(); liftTheStick(); sounds.still(); shoutOver(null); brushTag.hidden = true; helpLine.hidden = true; show.panelsVisible(false); show.lines.liftAll(); input.on = () => {}; },
    replayStone() { layOutTheStones(match); beginStone(); },
    tick(dt) {
      if (!ended) advance(dt);
      if (!ended) eye(dt);
      signs.move(dt);
      const moving = phase === 'run' && run;
      if (moving) streaks.follow(match.stones);
      show.frame({
        side: run && phase !== 'call' ? run.side : sideToThrow(match), broom: thrown?.broom ?? 0, stone: run?.stone ?? null,
        sweeping: Boolean(moving && match.sweepers[run.side].working), offset: run ? match.sweepers[run.side].offset : 0,
        brushes: run ? match.sweepers[run.side].brushes : 2, phase: moving ? 'running' : phase === 'push' || (phase === 'watch' && since > 1.1) ? 'pushing' : phase,
        time, seconds: moving ? run.seconds : phase === 'watch' ? since - 1.1 : since,
      }, phase === 'rest' ? restHour : hourNow(match), newest);
      show.life.breath.move(dt);
      // Every tenth of a second each brush throws up its rime, and now and then a sweeper's breath hangs in the air.
      if (moving && match.sweepers[run.side].working && (rimeWaits -= dt) < 0) {
        rimeWaits = 0.1;
        for (const side of match.sweepers[run.side].brushes === 2 ? [-0.16, 0.16] : [0.16]) show.life.breath.dust(run.stone.x + side, run.stone.y + 0.36, 4, 0.5);
        const who = show.crews.crews[run.side][Math.random() < 0.5 ? 'sweeperA' : 'sweeperB'].root.position;
        if (Math.random() < 0.5) show.life.breath.exhale(who.x, 0.95, -who.z + 0.25, 0, 1);
      }
      if (dice.roll() < dt * 0.5) for (const { one } of show.life.watchers.slice(0, 1)) show.life.breath.exhale(one.root.position.x, 1.05, -one.root.position.z, -Math.sign(one.root.position.x), 0);
      if (moving) stage.focus.set(run.stone.x * 0.5, 0, -Math.max(-32, Math.min(0, run.stone.y + 2)));
      else stage.focus.set(0, 0, phase === 'push' || phase === 'watch' ? 36 : 2);
      stage.draw();
      if (!ended) boards();
    },
  };
}
