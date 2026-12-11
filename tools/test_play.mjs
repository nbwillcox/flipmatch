// Dev-only end-to-end driver for FlipMatch (headless Chrome over CDP). Usage:
//   node tools/test_play.mjs [scenario ...]      scenarios: keyboard mouse touch pad mismatch pause shots (default: all but shots)
//   env URL=http://127.0.0.1:8155/index.html
// Prints PASS/FAIL lines, console errors and exceptions; screenshots go to tools/.tmp/play_*.png. Exit code 1 on failure.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { existsSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const URL0 = process.env.URL || 'http://127.0.0.1:8155/index.html';
const OUT = fileURLToPath(new URL('./.tmp', import.meta.url));
mkdirSync(OUT, { recursive: true });
let failures = 0, passes = 0;
const check = (cond, msg) => { if (cond) { passes++; console.log('  PASS', msg); } else { failures++; console.log('  FAIL', msg); } };
// every Chrome we start is tracked and killed after each scenario and on exit, so a failing scenario never leaves a browser running
const PROCS = new Set();
const killAll = () => { for (const p of PROCS) { try { p.kill(); } catch (e) { } } PROCS.clear(); };
process.on('exit', killAll);
process.on('SIGINT', () => { killAll(); process.exit(130); });

const CHROME = existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe') ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const KEYS = { Space: [' ', 32], Enter: ['Enter', 13], Escape: ['Escape', 27], Tab: ['Tab', 9], ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39] };
for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') KEYS['Key' + c] = [c.toLowerCase(), c.charCodeAt(0)];
const PAD = `(() => { if (!window.__fmPad) { const b = Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 }));
  window.__fmPad = { id: 'Fake Standard Gamepad', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), buttons: b, axes: [0, 0, 0, 0] };
  const f = () => [window.__fmPad, null, null, null]; try { Object.defineProperty(Navigator.prototype, 'getGamepads', { value: f, configurable: true, writable: true }); } catch (e) { navigator.getGamepads = f; } } return true; })()`;

