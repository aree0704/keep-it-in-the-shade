// Opens the rink: one stage, one clock, and the way from the title into a match, a Bonspiel day, a problem or practice.
import { rinkStage } from '../camera/rink-stage.js';
import { showTheMatch } from './show-the-match.js';
import { playAMatch } from './play-a-match.js';
import { followTheHead } from './shouts-over-heads.js';
import { newMatch } from '../match/whole-match.js';
import { theLastFourStones } from '../match/the-last-four-stones.js';
import { mouseAndKeys } from '../input/mouse-and-keys.js';
import { soundsOfTheIce } from '../audio/sounds-of-the-ice.js';
import { tuneOnPluckedStrings } from '../audio/tune-on-plucked-strings.js';
import { keptInTheBrowser } from '../saving/kept-in-the-browser.js';
import { titleAndMenus } from '../screens/title-and-menus.js';
import { rivalById } from '../skips/eight-rival-skips.js';
import { lochById } from '../lochs/twelve-lochs.js';
import { bonspielOfTwelveDays } from '../bonspiel/twelve-winter-days.js';
import { LAST_STONE_PROBLEMS } from '../problems/thirty-six-last-stones.js';
import { setTheProblem, isSolved } from '../problems/set-the-last-stone.js';
import { PLACES, cameraWalk } from '../camera/where-the-camera-stands.js';
import { lighterPictureWhenSlow } from '../camera/lighter-picture-when-slow.js';
import { aGameOnTheTitle } from '../screens/a-game-on-the-title.js';

