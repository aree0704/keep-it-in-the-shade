// Puts several pictures on one sheet under .work/look/, so that one look compares them all.
// CHROME=<path> node tools/contact-sheet.mjs <out name> <columns> <cell width> <picture> <picture> ...
import { statSync, writeFileSync } from 'node:fs';
import { openBrowser, serveFolder } from './browser.mjs';

const [out, columns, cell, ...pictures] = process.argv.slice(2);
const across = Number(columns);
const wide = Number(cell);
const width = across * (wide + 6) + 6;
const height = Math.ceil(pictures.length / across) * (Math.round(wide * 0.625) + 6) + 6;
const server = await serveFolder();
const browser = await openBrowser({ width, height });
try {
  const page = await browser.openPage();
  await page.go(`http://127.0.0.1:${server.port}/.work/sheet.html`);
  await page.until('document.readyState === "complete"', 5);
  const cells = pictures.map((p) => `<img src="/.work/${p.replace(/^\.work\//, '')}" style="width:${wide}px;margin:3px;display:block">`).join('');
  await page.run(`document.documentElement.innerHTML = ${JSON.stringify(`<body style="margin:3px;background:#222;display:flex;flex-wrap:wrap">${cells}</body>`)}; Promise.all([...document.images].map((i) => i.decode()))`);
  let quality = 68;
  let scale = 1;
  let sheet = await page.jpeg(quality);
  while (sheet.length > 86000) {
    if (quality > 44) quality -= 12; else scale *= 0.88;
    sheet = await page.jpeg(quality, scale);
  }
  writeFileSync(`.work/look/${out}.jpg`, sheet);
  console.log(`.work/look/${out}.jpg ${statSync(`.work/look/${out}.jpg`).size} bytes, ${width}x${height}, q${quality}`);
} finally {
  await browser.close();
  server.close();
}