async function launch(W = 1280, H = 800, mobile = false, tag = '') {
  const profile = join(tmpdir(), 'fm-play-' + process.pid + '-' + Math.floor(Math.random() * 1e9));
  mkdirSync(profile, { recursive: true });
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required',
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore' });
  PROCS.add(proc);
  let port = 0;
  for (let t = 0; t < 100 && !port; t++) { await sleep(100); try { port = +readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { } }
  let targets = [];
  for (let t = 0; t < 50; t++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.some((x) => x.type === 'page')) break; } catch (e) { } await sleep(100); }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pend = new Map(); const errors = [], netFails = [], reqUrl = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.method === 'Network.requestWillBeSent') reqUrl.set(d.params.requestId, d.params.request.url);
    if (d.method === 'Network.loadingFailed' && !d.params.canceled) netFails.push('NETWORK ' + (reqUrl.get(d.params.requestId) || '?') + ' ' + d.params.errorText);
    if (d.method === 'Network.responseReceived' && d.params.response.status >= 400) netFails.push('NETWORK ' + d.params.response.url + ' HTTP ' + d.params.response.status);
    if (d.id && pend.has(d.id)) { pend.get(d.id)(d.result || { error: d.error }); pend.delete(d.id); }
    if (d.method === 'Runtime.exceptionThrown') { const x = d.params.exceptionDetails; const s = 'EXCEPTION ' + (x.exception && x.exception.description || x.text).split('\n').slice(0, 3).join(' | ') + ' ' + (x.url || ''); errors.push(s); console.log('   ' + s); }
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') { const s = 'console.error ' + d.params.args.map((a) => a.value !== undefined ? a.value : a.description).join(' '); errors.push(s); console.log('   ' + s.slice(0, 300)); }
  };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
  const P = {
    W, H, mobile, errors,
    async size(w, h, mob) { P.W = w; P.H = h; P.mobile = !!mob; await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!mob, screenWidth: w, screenHeight: h }); await send('Emulation.setTouchEmulationEnabled', { enabled: !!mob, maxTouchPoints: mob ? 5 : 0 }); await sleep(350); },
    async eval(expr) { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text)); return r.result ? r.result.value : undefined; },
    async key(code, gap = 190) { const k = KEYS[code] || [code, 0]; const p = { key: k[0], code, windowsVirtualKeyCode: k[1], nativeVirtualKeyCode: k[1] };
      await send('Input.dispatchKeyEvent', { type: 'keyDown', ...p, text: k[0].length === 1 ? k[0] : (code === 'Enter' ? '\r' : undefined) }); await sleep(25); await send('Input.dispatchKeyEvent', { type: 'keyUp', ...p }); await sleep(gap); },
    async move(x, y) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await sleep(40); },
    async click(x, y, gap = 150) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x - 6, y: y - 6 }); await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 }); await sleep(35); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 }); await sleep(gap); },
    async tap(x, y, gap = 160) { await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(45); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(gap); },
    async pad(b, ms = 110, gap = 170) { await P.eval(PAD); await P.eval(`(window.__fmPad.buttons[${b}] = { pressed: true, touched: true, value: 1 }, 1)`); await sleep(ms); await P.eval(`(window.__fmPad.buttons[${b}] = { pressed: false, touched: false, value: 0 }, 1)`); await sleep(gap); },
    async axis(x, y, ms = 120, gap = 170) { await P.eval(PAD); await P.eval(`(window.__fmPad.axes = [${x}, ${y}, 0, 0], 1)`); await sleep(ms); await P.eval(`(window.__fmPad.axes = [0, 0, 0, 0], 1)`); await sleep(gap); },
    // headless Chrome only renders frames on demand, so CSS transitions start at the first capture: warm up, wait, then capture
    async shot(name) { await send('Page.captureScreenshot', { format: 'png' }); await sleep(450); const r = await send('Page.captureScreenshot', { format: 'png' }); const f = join(OUT, 'play_' + name + '.png'); writeFileSync(f, Buffer.from(r.data, 'base64')); console.log('   shot', f); },
    async center(sel) { return P.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; })()`); },
    dbg: (rects) => P.eval(`FM.game.debug(${rects ? 'true' : ''})`),
    /* close-up of a viewport region (x, y, w, h) rendered at `scale` */
    async clip(name, x, y, w, h, scale = 1) {
      x = Math.max(0, Math.round(x)); y = Math.max(0, Math.round(y)); w = Math.round(Math.min(w, P.W - x)); h = Math.round(Math.min(h, P.H - y));
      await send('Page.captureScreenshot', { format: 'png' }); await sleep(150);
      const r = await send('Page.captureScreenshot', { format: 'png', clip: { x, y, width: w, height: h, scale } });
      const f = join(OUT, name + '.png'); writeFileSync(f, Buffer.from(r.data, 'base64')); return f;
    },
    async close() { ws.close(); proc.kill(); await sleep(250); try { rmSync(profile, { recursive: true, force: true }); } catch (e) { } },
  };
  await P.size(W, H, mobile);
  // load the page; if it did not boot because a file failed to load (the dev server can hiccup while other files are being
  // written), say so and load it again - a missing or broken file that persists still fails the run
  for (let attempt = 1; ; attempt++) {
    netFails.length = 0; errors.length = 0;
    await send('Page.navigate', { url: URL0 });
    await sleep(1600);
    const booted = await P.eval(`!!(window.FM && FM.ui && FM.ui.settings && FM.game && document.querySelector('#title.on'))`).catch(() => false);
    if (booted || attempt >= 3) {
      if (!booted) { errors.push('page did not boot: ' + netFails.join('; ')); console.log('   page did not boot', netFails.join('; ')); }
      else if (netFails.length) { errors.push(netFails.join('; ')); console.log('   ' + netFails.join('; ')); }
      break;
    }
    console.log(`   WARN page did not boot (attempt ${attempt}): ${netFails.join('; ') || errors.join('; ').slice(0, 300)} - reloading`);
  }
  console.log(`-- ${tag} @ ${W}x${H}${mobile ? ' mobile' : ''}`);
  return P;
}

/* steer the menu focus to an element with key or pad presses, using its on-screen position */
async function focusTo(P, sel, how = 'key') {
  for (let n = 0; n < 40; n++) {
    const r = await P.eval(`(() => { const t = document.querySelector(${JSON.stringify(sel)}), f = document.querySelector('.is-focus'); if (!t) return 'missing'; if (t === f) return 'ok';
      if (!f) return [0, 1, 1]; const a = f.getBoundingClientRect(), b = t.getBoundingClientRect();
      const vOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.height, b.height) * 0.3;
      return [b.left + b.width / 2 - a.left - a.width / 2, b.top + b.height / 2 - a.top - a.height / 2, vOverlap ? 0 : 1]; })()`);
    if (r === 'ok') return true;
    if (r === 'missing') return false;
    const [dx, dy, vert] = r;
    const dir = vert ? (dy > 0 ? 'down' : 'up') : (dx > 0 ? 'right' : 'left');
    if (process.env.DEBUG) console.log('    focusTo', sel, dir, Math.round(dx), Math.round(dy), await P.eval(`(document.querySelector('.is-focus') || {}).className`));
    if (how === 'key') await P.key({ up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' }[dir]);
    else await P.pad({ up: 12, down: 13, left: 14, right: 15 }[dir]);
  }
  return false;
}
/* steer the in-game highlight to card i */
async function cursorTo(P, i, how = 'key') {
  for (let n = 0; n < 60; n++) {
    const d = await P.dbg(true);
    if (d.cursor === i) return true;
    const [ax, ay] = d.centers[d.cursor], [bx, by] = d.centers[i];
    const dx = bx - ax, dy = by - ay;
    const dir = Math.abs(dy) > d.layout.ch / 2 ? (dy > 0 ? 'down' : 'up') : (dx > 0 ? 'right' : 'left');
    if (how === 'key') await P.key({ up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' }[dir], 60);
    else if (how === 'stick') await P.axis(...{ up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir], 80, 120);
    else await P.pad({ up: 12, down: 13, left: 14, right: 15 }[dir], 60, 110);
  }
  return false;
}
function pairsOf(faces) { const m = new Map(); faces.forEach((k, i) => { if (!m.has(k)) m.set(k, []); m.get(k).push(i); }); return [...m.values()]; }
async function waitFor(P, expr, ms = 4000) { const t = Date.now(); while (Date.now() - t < ms) { if (await P.eval(expr)) return true; await sleep(100); } return false; }

/* set up a game through the setup screen data API (count must be a chip or will use the slider) */
async function quickStart(P, count, deck) {
  await P.eval(`(() => { const s = FM.ui.settings; ${deck ? `s.deck = ${JSON.stringify(deck)};` : ''} s.count = ${count}; FM.ui.show('setup'); return 1; })()`);
  await sleep(300);
  await P.eval(`document.querySelector('#startBtn').click()`);
  await sleep(1400);
}

const S = {
  async keyboard() {
    const P = await launch(1280, 800, false, 'keyboard play-through');
    await P.key('KeyS'); await P.key('KeyW');
    check(await P.eval(`document.querySelector('.is-focus') && document.querySelector('.is-focus').dataset.act`) === 'play', 'title: W/S navigate and wrap back to Play');
    await P.key('Enter', 400);
    check(await P.eval(`FM.ui.top()`) === 'setup', 'Enter on Play opens setup');
    // choose the 2nd deck, 12 cards, then Start - all by keyboard
    const deck2 = await P.eval(`(FM.ui.decks[1] || FM.ui.decks[0]).id`);
    check(await focusTo(P, `.deckTile[data-deck="${deck2}"]`), 'focus reaches deck 2 by keyboard'); await P.key('Space');
    check(await focusTo(P, `.chip[data-count="12"]`), 'focus reaches the 12 chip'); await P.key('Enter');
    check(await P.eval(`FM.ui.settings.count`) === 12, 'count set to 12');
    check(await focusTo(P, `#countSlider`), 'focus reaches the slider');
    await P.key('KeyD'); await P.key('KeyD');
    check(await P.eval(`FM.ui.settings.count`) === 16, 'D on the slider adds 2+2 cards');
    await P.key('KeyA');
    check(await P.eval(`FM.ui.settings.count`) === 14, 'A on the slider removes 2 cards');
    check(await focusTo(P, `#startBtn`), 'focus reaches Start'); await P.shot('kb_setup');
    await P.key('Enter', 1400);
    let d = await P.dbg();
    check(d.screen === 'game' && d.count === 14 && d.deck === deck2, `game started by keyboard (${d.count} cards, deck ${d.deck})`);
    await P.key('KeyD', 250);
    d = await P.dbg();
    check(d.cursor === 1, 'D moves the highlight right');
    check(await P.eval(`getComputedStyle(document.querySelector('#cursor')).opacity`) === '1', 'highlight ring visible in key mode');
    for (const [a, b] of pairsOf(d.faces)) {
      await cursorTo(P, a); await P.key('Space', 120);
      await cursorTo(P, b); await P.key('Space', 120);
    }
    await sleep(1800);
    d = await P.dbg();
    check(d.states.every((s) => s === 'matched') && d.moves === d.pairs, `all pairs matched with ${d.moves} moves`);
    check(d.screen === 'win', 'win screen shown'); await P.shot('kb_win');
    check(await P.eval(`!!document.querySelector('#win .toArcade') && document.querySelector('#win .btn.primary').classList.contains('is-focus')`), 'win: Play Again focused, Back to Arcade present');
    await P.key('Enter', 1400);
    d = await P.dbg();
    check(d.screen === 'game' && d.matched === 0 && d.count === 14, 'Play Again deals a fresh table');
    check(P.errors.length === 0, 'no console errors / exceptions');
    await P.close();
  },

  async mouse() {
    const P = await launch(1280, 800, false, 'mouse');
    let c = await P.center('[data-act="play"]'); await P.click(...c, 400);
    const deck = await P.eval(`(FM.ui.decks[2] || FM.ui.decks[0]).id`);
    c = await P.center(`.deckTile[data-deck="${deck}"]`); await P.click(...c);
    c = await P.center(`.chip[data-count="20"]`); await P.click(...c);
    c = await P.center('#startBtn'); await P.click(...c, 1500);
    let d = await P.dbg(true);
    check(d.screen === 'game' && d.count === 20 && d.deck === deck, 'started by mouse');
    check(await P.eval(`getComputedStyle(document.querySelector('#cursor')).opacity`) === '0', 'highlight ring hidden in mouse mode');
    const pairs = pairsOf(d.faces);
    // deliberate mismatch
    const [a] = pairs[0], [b] = pairs[1];
    await P.click(...d.centers[a], 60); await P.click(...d.centers[b], 120);
    d = await P.dbg(true);
    check(d.states[a] === 'up' && d.states[b] === 'up' && d.moves === 1, 'mismatch: both cards up during the peek');
    await P.shot('mouse_peek');
    await sleep(320 + 600 + 450);
    d = await P.dbg(true);
    check(d.states[a] === 'down' && d.states[b] === 'down', 'mismatch: both flipped back after the peek');
    for (const [x, y] of pairs) { await P.click(...d.centers[x], 60); await P.click(...d.centers[y], 80); }
    await sleep(500);
    d = await P.dbg();
    check(d.states.every((s) => s === 'matched'), 'mouse: every pair matched');
    await P.click(...(await P.dbg(true)).centers[0], 100);
    check((await P.dbg()).moves === pairs.length + 1, 'clicking a matched card does nothing');
    await sleep(1500);
    check((await P.dbg()).screen === 'win', 'mouse: win screen'); await P.shot('mouse_win');
    check(P.errors.length === 0, 'no console errors / exceptions');
    await P.close();
  },

  async touch() {
    const P = await launch(390, 844, true, 'touch');
    await P.shot('touch_title');
    let c = await P.center('[data-act="play"]'); await P.tap(...c, 500);
    await P.shot('touch_setup');
    c = await P.center(`.chip[data-count="30"]`); await P.tap(...c);
    c = await P.center('#startBtn'); await P.tap(...c, 1500);
    let d = await P.dbg(true);
    check(d.screen === 'game' && d.count === 30, 'touch: game started (30 cards)');
    const pairs = pairsOf(d.faces);
    for (const [x, y] of pairs.slice(0, 5)) { await P.tap(...d.centers[x], 60); await P.tap(...d.centers[y], 90); }
    d = await P.dbg(true);
    check(d.matched === 5, 'touch: 5 pairs matched by tapping');
    await P.shot('touch_game30');
    // peek rule: tapping a third card during the peek flips the pair back at once
    const [p1] = pairs[5], [p2] = pairs[6], [p3] = pairs[7];
    await P.tap(...d.centers[p1], 40); await P.tap(...d.centers[p2], 40); await P.tap(...d.centers[p3], 60);
    d = await P.dbg();
    check(d.states[p1] === 'down' && d.states[p2] === 'down' && d.states[p3] === 'up' && d.states.filter((s) => s === 'up').length === 1, 'third tap during the peek flips the pair back instantly (never 3 up)');
    c = await P.center('#pauseBtn'); await P.tap(...c, 400);
    check((await P.dbg()).screen === 'pause', 'touch: HUD pause button opens pause');
    await P.shot('touch_pause');
    check(P.errors.length === 0, 'no console errors / exceptions');
    await P.close();
  },

  async pad() {
    const P = await launch(1280, 800, false, 'gamepad');
    await P.pad(13); await P.pad(12);
    check(await P.eval(`document.body.dataset.input`) === 'pad', 'pad mode after D-pad');
    await P.pad(0, 110, 450);
    check(await P.eval(`FM.ui.top()`) === 'setup', 'A on Play opens setup');
    await P.pad(1, 110, 400);
    check(await P.eval(`FM.ui.top()`) === 'title', 'B goes back to title');
    await P.pad(0, 110, 450);
    check(await focusTo(P, `.chip[data-count="12"]`, 'pad'), 'pad: focus reaches 12 chip'); await P.pad(0);
    await P.shot('pad_setup');
    await P.pad(9, 110, 1500);
    let d = await P.dbg(true);
    check(d.screen === 'game' && d.count === 12, 'Start on setup starts the game');
    await P.axis(1, 0); await P.axis(0, 1);
    d = await P.dbg(true);
    check(d.cursor !== 0, `left stick moves the highlight (cursor ${d.cursor})`);
    const pairs = pairsOf(d.faces);
    await cursorTo(P, pairs[0][0], 'pad'); await P.pad(0, 80, 120); await cursorTo(P, pairs[0][1], 'stick'); await P.pad(0, 80, 500);
    d = await P.dbg();
    check(d.matched === 1, 'pad: A flips, a pair matched');
    await P.shot('pad_ring');
    check(await P.eval(`getComputedStyle(document.querySelector('#cursor')).opacity`) === '1', 'highlight ring visible in pad mode');
    await P.pad(1);
    check((await P.dbg()).screen === 'game', 'B does nothing in game');
    await P.pad(9, 110, 400);
    check((await P.dbg()).screen === 'pause', 'Start opens pause');
    await P.shot('pad_pause');
    await P.pad(1, 110, 400);
    check((await P.dbg()).screen === 'game', 'B resumes from pause');
    // hold the stick: auto-repeat
    const c0 = (await P.dbg()).cursor;
    await P.eval(`FM.game.debug()`);
    check(P.errors.length === 0, 'no console errors / exceptions');
    void c0;
    await P.close();
  },

  async pause() {
    const P = await launch(1280, 800, false, 'pause / blur');
    await quickStart(P, 20);
    let d = await P.dbg(true);
    await P.click(...d.centers[0], 300);
    const t1 = (await P.dbg()).time;
    await P.key('Escape', 350);
    d = await P.dbg();
    check(d.screen === 'pause' && d.state === 'paused', 'Esc opens pause');
    check(await P.eval(`!!document.querySelector('#pause.on [data-act="arcade"]')`), 'pause menu contains Back to Arcade');
    const tp = (await P.dbg()).time; await sleep(800);
    check((await P.dbg()).time === tp, 'timer stops while paused');
    await P.shot('pause_1280');
    await P.key('Escape', 350);
    check((await P.dbg()).screen === 'game', 'Esc resumes');
    await P.key('KeyP', 350);
    check((await P.dbg()).screen === 'pause', 'P pauses');
    await P.key('KeyP', 350);
    await P.eval(`window.dispatchEvent(new Event('blur'))`); await sleep(300);
    check((await P.dbg()).screen === 'pause', 'window blur auto-pauses');
    // Settings from pause and back
    await focusTo(P, '#pause [data-act="settings"]'); await P.key('Enter', 400);
    check(await P.eval(`FM.ui.top()`) === 'settings', 'Settings opens from pause'); await P.shot('settings_1280');
    await P.key('Escape', 350);
    check(await P.eval(`FM.ui.top()`) === 'pause', 'Esc closes settings back to pause');
    await focusTo(P, '#pause [data-act="restart"]'); await P.key('Enter', 1400);
    d = await P.dbg();
    check(d.screen === 'game' && d.moves === 0 && d.time === 0, 'Restart deals a fresh table');
    void t1;
    await P.key('Escape', 350); await focusTo(P, '#pause [data-act="menu"]'); await P.key('Enter', 500);
    check(await P.eval(`FM.ui.top()`) === 'title', 'Main Menu returns to title');
    check(P.errors.length === 0, 'no console errors / exceptions');
    await P.close();
  },

  /* highlight ring close-ups: all backs (light Garden Blooms faces) + dark faces, 12 cards on desktop and 100 on a phone.
     The ring pulse is frozen at its dimmest frame so the worst case is what gets checked. Writes tools/.tmp/ring_*.png. */
  async ring() {
    for (const [W, H, mob, n] of [[1280, 800, false, 12], [375, 667, true, 100]]) {
      const P = await launch(W, H, mob, 'ring');
      const backs = await P.eval(`FM.backs.map((b) => b.id)`);
      check(backs.length === 10, `${backs.length} card backs`);
      const cases = backs.map((b) => ({ back: b, deck: 'blooms', faces: false }))
        .concat([{ back: backs[0], deck: 'blooms', faces: true }, { back: backs[3], deck: 'scifi', faces: true }, { back: backs[1], deck: 'pixel', faces: true }]);
      let k = 0;
      for (const c of cases) {
        await P.eval(`(() => { const s = FM.ui.settings; s.back = ${JSON.stringify(c.back)}; return 1; })()`);
        await quickStart(P, n, c.deck);
        let d = await P.dbg(true);
        const cols = d.layout.cols, target = Math.min(d.count - 1, cols + Math.floor(cols / 2));   // second row, middle
        if (c.faces) {   // match every pair except the target's so the ring sits among face-up cards
          const pairs = pairsOf(d.faces).filter((p) => p.indexOf(target) < 0);
          await P.eval(`(() => { const c = document.querySelectorAll('.card'); ${JSON.stringify(pairs)}.forEach(([a, b]) => { [a, b].forEach((i) => c[i].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' }))); }); return 1; })()`);
          await sleep(500);
        }
        await P.key('KeyD', 120);
        if ((await P.dbg()).cursor === 0) await P.key('KeyD', 120);   // first key after a pointer only reveals the ring
        check(await cursorTo(P, target), `ring ${c.deck}/${c.back} @ ${W}x${H}: cursor reaches card ${target}`);
        if (c.faces) await P.key('Space', 450);
        await P.eval(`(() => { document.getAnimations().forEach((a) => { const n = a.animationName; if (n === 'ringPulse') { a.pause(); a.currentTime = 0; } if (n === 'ringOut') { a.pause(); a.currentTime = 1499; } }); return 1; })()`);
        await sleep(250);
        d = await P.dbg(true);
        const [x, y] = d.centers[target], cw = d.layout.cw, ch = d.layout.ch;
        const scale = Math.min(3, 260 / (cw * 2.6));
        await P.clip(`ring_${W}x${H}_${String(k).padStart(2, '0')}_${c.deck}_${c.back}${c.faces ? '_up' : ''}`, x - cw * 1.3, y - ch * 1.05, cw * 2.6, ch * 2.1, scale);
        const ring = await P.eval(`(() => { const s = getComputedStyle(document.querySelector('#cursor'), '::before'); return { w: parseFloat(s.borderTopWidth), c: s.borderTopColor, o: getComputedStyle(document.querySelector('#cursor')).opacity, lift: getComputedStyle(document.querySelectorAll('.card')[${target}]).scale }; })()`);
        if (k === 0) console.log(`   ring @ ${W}x${H}, ${n} cards (${cw}px): border ${ring.w}px ${ring.c}, opacity ${ring.o}, selected card scale ${ring.lift}`);
        check(ring.o === '1' && ring.w >= (cw >= 100 ? 4 : 3) && ring.lift === '1.06', `ring ${c.deck}/${c.back} @ ${W}x${H}: visible, ${ring.w}px thick, card lifted`);
        if (k === 0 || k === cases.length - 1) await P.shot(`ring_full_${W}x${H}_${k}`);
        k++;
      }
      check(P.errors.length === 0, `ring @ ${W}x${H}: no console errors / exceptions`);
      await P.close();
    }
  },

  async shots() {
    const sizes = [[1280, 800, false], [1920, 1080, false], [375, 667, true], [390, 844, true], [844, 390, true]];
    for (const [W, H, m] of sizes) {
      const P = await launch(W, H, m, 'screens');
      const tag = `${W}x${H}`;
      await P.shot(tag + '_title');
      await P.eval(`FM.ui.show('setup')`); await sleep(500); await P.shot(tag + '_setup');
      for (const [n, deck] of [[10, 'vistas'], [30, 'emoji'], [50, 'vistas'], [100, 'emoji']]) {
        await P.eval(`FM.ui.settings.count = ${n}`); await quickStart(P, n, deck);
        const d = await P.dbg(true);
        // whole cards inside the viewport, clear of the HUD and the full-screen corner button; grid centred in the free area
        const g = await P.eval(`(() => {
          const L = FM.game.debug(true), hw = L.layout.cw / 2, hh = L.layout.ch / 2;
          const cards = L.centers.map(([x, y]) => [x - hw, y - hh, x + hw, y + hh]);
          const box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' ? [r.left, r.top, r.right, r.bottom] : null; };
          const huds = ['#fsBtn', '.hudDeck', '.stat', '.hudBtn'].flatMap((q) => [...document.querySelectorAll(q)]).map(box).filter(Boolean);
          const hit = (a, c) => a[0] < c[2] && c[0] < a[2] && a[1] < c[3] && c[1] < a[3];
          let overlap = 0, first = null; for (const a of cards) for (const c of huds) if (hit(a, c)) { overlap++; first = first || [a.map(Math.round), c.map(Math.round)]; }
          const pos = L.centers, cw = L.layout.cw, ch = L.layout.ch;
          const gx0 = Math.min(...pos.map((p) => p[0])) - cw / 2, gx1 = Math.max(...pos.map((p) => p[0])) + cw / 2;
          const gy0 = Math.min(...pos.map((p) => p[1])) - ch / 2, gy1 = Math.max(...pos.map((p) => p[1])) + ch / 2;
          const area = document.querySelector('#boardArea').getBoundingClientRect();
          const inside = cards.every((a) => a[0] >= -0.5 && a[1] >= -0.5 && a[2] <= innerWidth + 0.5 && a[3] <= innerHeight + 0.5);
          return { overlap, first, inside, top: Math.round(gy0 - area.top), bottom: Math.round(area.bottom - gy1), left: Math.round(gx0 - area.left), right: Math.round(area.right - gx1),
            fill: Math.round(100 * Math.max((gx1 - gx0) / area.width, (gy1 - gy0) / area.height)) };
        })()`);
        check(d.count === n && g.inside && g.overlap === 0, `${tag}: ${n} ${deck} cards on screen, clear of HUD (${d.layout.cols}x${d.layout.rows}, ${d.layout.cw}x${d.layout.ch}px, fills ${g.fill}% of the free area, margins t${g.top} b${g.bottom} l${g.left} r${g.right})` + (g.overlap || !g.inside ? ' ' + JSON.stringify(g.first) : ''));
        check(Math.abs(g.top - g.bottom) <= 3 && Math.abs(g.left - g.right) <= 3, `${tag}: ${n} cards centred in the free area`);
        // flip a few so faces show in the screenshot
        const pairs = pairsOf(d.faces);
        for (const [x, y] of pairs.slice(0, Math.min(3, pairs.length))) { await P.eval(`(() => { const e = document.querySelectorAll('.card')[${x}]; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' })); const f = document.querySelectorAll('.card')[${y}]; f.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' })); return 1; })()`); await sleep(60); }
        const [u1] = pairs[pairs.length - 1], [u2] = pairs[pairs.length - 2];
        await P.eval(`(() => { const c = document.querySelectorAll('.card'); [${u1}, ${u2}].forEach((i) => c[i].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' }))); return 1; })()`);
        await P.key('KeyD', 60); await P.key('KeyA', 60);
        await sleep(400);
        await P.shot(`${tag}_game${n}`);
        await sleep(1200);
      }
      await P.key('Escape', 400); await P.shot(tag + '_pause');
      await P.eval(`(() => { FM.ui.closeAll(); FM.ui.showWin({ deckName: 'Test Deck', accent: '#e86a92', count: 24, pairs: 12, moves: 15, time: 83000, accuracy: 0.8, stars: 3, newBestTime: true, newBestMoves: false, prevTime: 90000, prevMoves: 14 }); return 1; })()`);
      await sleep(1400); await P.shot(tag + '_win');
      await P.eval(`FM.ui.closeAll(); FM.ui.show('title'); FM.ui.open('howto')`); await sleep(500); await P.shot(tag + '_howto');
      await P.eval(`FM.ui.close('howto'); FM.ui.open('settings')`); await sleep(500); await P.shot(tag + '_settings');
      check(P.errors.length === 0, tag + ': no console errors / exceptions');
      await P.close();
    }
  },
};

const want = process.argv.slice(2);
const list = want.length ? want : ['keyboard', 'mouse', 'touch', 'pad', 'pause'];
for (const n of list) {
  if (!S[n]) { console.log('unknown scenario', n); continue; }
  try { await S[n](); } catch (e) { failures++; console.log('  FAIL scenario threw:', e.message); }
  killAll(); await sleep(300);
}
console.log(`${failures ? 'FAILED' : 'OK'}: ${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
