/* FlipMatch - game: deal (with the deal check), card DOM, flips, match / mismatch rules, highlight cursor, timer, stats, bests. */
window.FM = window.FM || {};
(function () {
  'use strict';
  const U = FM.util;
  const $ = (s) => document.querySelector(s);
  const FLIP_MS = 320;
  const DIRS = { up: 1, down: 1, left: 1, right: 1 };
  const E = {};
  const timers = new Set();
  let st = null;          // current game
  let last = null;        // last start options (for Restart / Play Again)
  let L = null;           // current layout
  let lastBack = -1;
  let layoutQueued = 0;
  let ctx = 'title';

  const now = () => performance.now();
  function later(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; }
  function cancel(id) { if (id) { clearTimeout(id); timers.delete(id); } }
  function clearTimers() { timers.forEach((id) => clearTimeout(id)); timers.clear(); }
  const elapsed = () => (st ? st.elapsed + (st.running ? now() - st.since : 0) : 0);

  /* ================= start / quit ================= */
  function start(o) {
    quit();
    last = Object.assign({}, o);
    FM.ui.hudReset();
    FM.ui.show('game');
    const info = FM.ui.deckInfo(o.deckId);
    if (!info) return fail('This deck could not be loaded.', 'Please pick another deck.');
    const count = FM.board.legalCount(o.count, info.max);
    let dealt = null;
    try {
      dealt = FM.board.deal(info.faces, count, U.rng());
      const v = FM.board.validate(dealt.cards, count, info.faces);    // checked again right before anything is placed
      if (!v.ok) { const e = new Error(v.errors.join('; ')); e.errors = v.errors; throw e; }
    } catch (e) {
      console.error('[FlipMatch] deal check FAILED:', e.message);
      return fail('Could not deal a fair table.', 'The cards did not pass the pair check, so nothing was placed. Try again or pick another deck.');
    }
    console.log('[FlipMatch] deal check passed: ' + count + ' cards, ' + count / 2 + ' pairs, every card has exactly one match');
    FM.ui.toast('✓ ' + count / 2 + ' pairs checked', { kind: 'check' });

    const backs = U.art.backs();
    let backIdx = -1;
    if (backs.length) {
      if (o.back && o.back !== 'random') backIdx = backs.findIndex((b, i) => String(b.id || i) === o.back);
      if (backIdx < 0) {
        backIdx = Math.floor(Math.random() * backs.length);
        if (backs.length > 1 && backIdx === lastBack) backIdx = (backIdx + 1 + Math.floor(Math.random() * (backs.length - 1))) % backs.length;
      }
    }
    lastBack = backIdx;
    U.art.releaseExcept(info.id);

    st = {
      info, deck: info.deck, count, pairs: count / 2, backIdx,
      cards: dealt.cards.map((c) => ({ i: c.i, face: c.face, state: 'down', el: null, inner: null })),
      open: [], peek: null, moves: 0, matched: 0,
      elapsed: 0, since: 0, running: false, started: false, state: 'play', cursor: 0, navX: null,
    };
    E.msg.hidden = true;
    buildCards();
    relayout(true);
    dealIn();
    hud();
    updateCursor();
    return true;
  }
  function fail(title, text) {
    st = { state: 'error', cards: [], count: 0, pairs: 0, matched: 0, moves: 0, elapsed: 0, running: false, deck: { name: '' } };
    E.cards.textContent = ''; E.fx.textContent = ''; E.mat.classList.remove('on');
    E.msg.innerHTML = '<h2></h2><p class="sub"></p><div class="menu"><button class="btn primary" type="button" data-act="restart">Try again</button><button class="btn" type="button" data-act="newgame">Choose another deck</button></div>';
    E.msg.querySelector('h2').textContent = title;
    E.msg.querySelector('.sub').textContent = text;
    E.msg.hidden = false;
    updateCursor();
    FM.ui.focusDefault('game', true);
    return false;
  }
  function quit() {
    clearTimers();
    st = null; L = null;
    if (E.cards) { E.cards.textContent = ''; E.fx.textContent = ''; E.mat.classList.remove('on'); E.msg.hidden = true; }
    updateCursor();
  }
  function restart() { if (last) start(last); else FM.ui.show('setup'); }

  /* ================= DOM ================= */
  function buildCards() {
    E.cards.textContent = ''; E.fx.textContent = '';
    const backUrl = st.backIdx >= 0 ? U.art.backUrl(st.backIdx) : '';
    const frag = document.createDocumentFragment();
    st.cards.forEach((c, i) => {
      const el = document.createElement('div');
      el.className = 'card'; el.dataset.i = String(i);
      el.setAttribute('role', 'gridcell');
      el.setAttribute('aria-label', 'Card ' + (i + 1) + ', face down');
      const inner = document.createElement('div'); inner.className = 'inner';
      const back = document.createElement('div'); back.className = 'back';
      if (backUrl) { const im = document.createElement('img'); im.alt = ''; im.draggable = false; im.src = backUrl; back.appendChild(im); }
      else back.classList.add('css');
      const face = document.createElement('div'); face.className = 'face' + (st.deck.fullBleed ? ' full' : '');
      face.style.background = st.deck.faceBg;
      face.appendChild(U.art.faceNode(st.deck, c.face));
      inner.append(back, face); el.appendChild(inner); frag.appendChild(el);
      c.el = el; c.inner = inner;
    });
    E.cards.appendChild(frag);
    E.board.style.setProperty('--accent', st.deck.accent);
  }

  function relayout(instant) {
    if (!st || !st.cards.length || !E.area) return;
    const r = E.area.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return;
    // padding >= the highlight ring's reach (~10 px on phones) so edge cards never clip it; slightly tighter gaps on small screens
    const small = Math.min(r.width, r.height) < 560;
    const pad = Math.round(U.clamp(Math.min(r.width, r.height) * 0.025, 10, 22));
    const W = Math.floor(r.width - pad * 2), H = Math.floor(r.height - pad * 2);
    const nL = FM.board.layout(st.cards.length, W, H, small ? { maxCw: 300, minGap: 3, maxGap: 16, gapRatio: 0.08 } : { maxCw: 300, minGap: 4, maxGap: 20, gapRatio: 0.1 });
    if (L && L.cw === nL.cw && L.cols === nL.cols && E.board.style.width === W + 'px' && E.board.style.height === H + 'px') return;
    L = nL;
    st.navX = null;                                // remembered column belongs to the old layout
    const bs = E.board.style;
    bs.left = pad + 'px'; bs.top = pad + 'px'; bs.width = W + 'px'; bs.height = H + 'px';
    bs.setProperty('--cw', L.cw + 'px'); bs.setProperty('--ch', L.ch + 'px');
    st.cards.forEach((c, i) => { const p = L.positions[i]; c.el.style.left = p.x + 'px'; c.el.style.top = p.y + 'px'; });
    // felt mat around the grid, kept fully on screen (at least 3 px from the edges of the board area)
    const want = Math.min(pad + 4, L.cw * 0.16 + 6);
    const mx = Math.round(Math.max(2, Math.min(want, pad + L.ox - 3))), my = Math.round(Math.max(2, Math.min(want, pad + L.oy - 3)));
    const ms = E.mat.style;
    ms.left = (L.ox - mx) + 'px'; ms.top = (L.oy - my) + 'px'; ms.width = (L.gridW + mx * 2) + 'px'; ms.height = (L.gridH + my * 2) + 'px';
    ms.setProperty('--mm', Math.min(mx, my) + 'px');
    E.mat.classList.add('on');
    if (instant) { E.cursor.classList.add('noanim'); placeCursor(); void E.cursor.offsetWidth; requestAnimationFrame(() => E.cursor.classList.remove('noanim')); }
    else placeCursor();
  }
  function queueLayout() {
    if (layoutQueued) return;
    layoutQueued = requestAnimationFrame(() => { layoutQueued = 0; relayout(true); });
  }

  function dealIn() {
    const n = st.cards.length;
    const rm = U.reducedMotion();
    const stagger = rm ? 0 : Math.min(42, 640 / n);
    const dur = rm ? 160 : 460;
    const W = parseFloat(E.board.style.width) || 0, H = parseFloat(E.board.style.height) || 0;
    const sx = W / 2 - L.cw / 2, sy = H + L.ch * 0.4;
    st.cards.forEach((c, k) => {
      const p = L.positions[k];
      const rot = (Math.random() - 0.5) * 36;
      try {
        c.el.animate([
          { transform: 'translate(' + (sx - p.x) + 'px,' + (sy - p.y) + 'px) rotate(' + rot + 'deg) scale(.72)', opacity: 0 },
          { opacity: 1, offset: 0.35 },
          { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
        ], { duration: dur, delay: k * stagger, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards' });
      } catch (e) { /* WAAPI missing: no animation */ }
    });
  }

  /* ================= flipping ================= */
  function setUp(c, up) {
    if (c.state !== 'matched') c.state = up ? 'up' : 'down';
    c.el.classList.toggle('up', up);
    c.el.setAttribute('aria-label', 'Card ' + (c.i + 1) + ', ' + (up ? (c.face.label || 'face up') : 'face down'));
    try { c.inner.animate([{ scale: 1 }, { scale: 1.08, offset: 0.45 }, { scale: 1 }], { duration: FLIP_MS, easing: 'ease-out' }); } catch (e) { /* ignore */ }
  }
  function flip(i) {
    if (!st || st.state !== 'play') return;
    const c = st.cards[i]; if (!c) return;
    if (st.peek) {
      const inPeek = st.peek.a === c || st.peek.b === c;
      resolvePeek();
      if (inPeek) return;                       // touching a peeking card just turns the pair back now
    }
    if (c.state !== 'down') return;             // face-up / matched cards ignore clicks
    if (!st.started) { st.started = true; st.running = true; st.since = now(); }
    setUp(c, true);
    U.sfx('flip');
    st.open.push(c);
    if (st.open.length < 2) { hud(); return; }
    const a = st.open[0], b = st.open[1];
    st.open = [];
    st.moves++;
    if (a.face.key === b.face.key) {
      a.state = b.state = 'matched';
      a.el.classList.add('matched'); b.el.classList.add('matched');
      a.el.setAttribute('aria-label', 'Card ' + (a.i + 1) + ', ' + (a.face.label || '') + ', matched');
      b.el.setAttribute('aria-label', 'Card ' + (b.i + 1) + ', ' + (b.face.label || '') + ', matched');
      st.matched++;
      later(() => { celebrate(a); celebrate(b); U.sfx('match'); }, FLIP_MS - 40);
      if (st.matched === st.pairs) win();
    } else {
      const p = { a, b, t1: 0, t2: 0 };
      st.peek = p;
      p.t1 = later(() => {
        if (st && st.peek === p) { a.el.classList.add('miss'); b.el.classList.add('miss'); wobble(a); wobble(b); U.sfx('mismatch'); }
      }, FLIP_MS);
      p.t2 = later(() => { if (st && st.peek === p) resolvePeek(); }, FLIP_MS + FM.ui.peekMs());
    }
    hud();
  }
  function resolvePeek() {
    const p = st && st.peek; if (!p) return;
    st.peek = null;
    cancel(p.t1); cancel(p.t2);
    [p.a, p.b].forEach((c) => { c.el.classList.remove('miss'); setUp(c, false); });
  }

  function wobble(c) {
    try {
      c.el.animate([
        { transform: 'rotate(0deg)' }, { transform: 'rotate(-5deg) translateX(-2%)' }, { transform: 'rotate(4deg) translateX(2%)' },
        { transform: 'rotate(-2.5deg)' }, { transform: 'rotate(1.2deg)' }, { transform: 'rotate(0deg)' },
      ], { duration: 440, easing: 'ease-in-out' });
    } catch (e) { /* ignore */ }
  }
  function celebrate(c) {
    if (!st || !L) return;
    c.el.classList.add('glow');
    try { c.el.animate([{ scale: 1 }, { scale: 1.1, offset: 0.4 }, { scale: 1 }], { duration: 460, easing: 'cubic-bezier(.3,1.4,.5,1)' }); } catch (e) { /* ignore */ }
    if (U.reducedMotion()) return;
    const p = L.positions[st.cards.indexOf(c)]; if (!p) return;
    const cx = p.x + L.cw / 2, cy = p.y + L.ch / 2;
    const n = L.cw < 50 ? 6 : 9;
    for (let k = 0; k < n; k++) {
      const s = document.createElement('i');
      s.className = 'spark' + (k % 3 === 2 ? ' dot' : '');
      const sz = Math.max(5, L.cw * (0.1 + Math.random() * 0.08));
      s.style.width = s.style.height = sz + 'px'; s.style.margin = (-sz / 2) + 'px 0 0 ' + (-sz / 2) + 'px';
      E.fx.appendChild(s);
      const ang = (k / n) * Math.PI * 2 + Math.random() * 0.6;
      const dist = L.cw * (0.55 + Math.random() * 0.4);
      const tx = cx + Math.cos(ang) * dist, ty = cy + Math.sin(ang) * dist * 1.15;
      try {
        const an = s.animate([
          { transform: 'translate(' + cx + 'px,' + cy + 'px) scale(.2) rotate(0deg)', opacity: 1 },
          { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(1) rotate(160deg)', opacity: 1, offset: 0.6 },
          { transform: 'translate(' + (tx + (tx - cx) * 0.15) + 'px,' + (ty + (ty - cy) * 0.15 + L.cw * 0.1) + 'px) scale(.4) rotate(220deg)', opacity: 0 },
        ], { duration: 620 + Math.random() * 260, easing: 'cubic-bezier(.15,.7,.3,1)' });
        an.onfinish = () => s.remove();
      } catch (e) { s.remove(); }
    }
    const ring = document.createElement('i'); ring.className = 'burst';
    const rs = L.cw * 0.5;
    ring.style.width = ring.style.height = rs + 'px';
    E.fx.appendChild(ring);
    try {
      const an = ring.animate([
        { transform: 'translate(' + (cx - rs / 2) + 'px,' + (cy - rs / 2) + 'px) scale(.3)', opacity: 0.9 },
        { transform: 'translate(' + (cx - rs / 2) + 'px,' + (cy - rs / 2) + 'px) scale(2.6)', opacity: 0 },
      ], { duration: 560, easing: 'ease-out' });
      an.onfinish = () => ring.remove();
    } catch (e) { ring.remove(); }
  }

  /* ================= win ================= */
  function win() {
    const time = elapsed();
    st.elapsed = time; st.running = false; st.state = 'won';
    const moves = st.moves, pairs = st.pairs;
    const stars = moves <= Math.ceil(pairs * 1.5) ? 3 : moves <= pairs * 2 ? 2 : 1;
    const all = U.store.get('best', {}) || {};
    const prev = all[st.count] && typeof all[st.count] === 'object' ? all[st.count] : {};
    const newBestTime = !(prev.time > 0) || time < prev.time;
    const newBestMoves = !(prev.moves > 0) || moves < prev.moves;
    all[st.count] = {
      time: newBestTime ? Math.round(time) : prev.time, moves: newBestMoves ? moves : prev.moves,
      plays: (prev.plays || 0) + 1, stars: Math.max(prev.stars || 0, stars),
    };
    U.store.set('best', all);
    const r = {
      deckName: st.deck.name, accent: st.deck.accent, count: st.count, pairs, moves, time, accuracy: pairs / Math.max(1, moves), stars,
      newBestTime, newBestMoves, prevTime: prev.time || 0, prevMoves: prev.moves || 0, perfect: moves === pairs,
      firstGame: !(prev.time > 0),
    };
    hud();
    updateCursor();
    const g = st;
    later(() => wave(g), FLIP_MS + 260);
    later(() => { if (st === g) { U.sfx('win'); FM.ui.showWin(r); } }, FLIP_MS + 1050);
  }
  function wave(g) {
    if (st !== g || !L || U.reducedMotion()) return;
    const W = parseFloat(E.board.style.width) || 1, H = parseFloat(E.board.style.height) || 1;
    const maxD = Math.hypot(W / 2, H / 2) || 1;
    g.cards.forEach((c, k) => {
      const p = L.positions[k];
      const d = Math.hypot(p.x + L.cw / 2 - W / 2, p.y + L.ch / 2 - H / 2) / maxD;
      try { c.el.animate([{ scale: 1 }, { scale: 1.09, offset: 0.45 }, { scale: 1 }], { duration: 420, delay: d * 380, easing: 'ease-in-out' }); } catch (e) { /* ignore */ }
    });
  }

  /* ================= pause / resume ================= */
  function pause() {
    if (!st || st.state !== 'play') return;
    if (st.running) { st.elapsed += now() - st.since; st.running = false; }
    st.state = 'paused';
    resolvePeek();
    hud(); updateCursor();
  }
  function resume() {
    if (!st || st.state !== 'paused') return;
    st.state = 'play';
    if (st.started) { st.running = true; st.since = now(); }
    updateCursor();
  }

  /* ================= cursor (keyboard / controller highlight) ================= */
  function placeCursor() {
    if (!st || !L || !st.cards.length) return;
    st.cursor = U.clamp(st.cursor, 0, st.cards.length - 1);
    const p = L.positions[st.cursor];
    E.cursor.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
    st.cards.forEach((c, i) => { if (c.el) c.el.classList.toggle('sel', i === st.cursor); });
  }
  function updateCursor() {
    if (!E.cursor) return;
    const on = !!(st && st.cards && st.cards.length && (st.state === 'play') && ctx === 'game');
    E.cursor.classList.toggle('on', on);
    if (E.board) E.board.classList.toggle('cur', on);
  }
  /** Plain grid moves (FM.board.navigate): every card can be reached from every card; matched cards are normal stops. */
  function moveCursor(dir) {
    if (!st || !L) return;
    const r = FM.board.navigate(L, st.cursor, dir, st.navX);
    if (!r) { bumpCursor(dir); return; }
    st.cursor = r.i; st.navX = r.x;
    placeCursor();
    U.sfx('ui', 'move');
  }
  /** Edge of the table: a small nudge toward the direction that was pressed. */
  function bumpCursor(dir) {
    E.cursor.classList.remove('bump');
    E.cursor.dataset.bump = dir;
    void E.cursor.offsetWidth;
    E.cursor.classList.add('bump');
  }
  function onAction(a, src, fresh) {
    if (!st || st.state !== 'play') return;
    if (DIRS[a]) {
      if (fresh) { updateCursor(); return; }      // first key/pad press after mouse/touch just shows the highlight
      moveCursor(a);
      return;
    }
    if (a === 'select') flip(st.cursor);
  }

  /* ================= pointer ================= */
  function onCardDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    const el = e.target.closest && e.target.closest('.card');
    if (!el || !st || ctx !== 'game') return;
    const i = Number(el.dataset.i);
    st.cursor = i; st.navX = null; placeCursor();
    flip(i);
  }
  function onCardOver(e) {
    if (e.pointerType !== 'mouse' || FM.input.mode !== 'mouse' || !st || !L) return;
    const el = e.target.closest && e.target.closest('.card');
    if (!el) return;
    const i = Number(el.dataset.i);
    if (i !== st.cursor) { st.cursor = i; st.navX = null; E.cursor.classList.add('noanim'); placeCursor(); requestAnimationFrame(() => E.cursor.classList.remove('noanim')); }
  }

  /* ================= HUD ================= */
  function hud() {
    if (!st || !st.info) return;
    FM.ui.hud({ deckName: st.deck.name, accent: st.deck.accent, pairs: st.matched, total: st.pairs, moves: st.moves, time: elapsed() });
  }

  function init() {
    E.area = $('#boardArea'); E.board = $('#board'); E.cards = $('#cards'); E.fx = $('#fx'); E.cursor = $('#cursor'); E.mat = $('#mat'); E.msg = $('#boardMsg');
    E.cards.addEventListener('pointerdown', onCardDown);
    E.cards.addEventListener('pointerover', onCardOver);
    E.board.addEventListener('contextmenu', (e) => e.preventDefault());
    E.board.addEventListener('dragstart', (e) => e.preventDefault());
    E.cursor.addEventListener('animationend', (e) => { if (e.animationName === 'cbump') E.cursor.classList.remove('bump'); });
    window.addEventListener('resize', queueLayout);
    window.addEventListener('orientationchange', () => { queueLayout(); setTimeout(queueLayout, 250); });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', queueLayout);
    if (window.ResizeObserver) new ResizeObserver(queueLayout).observe(E.area);
    FM.input.onMode(updateCursor);
    setInterval(() => { if (st && st.running && st.state === 'play') hud(); }, 250);
  }

  FM.game = {
    init, start, restart, quit, pause, resume, onAction, relayout,
    state() { return st ? st.state : 'idle'; },
    onContext(c) { ctx = c; updateCursor(); if (c === 'game') queueLayout(); },
    summary() { return st && st.info ? { deckName: st.deck.name, count: st.count, pairs: st.pairs, matched: st.matched, moves: st.moves, time: elapsed() } : null; },
    /** Test hook: state of the table. debug(true) adds card centres in viewport pixels. */
    debug(withRects) {
      const d = {
        screen: FM.ui.top(), base: FM.ui.screen, state: st ? st.state : 'idle', deck: st && st.info ? st.info.id : null,
        count: st ? st.cards.length : 0, pairs: st ? st.pairs : 0, matched: st ? st.matched : 0, moves: st ? st.moves : 0,
        time: Math.round(elapsed()), cursor: st ? st.cursor : -1, back: st ? st.backIdx : -1, peek: !!(st && st.peek),
        faces: st ? st.cards.map((c) => c.face.key) : [], states: st ? st.cards.map((c) => c.state) : [],
        layout: L ? { cols: L.cols, rows: L.rows, cw: L.cw, ch: L.ch, gap: Math.round(L.gap * 10) / 10 } : null, navX: st ? st.navX : null,
        input: FM.input.mode,
      };
      if (withRects && st && L) {   // from the layout (not live rects, which include running animations)
        const b = E.board.getBoundingClientRect();
        d.centers = L.positions.map((p) => [Math.round(b.left + p.x + L.cw / 2), Math.round(b.top + p.y + L.ch / 2)]);
      }
      return d;
    },
    /** Test hook: where the highlight would go from card `from` in `dir` with remembered column x (same code path as a key press). */
    debugNav(from, dir, x) { const r = st && L ? FM.board.navigate(L, from, dir, x === undefined ? null : x) : null; return r ? [r.i, r.x] : null; },
  };
})();
