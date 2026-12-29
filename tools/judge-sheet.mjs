// Builds the sheet a judge sees: the first picture fitted in 768x480, the other three at 253x158 below it.
// CHROME=<path> node tools/judge-sheet.mjs [out name] [picture ...]     pictures: files, or name parts of shots.json
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { openBrowser, serveFolder } from './browser.mjs';

const [out = 'judge', ...asked] = process.argv.slice(2);
const shots = JSON.parse(readFileSync('shots.json', 'utf8')).map((s) => `screenshots/${s.name}`);
// A picture that is not named stays the one that is in screenshots/.
const pictures = shots.map((shot, i) => {
  const one = asked[i];
  if (!one || one === '-') return shot;
  return existsSync(one) ? one : shots.find((s) => s.includes(one)) ?? shot;
});
const GAP = 4;
const width = 768 + GAP * 2;
const height = 480 + 158 + GAP * 3;
mkdirSync('.work/look', { recursive: true });
const server = await serveFolder();
const browser = await openBrowser({ width, height });
try {
  const page = await browser.openPage();
  await page.go(`http://127.0.0.1:${server.port}/.work/sheet.html`);
  await page.until('document.readyState === "complete"', 5);
  await page.run('document.documentElement.innerHTML = "<body style=\\"margin:0;background:#222\\"></body>"');
  for (const [i, picture] of pictures.entries()) {
    const place = i === 0 ? [GAP, GAP, 768, 480] : [GAP + (i - 1) * 257.5, 480 + GAP * 2, 253, 158];
    const data = readFileSync(picture).toString('base64');
    await page.run(`(async () => {
      const one = new Image();
      one.src = 'data:image/jpeg;base64,${data}';
      one.style.cssText = 'position:fixed;left:${place[0]}px;top:${place[1]}px;width:${place[2]}px;height:${place[3]}px';
      document.body.append(one);
      await one.decode();
    })()`);
  }
  let quality = 80;
  let sheet = await page.jpeg(quality);
  while (sheet.length > 86000) sheet = await page.jpeg(quality -= 6);
  writeFileSync(`.work/look/${out}.jpg`, sheet);
  console.log(`.work/look/${out}.jpg ${sheet.length} bytes, ${width}x${height}, q${quality}`);
} finally {
  await browser.close();
  server.close();
}
