/* FlipMatch - input: keyboard, mouse, touch and gamepads unified into actions, plus spatial navigation helpers.
   Actions: up | down | left | right | select | back | pause | start.  Handler: FM.input.onAction = (action, source, fresh) => {}.
   source: 'key' | 'pad'. fresh = true when this input switched the mode from mouse/touch to key/pad (reveal the highlight, don't move). */
window.FM = window.FM || {};
(function () {
  'use strict';
  const KEYS = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    Space: 'select', Enter: 'select', NumpadEnter: 'select', Escape: 'back', KeyP: 'pause',
  };
  const DIR = { up: 1, down: 1, left: 1, right: 1 };
  const PAD_BTN = { 0: 'select', 1: 'back', 9: 'start' };
  const DEAD = 0.5, REPEAT_FIRST = 350, REPEAT_NEXT = 110;

  let mode = 'mouse', blockUntil = 0, gestured = false, lastKeyRepeat = 0, lastX = null, lastY = null;
  let pointerUsed = false;   // the first key/pad press acts normally unless a mouse/touch was really used before
  const modeListeners = [], gestureListeners = [];
  const padPrev = {};
  let padHeld = null, padHeldSince = 0, padLastRep = 0;

  const now = () => (window.performance ? performance.now() : Date.now());

  function setMode(m) {
    if (m === mode) return false;
    const was = mode; mode = m;
    if (document.body) document.body.dataset.input = m;
    modeListeners.forEach((f) => { try { f(m, was); } catch (e) { console.error(e); } });
    return pointerUsed && (was === 'mouse' || was === 'touch') && (m === 'key' || m === 'pad');
  }
  function gesture() {
    try { const a = window.FM.audio; if (a && typeof a.unlock === 'function') a.unlock(); } catch (e) { /* ignore */ }
    const first = !gestured; gestured = true;
    gestureListeners.forEach((f) => { try { f(first); } catch (e) { console.error(e); } });
  }
  function emit(action, source, fresh) {
    if (now() < blockUntil) return;
    const h = FM.input.onAction;
    if (typeof h === 'function') { try { h(action, source, !!fresh); } catch (e) { console.error('[FlipMatch] input handler error', e); } }
  }

  /* ---------- keyboard ---------- */
  function onKeyDown(e) {
    if (e.code === 'Backquote' || e.key === '`') return;   // reserved by the arcade
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    gesture();
    const a = KEYS[e.code];
    if (!a) { if (e.code === 'Tab') setMode('key'); return; }
    e.preventDefault();
    const fresh = setMode('key');
    if (e.repeat) {
      if (!DIR[a]) return;
      const t = now(); if (t - lastKeyRepeat < REPEAT_NEXT - 10) return; lastKeyRepeat = t;
    }
    emit(a, 'key', fresh);
  }
  function onKeyUp(e) {
    if (KEYS[e.code] === 'select') e.preventDefault();   // stop Space from "clicking" a focused button a second time
  }

  /* ---------- pointer ---------- */
  function onPointerDown(e) {
    pointerUsed = true;
    gesture();
    setMode(e.pointerType === 'mouse' ? 'mouse' : 'touch');
  }
  function onPointerMove(e) {
    if (e.pointerType !== 'mouse') return;
    if (lastX !== null && Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY) > 3) { pointerUsed = true; setMode('mouse'); }
    lastX = e.clientX; lastY = e.clientY;
  }

  /* ---------- gamepads (polled every frame; never cache the pads array) ---------- */
  function readPads() {
    let pads = [];
    try { pads = navigator.getGamepads ? navigator.getGamepads() || [] : []; } catch (e) { pads = []; }
    const btn = {}; let ax = 0, ay = 0;
    for (let p = 0; p < pads.length; p++) {
      const pad = pads[p];
      if (!pad || pad.connected === false || !pad.buttons) continue;
      for (let i = 0; i < pad.buttons.length && i < 17; i++) {
        const b = pad.buttons[i];
        if (b && (b.pressed || (typeof b === 'object' ? b.value > 0.5 : b > 0.5))) btn[i] = true;
      }
      const x = (pad.axes && pad.axes[0]) || 0, y = (pad.axes && pad.axes[1]) || 0;
      if (Math.abs(x) > Math.abs(ax)) ax = x;
      if (Math.abs(y) > Math.abs(ay)) ay = y;
    }
    return { btn, ax, ay };
  }
  let lastPoll = 0;
  function pollPads() {
    requestAnimationFrame(pollPads);
    pollOnce();
  }
  /* timer fallback: rAF can be throttled (low-power iframes, headless runs) and a short press must never be missed */
  function pollTimer() { if (now() - lastPoll > 40) pollOnce(); }
  function pollOnce() {
    const t = now();
    lastPoll = t;
    const { btn, ax, ay } = readPads();
    let pressed = false;
    for (let i = 0; i < 17; i++) if (btn[i] && !padPrev[i]) pressed = true;
    if (pressed) gesture();
    for (const k in PAD_BTN) {
      if (btn[k] && !padPrev[k]) { const fresh = setMode('pad'); emit(PAD_BTN[k], 'pad', fresh); }
    }
    for (let i = 0; i < 17; i++) padPrev[i] = !!btn[i];
    let dir = null;
    if (btn[12]) dir = 'up'; else if (btn[13]) dir = 'down'; else if (btn[14]) dir = 'left'; else if (btn[15]) dir = 'right';
    else if (Math.max(Math.abs(ax), Math.abs(ay)) > DEAD) dir = Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 'right' : 'left') : (ay > 0 ? 'down' : 'up');
    if (dir) {
      if (dir !== padHeld) {
        padHeld = dir; padHeldSince = t; padLastRep = t;
        gesture(); const fresh = setMode('pad'); emit(dir, 'pad', fresh);
      } else if (t - padHeldSince >= REPEAT_FIRST && t - padLastRep >= REPEAT_NEXT) {
        padLastRep = t; emit(dir, 'pad', false);
      }
    } else padHeld = null;
  }

  /* ---------- spatial navigation ---------- */
  /**
   * Pick the item nearest to `from` (a rect {x,y,w,h}) in direction dir. rectOf(item) -> rect. Returns item or null.
   * Candidates must lie clearly in that direction; score = distance along the axis + 3 x gap across it + a little of the centre offset.
   */
  function spatial(from, items, dir, rectOf) {
    const fcx = from.x + from.w / 2, fcy = from.y + from.h / 2;
    let best = null, bestScore = Infinity;
    for (const it of items) {
      const r = rectOf(it);
      if (!r || r.w <= 0 || r.h <= 0) continue;
      const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      let along, gap, off;
      if (dir === 'left' || dir === 'right') {
        along = dir === 'right' ? cx - fcx : fcx - cx;
        if (along <= Math.min(from.w, r.w) * 0.25) continue;
        gap = Math.max(0, Math.max(from.y, r.y) - Math.min(from.y + from.h, r.y + r.h));
        off = Math.abs(cy - fcy);
      } else {
        along = dir === 'down' ? cy - fcy : fcy - cy;
        if (along <= Math.min(from.h, r.h) * 0.25) continue;
        gap = Math.max(0, Math.max(from.x, r.x) - Math.min(from.x + from.w, r.x + r.w));
        off = Math.abs(cx - fcx);
      }
      const s = along + gap * 3 + off * 0.35;
      if (s < bestScore) { bestScore = s; best = it; }
    }
    return best;
  }
  const domRect = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };

  function init() {
    if (document.body) document.body.dataset.input = mode;
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('gamepadconnected', () => { /* polling picks it up */ });
    requestAnimationFrame(pollPads);
    setInterval(pollTimer, 33);
  }

  FM.input = {
    init,
    onAction: null,
    get mode() { return mode; },
    get navMode() { return mode === 'key' || mode === 'pad'; },
    setMode,
    onMode(fn) { modeListeners.push(fn); },
    onGesture(fn) { gestureListeners.push(fn); },
    /** Ignore key/pad actions for ms (after a screen change, so one press never triggers two screens). */
    block(ms) { blockUntil = Math.max(blockUntil, now() + (ms === undefined ? 170 : ms)); },
    blocked() { return now() < blockUntil; },
    spatial,
    domRect,
  };
})();
