// Headless-Chrome driver for FlipMatch dev checks (dev-only, not shipped).
// Usage: node tools/cdp.mjs <url> [--size 1280x800] [--mobile] [--steps file.json | --steps-inline '<json>'] [--out dir] [--wait 1500]
// Steps (JSON array, run in order after the page loads and --wait ms pass):
//   {"wait": ms}                          sleep
//   {"eval": "js expression"}             evaluate in page (awaits promises), prints the JSON result
//   {"key": "Space"}                      key press: Space Enter Escape KeyW KeyA KeyS KeyD KeyP ArrowUp ArrowDown ArrowLeft ArrowRight Tab
//   {"click": [x, y]}                     left mouse click at viewport coords
//   {"move": [x, y]}                      mouse move
//   {"tap": [x, y]}                       touch tap (enables touch emulation)
//   {"pad": 0, "ms": 120}                 fake standard gamepad: press button index for ms, then release (installs the fake pad on first use)
//   {"axis": [x, y], "ms": 200}           fake gamepad left stick held for ms, then centred
//   {"shot": "name.png"}                  screenshot into --out dir (default tools/.tmp)
//   {"size": "390x844", "mobile": true}   change the viewport
//   {"reload": true}                      reload the page (waits --wait again)
// Prints console errors / exceptions as they happen. Exit code 0 always (read the output).
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const url = args[0];
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const flag = (n) => args.includes(n);
if (!url) { console.log('usage: node tools/cdp.mjs <url> [--size WxH] [--mobile] [--steps f.json | --steps-inline json] [--out dir] [--wait ms]'); process.exit(0); }
const out = opt('--out', fileURLToPath(new URL('./.tmp', import.meta.url)));
mkdirSync(out, { recursive: true });
let steps = [];
if (opt('--steps')) steps = JSON.parse(readFileSync(opt('--steps'), 'utf8'));
if (opt('--steps-inline')) steps = JSON.parse(opt('--steps-inline'));
const waitMs = +opt('--wait', 1500);
let [W, H] = opt('--size', '1280x800').split('x').map(Number);
let mobile = flag('--mobile');

const chrome = existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe') ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const profile = join(tmpdir(), 'fm-cdp-' + process.pid + '-' + Math.floor(Math.random() * 1e9));
mkdirSync(profile, { recursive: true });
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
  '--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore' });
process.on('exit', () => { try { proc.kill(); } catch (e) { } });   // never leave Chrome running, even if a step throws
process.on('uncaughtException', (e) => { console.log('ERROR', e.message); process.exit(0); });
process.on('unhandledRejection', (e) => { console.log('ERROR', e && e.message); process.exit(0); });
let port = 0;
for (let t = 0; t < 100 && !port; t++) { await sleep(100); try { port = +readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { } }
if (!port) { console.log('ERROR: chrome did not start'); proc.kill(); process.exit(0); }
let targets = [];
for (let t = 0; t < 50; t++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.some((x) => x.type === 'page')) break; } catch (e) { } await sleep(100); }
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d.result || { error: d.error }); pend.delete(d.id); }
  if (d.method === 'Runtime.exceptionThrown') { const x = d.params.exceptionDetails; console.log('EXCEPTION', (x.exception && x.exception.description || x.text).split('\n').slice(0, 3).join(' | '), x.url || ''); }
  if (d.method === 'Runtime.consoleAPICalled' && (d.params.type === 'error' || d.params.type === 'warning' || d.params.type === 'log')) {
    const txt = d.params.args.map((a) => a.value !== undefined ? (typeof a.value === 'string' ? a.value : JSON.stringify(a.value)) : (a.description || a.type)).join(' ');
    console.log('CONSOLE.' + d.params.type, txt.slice(0, 400));
  }
  if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') console.log('LOG.error', d.params.entry.text, d.params.entry.url || '');
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable'); await send('Network.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
async function setSize() {
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile, screenWidth: W, screenHeight: H });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 0 });
}
await setSize();
await send('Page.navigate', { url });
await sleep(waitMs);

const KEYS = {
  Space: [' ', 32], Enter: ['Enter', 13], Escape: ['Escape', 27], Tab: ['Tab', 9],
  ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39],
};
for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') KEYS['Key' + c] = [c.toLowerCase(), c.charCodeAt(0)];
const evalJs = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) return 'EVAL ERROR: ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text);
  return r.result ? r.result.value : r;
};
const PAD = `(() => { if (!window.__fmPad) { const b = Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 }));
  window.__fmPad = { id: 'Fake Standard Gamepad', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), buttons: b, axes: [0, 0, 0, 0] };
  const f = () => [window.__fmPad, null, null, null]; try { Object.defineProperty(Navigator.prototype, 'getGamepads', { value: f, configurable: true, writable: true }); } catch (e) { navigator.getGamepads = f; }
  window.dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: window.__fmPad })); } return true; })()`;

for (const s of steps) {
  if (s.size) { [W, H] = s.size.split('x').map(Number); mobile = !!s.mobile; await setSize(); await sleep(300); }
  if (s.wait) await sleep(s.wait);
  if (s.reload) { await send('Page.reload', { ignoreCache: true }); await sleep(waitMs); }
  if (s.eval) { const v = await evalJs(s.eval); console.log('EVAL', JSON.stringify(v).slice(0, 4000)); }
  if (s.key) {
    const k = KEYS[s.key] || [s.key, 0];
    const p = { key: k[0], code: s.key, windowsVirtualKeyCode: k[1], nativeVirtualKeyCode: k[1] };
    await send('Input.dispatchKeyEvent', { type: 'keyDown', ...p, text: k[0].length === 1 ? k[0] : (s.key === 'Enter' ? '\r' : undefined) });
    await sleep(30); await send('Input.dispatchKeyEvent', { type: 'keyUp', ...p }); await sleep(80);
  }
  if (s.move) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: s.move[0], y: s.move[1] }); await sleep(60); }
  if (s.click) {
    const [x, y] = s.click;
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
    await sleep(40); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 }); await sleep(80);
  }
  if (s.tap) {
    const [x, y] = s.tap;
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await sleep(50); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(100);
  }
  if (s.pad !== undefined) {
    await evalJs(PAD);
    await evalJs(`(window.__fmPad.buttons[${s.pad}] = { pressed: true, touched: true, value: 1 }, window.__fmPad.timestamp = performance.now(), 1)`);
    await sleep(s.ms || 120);
    await evalJs(`(window.__fmPad.buttons[${s.pad}] = { pressed: false, touched: false, value: 0 }, window.__fmPad.timestamp = performance.now(), 1)`);
    await sleep(150);
  }
  if (s.axis) {
    await evalJs(PAD);
    await evalJs(`(window.__fmPad.axes = [${+s.axis[0]}, ${+s.axis[1]}, 0, 0], window.__fmPad.timestamp = performance.now(), 1)`);
    await sleep(s.ms || 200);
    await evalJs(`(window.__fmPad.axes = [0, 0, 0, 0], window.__fmPad.timestamp = performance.now(), 1)`);
    await sleep(150);
  }
  if (s.shot) {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    const f = join(out, s.shot); writeFileSync(f, Buffer.from(r.data, 'base64')); console.log('SHOT', f);
  }
}
if (!steps.some((s) => s.shot)) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  const f = join(out, 'page.png'); writeFileSync(f, Buffer.from(r.data, 'base64')); console.log('SHOT', f);
}
ws.close(); proc.kill();
await sleep(300);
try { rmSync(profile, { recursive: true, force: true }); } catch (e) { }
process.exit(0);