export function openTheRink() {
  const saver = keptInTheBrowser();
  const options = { help: 1, level: 1, rivalPace: 3, sound: 80, music: 60, detail: 1, board: 0, ...(saver.recall('options') ?? {}) };
  const canvas = document.getElementById('rink');
  const first = newMatch({ loch: lochById('tower'), ends: 8, seed: 11 });
  const stage = rinkStage(canvas, first.ice);
  const show = showTheMatch(stage);
  show.panels.board.short = options.board === 1;
  const sounds = soundsOfTheIce(options);
  const tune = tuneOnPluckedStrings(sounds, options);
  const input = mouseAndKeys(canvas);
  let playing = null;
  let paused = false;
  let lastSetup = null;
  let title = null;
  // A machine that cannot keep up gets a lighter picture for this visit; a new choice in the options is tried in full.
  let lighter = 1;
  let chosen = options.detail;

  const game = {
    saver, options, sounds, tune, stage, byHand: false, problems: LAST_STONE_PROBLEMS,
    optionsChanged() {
      if (options.detail !== chosen) { chosen = options.detail; lighter = 1; }
      show.panels.board.short = options.board === 1;
      saver.keep('options', options);
      sounds.loudness();
      fit();
    },
    start(setup) {
      playing?.stop();
      title = null;
      tune.hush();
      screens.close();
      paused = false;
      lastSetup = setup;
      playing = playAMatch({ stage, show, input, sounds, options, saver, setup, onOver, onBack: pause });
      game.playing = playing;
    },
    match(pick) {
      const seed = (Date.now() % 100000) + 1;
      game.start({ mode: 'match', keep: true, match: newMatch({ loch: lochById(pick.loch), ends: pick.ends, seed, hammer: seed % 2 ? 'red' : 'gold' }), rival: rivalById(pick.rival), humans: { red: true, gold: Boolean(pick.friend) }, again: () => game.match(pick) });
    },
    quick() {
      const seed = (Date.now() % 9973) + 1;
      const rival = rivalById(['bracken', 'sorrel', 'fergus'][seed % 3]);
      const loch = lochById(['tower', 'longwood', 'crows'][seed % 3]);
      game.start({ mode: 'quick', oneEnd: true, match: theLastFourStones({ loch, seed, rival }), rival, humans: { red: true, gold: false }, again: () => game.quick() });
    },
    practice() {
      game.start({ mode: 'practice', practice: true, match: newMatch({ loch: lochById('longwood'), ends: 10, seed: 5, hammer: 'gold' }), rival: rivalById('sorrel'), humans: { red: true, gold: true }, again: () => game.practice() });
    },
    problem(i) {
      const problem = LAST_STONE_PROBLEMS[i];
      game.start({ ...setTheProblem(problem), mode: 'problem', oneStone: true, problem, number: i, again: () => game.problem(i) });
      document.getElementById('hook').hidden = true;
    },
    restart() { lastSetup.again ? lastSetup.again() : lastSetup.mode === 'bonspiel' ? game.bonspiel.play(lastSetup.bonspiel) : game.match({ rival: lastSetup.rival.id, loch: lastSetup.match.loch.id, ends: lastSetup.match.ends, friend: lastSetup.humans.gold ? 1 : 0 }); },
    keepsThis: () => Boolean(lastSetup?.keep),
    leave() { playing?.stop(); playing = null; paused = false; toTitle(); },
  };
  game.bonspiel = bonspielOfTwelveDays(game);
  const screens = titleAndMenus(game);
  game.screens = screens;

  function pause() {
    if (paused) return;
    paused = true;
    sounds.still();
    screens.pause(() => { paused = false; screens.close(); });
  }

  function onOver(match, count) {
    const { mode, problem, number, again } = lastSetup;
    if (mode === 'problem') {
      const solved = isSolved(problem, count);
      if (solved) saver.keep('solved', { ...(saver.recall('solved') ?? {}), [number]: 1 });
      const next = number + 1 < LAST_STONE_PROBLEMS.length ? { title: 'NEXT PROBLEM', act: () => game.problem(number + 1) } : null;
      screens.over(solved ? 'SOLVED' : 'NOT YET', `${problem.goalText}. ${count.side === 'red' ? `You score ${count.points}.` : count.side ? `They count ${count.points}.` : 'Nobody scores.'}`, again, next);
      return;
    }
    if (mode === 'quick') {
      const title = count.side === 'red' ? `THE OTTERS SCORE ${count.points}` : count.side ? `${lastSetup.rival.name.toUpperCase()} STEALS ${count.points}` : 'A BLANK END';
      screens.over(title, 'That was one end. A match is four to ten of them, and the lanes stay.', again, { title: 'PLAY A MATCH', act: () => { game.leave(); screens.match(); } });
      return;
    }
    saver.forget('match');
    const won = match.score.red > match.score.gold;
    if (mode === 'bonspiel') game.bonspiel.finished(lastSetup.bonspiel, match);
    screens.over(won ? 'THE OTTERS WIN' : `${lastSetup.rival.name.toUpperCase()} WINS`, `RED ${match.score.red}, GOLD ${match.score.gold} \u00b7 ${match.told.laneRides} of ${match.told.stones} stones rode an older lane${whoBorrowed(match, lastSetup)}`,
      () => game.restart(), mode === 'bonspiel' ? { title: 'BACK TO THE BONSPIEL', act: () => { playing?.stop(); playing = null; toTitle(); screens.bonspiel(); } } : null);
  }

  function toTitle() {
    title = aGameOnTheTitle(show);
    show.panelsVisible(false);
    walk.jump(PLACES.title(null, 0));
    screens.title();
  }

  const walk = cameraWalk(stage.camera);
  function fit() { stage.resize(innerWidth, innerHeight, Math.min(options.detail, lighter)); }
  addEventListener('resize', fit);
  fit();
  toTitle();
  let before = performance.now();
  const watch = lighterPictureWhenSlow((detail) => { lighter = detail; fit(); });
  function frame(now) {
    if (!game.byHand && !document.hidden) watch((now - before) / 1000, Math.min(options.detail, lighter));
    const dt = Math.min(0.05, Math.max(0, (now - before) / 1000));
    before = now;
    if (!game.byHand) game.tick(dt);
    requestAnimationFrame(frame);
  }
  // One step of the clock; the play test sets `byHand` and turns this itself.
  game.tick = (dt) => {
    if (playing && !paused) playing.tick(dt);
    else if (title) title.tick(dt, stage, walk);
    followTheHead();
  };
  requestAnimationFrame(frame);
  globalThis.keepItInTheShade = game;
  return game;
}

// A lane serves both sides: who made more of the other side's sweeping?
function whoBorrowed({ told: { borrowed } }, { rival, humans }) {
  if (!borrowed) return '';
  const gold = borrowed.gold.toFixed(0);
  const red = borrowed.red.toFixed(0);
  return humans.gold ? `. Gold rode ${gold}\u00a0m of red lanes, red ${red}\u00a0m of gold ones` : `. ${rival.name} rode ${gold}\u00a0m of your lanes, you ${red}\u00a0m of theirs`;
}
