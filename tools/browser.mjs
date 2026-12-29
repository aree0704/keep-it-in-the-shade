// Starts a headless browser and a small file server as children of this process, and talks to it over DevTools.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const home = resolve(fileURLToPath(new URL('..', import.meta.url)));
const KINDS = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.txt': 'text/plain',
};

export function serveFolder(folder = 'game') {
  const root = join(home, folder);
  const server = createServer((request, response) => {
    let path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = path.startsWith('/.work/') ? join(home, normalize(path)) : join(root, normalize(path));
    try {
      if (!statSync(file).isFile()) throw new Error('no file');
      response.writeHead(200, { 'content-type': KINDS[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      response.end(readFileSync(file));
    } catch {
      response.writeHead(404).end();
    }
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done({ port: server.address().port, close: () => server.close() })));
}

export async function openBrowser({ width = 1280, height = 800 } = {}) {
  const chrome = process.env.CHROME;
  if (!chrome) throw new Error('Set CHROME to a Chrome or chrome-headless-shell program.');
  const profile = join(home, '.work', 'tmp', `profile-${process.pid}-${Math.floor(performance.now())}`);
  mkdirSync(profile, { recursive: true });
  const child = spawn(chrome, [
    '--headless', '--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--hide-scrollbars', '--mute-audio',
    '--autoplay-policy=no-user-gesture-required', '--disable-background-networking', '--disable-component-update',
    `--window-size=${width},${height}`, '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const address = await new Promise((done, fail) => {
    let text = '';
    const late = setTimeout(() => fail(new Error('browser did not start')), 20000);
    child.stderr.on('data', (d) => {
      text += d;
      const found = text.match(/ws:\/\/127\.0\.0\.1:(\d+)\//);
      if (found) { clearTimeout(late); done(`http://127.0.0.1:${found[1]}`); }
    });
    child.on('exit', () => fail(new Error('browser stopped')));
  });
  const close = async () => {
    child.kill();
    await new Promise((done) => { child.on('exit', done); setTimeout(done, 1500); });
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 200 }); } catch { /* left for the next clean-up */ }
  };
  return { address, close, openPage: () => openPage(address, width, height) };
}

async function openPage(address, width, height) {
  const target = await (await fetch(`${address}/json/new?about:blank`, { method: 'PUT' })).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
  let last = 0;
  const waiting = new Map();
  const problems = [];
  const requests = [];
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const { done, fail } = waiting.get(message.id) ?? {};
      if (!done) return;
      waiting.delete(message.id);
      if (message.error) fail(new Error(message.error.message)); else done(message.result);
      return;
    }
    if (message.method === 'Runtime.exceptionThrown') {
      const d = message.params.exceptionDetails;
      problems.push(`${d.exception?.description ?? d.text}`.slice(0, 700));
    }
    if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(message.params.type)) {
      problems.push(`${message.params.type}: ${message.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`.slice(0, 700));
    }
    if (message.method === 'Network.requestWillBeSent') requests.push(message.params.request.url);
  };
  // A call that is not answered in time fails, so that a stuck page costs seconds and can be tried again.
  const send = (method, params = {}, seconds = 15) => new Promise((done, fail) => {
    const id = ++last;
    const late = setTimeout(() => { waiting.delete(id); fail(new Error(`${method} not answered in ${seconds} s`)); }, seconds * 1000);
    waiting.set(id, {
      done: (value) => { clearTimeout(late); done(value); },
      fail: (error) => { clearTimeout(late); fail(error); },
    });
    socket.send(JSON.stringify({ id, method, params }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const run = async (expression) => {
    // Without a graphics card a first frame, with every shader still to build, can take twenty seconds.
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, 40);
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  return {
    send, run, problems, requests,
    go: (url) => send('Page.navigate', { url }),
    async until(expression, seconds = 55) {
      const end = Date.now() + seconds * 1000;
      while (Date.now() < end) {
        try { if (await run(expression)) return true; } catch { /* the page is still loading */ }
        await new Promise((done) => setTimeout(done, 150));
      }
      return false;
    },
    async jpeg(quality, scale = 1, part = { x: 0, y: 0, width, height }) {
      const { data } = await send('Page.captureScreenshot', {
        format: 'jpeg', quality, clip: { ...part, scale }, captureBeyondViewport: false,
      });
      return Buffer.from(data, 'base64');
    },
    close: async () => { await send('Page.close', {}, 3).catch(() => {}); socket.close(); },
  };
}
