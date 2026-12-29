// Listens without ears: renders every sound of the game off line and checks that it is there, not too loud, and that a lane is quieter than frost.
// CHROME=<path> node tools/test-sounds.mjs
import { openBrowser, serveFolder } from './browser.mjs';

const server = await serveFolder();
const browser = await openBrowser({ width: 320, height: 200 });
const page = await browser.openPage();
let failed = 0;
const say = (ok, what) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); };
try {
  await page.go(`http://127.0.0.1:${server.port}/`);
  await page.until('Boolean(globalThis.keepItInTheShade)', 30);
  const heard = await page.run(`(${listen.toString()})()`);
  for (const [name, { peak, loud }] of Object.entries(heard)) {
    say(peak > 0.01 && peak < 1, `${name.padEnd(22)} peak ${peak.toFixed(2)}, loudness ${loud.toFixed(3)}`);
  }
  say(heard['stone in a lane'].loud < heard['stone on frost'].loud * 0.35, 'a stone in a lane is much quieter than on frost');
  say(heard['hard knock'].peak > heard['stone on frost'].peak, 'a hard knock stands out over a growling stone');
  say(heard['hard knock'].loud > heard['soft knock'].loud * 1.3, 'a hard knock is louder than a soft one');
} catch (error) {
  say(false, `stopped: ${error.message}`);
} finally {
  await browser.close();
  server.close();
}
process.exitCode = failed ? 1 : 0;

async function listen() {
  const { soundsOfTheIce } = await import('/src/audio/sounds-of-the-ice.js');
  const { skipCallsOut } = await import('/src/audio/skip-calls-out.js');
  const { tuneOnPluckedStrings } = await import('/src/audio/tune-on-plucked-strings.js');
  const options = { sound: 100, music: 100 };
  const heard = {};
  async function hear(name, seconds, play) {
    let context;
    globalThis.AudioContext = function Offline() { context = new OfflineAudioContext(1, 44100 * seconds, 44100); return context; };
    const sounds = soundsOfTheIce(options);
    sounds.wake();
    play(sounds);
    const data = (await context.startRendering()).getChannelData(0);
    let peak = 0;
    let sum = 0;
    for (const v of data) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
    heard[name] = { peak, loud: Math.sqrt(sum / data.length) };
  }
  await hear('stone on frost', 1.5, (s) => s.running(2, 0, 0, 0));
  await hear('stone in a lane', 1.5, (s) => s.running(2, 1, 0, 0));
  await hear('brushes', 1, (s) => s.running(1.5, 1, 1, 0.08));
  await hear('soft knock', 1, (s) => s.knock(0.3));
  await hear('hard knock', 1, (s) => s.knock(2.6));
  await hear('all at once', 1.5, (s) => { s.running(3, 0, 1, 0.08); s.knock(3); s.knock(2.5); s.card(); skipCallsOut(s, 'otter', 'HURRY'); });
  for (const word of ['HURRY', 'CLEAN', 'WHOA', 'YES', 'OH']) await hear(`skip calls ${word}`, 1, (s) => skipCallsOut(s, 'otter', word));
  await hear('panting', 0.5, (s) => s.pant(1));
  await hear('card on the board', 0.5, (s) => s.card());
  await hear('tune', 4, (s) => { const tune = tuneOnPluckedStrings(s, options); tune.play(); tune.hush(); });
  return heard;
}
