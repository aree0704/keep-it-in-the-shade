// Takes the screenshots: runs the real game with ?shot=<name>&seed=<n>, waits for its signal, saves the JPEGs.
// CHROME=<path> node tools/shoot.mjs [name part ...]            the shots of shots.json into screenshots/
// CHROME=<path> node tools/shoot.mjs --query "?a=b" --out name  one free query into .work/look/
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { openBrowser, serveFolder } from './browser.mjs';

const args = process.argv.slice(2);
const at = (flag) => { const i = args.indexOf(flag); return i < 0 ? null : args[i + 1]; };
mkdirSync('.work/look', { recursive: true });
mkdirSync('screenshots', { recursive: true });

const free = args.flatMap((a, i) => (a === '--query' ? [{ query: args[i + 1] }] : []));
const names = args.flatMap((a, i) => (a === '--out' ? [args[i + 1]] : []));
const jobs = free.length
  ? free.map((f, i) => ({ query: f.query, name: `${names[i] ?? `free-${i}`}.jpg`, keep: false }))
  : JSON.parse(readFileSync('shots.json', 'utf8'))
    .filter((s) => args.length === 0 || args.some((a) => s.name.includes(a)))
    .map((s) => ({ ...s, keep: true }));

const [width, height] = (at('--size') ?? '1280x800').split('x').map(Number);
const server = await serveFolder();
let browser = await openBrowser({ width, height });
let bad = 0;
try {
  for (const job of jobs) {
    try {
      await take(job);
    } catch (error) {
      console.log(`${job.name}: ${error.message}, trying once more`);
      await browser.close();
      browser = await openBrowser({ width, height });
      try { await take(job); } catch (again) { bad++; console.log(`${job.name} FAILED: ${again.message}`); }
    }
  }
} finally {
  await browser.close();
  server.close();
}
process.exitCode = bad ? 1 : 0;

async function take(job) {
  const started = Date.now();
  const page = await browser.openPage();
  try {
    await page.go(`http://127.0.0.1:${server.port}/${job.query}`);
    const ready = await page.until('window.shotReady === true', Number(at('--wait') ?? 25));
    let quality = 88;
    let full = await page.jpeg(quality);
    while (full.length > 255000 && quality > 60) full = await page.jpeg(quality -= Math.max(3, Math.round((full.length / 255000 - 1) * 40)));
    writeFileSync(job.keep ? `screenshots/${job.name}` : `.work/tmp/${job.name}`, full);
    let lookQuality = 60;
    let look = await page.jpeg(lookQuality, 0.6);
    while (look.length > 88000) look = await page.jpeg(lookQuality -= 12, 0.6);
    writeFileSync(`.work/look/${job.name}`, look);
    if (!ready) bad++;
    console.log(`${job.name} ${ready ? 'ready' : 'NOT READY'} ${full.length} bytes at q${quality}, look ${look.length}, ${((Date.now() - started) / 1000).toFixed(1)} s`);
    console.log(`  ${await page.run('window.shotTimes ?? "no times"')}`);
    for (const problem of page.problems.slice(0, 6)) { bad++; console.log(`  ! ${problem}`); }
  } finally {
    await page.close();
  }
}
