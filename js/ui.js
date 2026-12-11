/* FlipMatch - UI: screens (title, setup, game), overlays (pause, win, settings, how to play), menus + focus, HUD, toasts, confetti, settings. */
window.FM = window.FM || {};
(function () {
  'use strict';
  const U = FM.util;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const PRESETS = [12, 20, 30, 50, 72, 100];
  const PEEKS = ['instant', 'quick', 'relaxed'];
  const DEFAULTS = { deck: '', count: 20, back: 'random', peek: 'quick', musicOn: true, musicVol: 0.6, sfxVol: 0.8 };
  const ARCADE_URL = 'https://nbwillcox.github.io/arcades/';
  const DIRS = { up: 1, down: 1, left: 1, right: 1 };
  const WRAP = { title: 1, pause: 1, win: 1, settings: 1, howto: 1 };
  const CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const STAR_SVG = '<svg viewBox="0 0 64 64"><defs><linearGradient id="sg$" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2b8"/><stop offset=".55" stop-color="#ffcf5a"/><stop offset="1" stop-color="#e59a2c"/></linearGradient></defs>' +
    '<path class="fill edge" d="M32 4.5l8.3 17.4 19 2.4-14 13.1 3.6 18.9L32 47.1l-16.9 9.2 3.6-18.9-14-13.1 19-2.4z" fill="url(#sg$)" stroke="#8a5410" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M32 11l-5.6 12-6.5.8" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="2.6" stroke-linecap="round"/></svg>';

  let S = null;                 // settings
  let screen = null;            // base screen id
  const stack = [];             // open overlays (top = last)
  const lastFocus = {};
  let focused = null;
  let decks = [];               // usable decks: { id, deck, faces, max, samples }
  let fanTimer = 0, nowTimer = 0;
  let hudCache = {};

  /* ================= settings ================= */
  function loadSettings() {
    const s = U.store.get('settings', null);
    S = Object.assign({}, DEFAULTS, s && typeof s === 'object' ? s : {});
    S.count = FM.board.legalCount(S.count, 100);
    if (PEEKS.indexOf(S.peek) < 0) S.peek = 'quick';
    S.musicOn = S.musicOn !== false;
    S.musicVol = U.clamp(Number(S.musicVol), 0, 1); if (!Number.isFinite(S.musicVol)) S.musicVol = DEFAULTS.musicVol;
    S.sfxVol = U.clamp(Number(S.sfxVol), 0, 1); if (!Number.isFinite(S.sfxVol)) S.sfxVol = DEFAULTS.sfxVol;
    if (typeof S.back !== 'string') S.back = 'random';
  }
  const save = () => U.store.set('settings', S);

  /* ================= decks ================= */
  function gatherDecks() {
    decks = [];
    const list = (FM.decks && Array.isArray(FM.decks.list)) ? FM.decks.list : [];
    for (const d of list) {
      let faces = [];
      try { faces = FM.decks.faces(d.id); } catch (e) { console.error('[FlipMatch] deck failed:', d && d.id, e); continue; }
      const uniq = FM.board.uniqueFaces(faces);
      if (uniq.length < 5) { console.warn('[FlipMatch] deck "' + d.id + '" skipped: only ' + uniq.length + ' usable faces'); continue; }
      const n = uniq.length;
      const samples = [uniq[0], uniq[Math.floor(n / 3)], uniq[Math.floor((2 * n) / 3)]];
      samples.forEach((f) => { if (f.svg) U.art.pin(d.id, f.key); });
      decks.push({
        id: d.id, faces: uniq, max: Math.min(100, n * 2), samples,
        deck: {
          id: d.id, name: String(d.name || d.id), blurb: String(d.blurb || ''), accent: typeof d.accent === 'string' ? d.accent : '#f7c862',
          faceBg: typeof d.faceBg === 'string' ? d.faceBg : 'linear-gradient(160deg,#fffdf7,#f1e7d3)', fullBleed: !!d.fullBleed,
        },
      });
    }
    if (decks.length && !decks.some((d) => d.id === S.deck)) S.deck = decks[0].id;
  }
  const deckInfo = (id) => decks.find((d) => d.id === id) || null;
  const curDeck = () => deckInfo(S.deck) || decks[0] || null;

  /* ================= screens & overlays ================= */
  const top = () => (stack.length ? stack[stack.length - 1] : screen);
  function gameCtx() { if (FM.game && FM.game.onContext) { try { FM.game.onContext(top()); } catch (e) { console.error(e); } } }
  function show(id) {
    if (screen === id && !stack.length) return;
    while (stack.length) closeRaw(stack[stack.length - 1]);
    if (screen && screen !== id) {
      lastFocus[screen] = focused;
      const old = $('#' + screen); if (old) old.classList.remove('on');
    }
    screen = id;
    const el = $('#' + id); if (el) el.classList.add('on');
    FM.input.block();
    if (id === 'title') startTitle(); else stopTitle();
    if (id === 'setup') refreshSetup();
    if (id === 'game') { setFocus(null); try { document.activeElement && document.activeElement.blur && document.activeElement.blur(); } catch (e) { /* ignore */ } }
    else focusDefault(id);
    gameCtx();
  }
  function open(id) {
    if (stack.indexOf(id) >= 0) return;
    lastFocus[top()] = focused;
    stack.push(id);
    const el = $('#' + id); if (el) el.classList.add('on');
    FM.input.block();
    if (id === 'settings') syncSettings();
    focusDefault(id, true);
    gameCtx();
  }
  function closeRaw(id) {
    const i = stack.indexOf(id); if (i < 0) return;
    stack.splice(i, 1);
    const el = $('#' + id); if (el) el.classList.remove('on');
    if (id === 'win') confetti.stop();
  }
  function close(id) {
    id = id || top();
    if (stack.indexOf(id) < 0) return;
    closeRaw(id);
    FM.input.block();
    const t = top();
    if (t === 'game') setFocus(null); else focusDefault(t);
    gameCtx();
  }
  const closeAll = () => { while (stack.length) closeRaw(stack[stack.length - 1]); gameCtx(); };

  /* ================= focus & menu navigation ================= */
  function ctxRoot(id) { return id === 'game' ? $('#boardMsg') : $('#' + id); }
  function visible(el) {
    if (!el || el.disabled || el.closest('[hidden]')) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function focusables(id) {
    const root = ctxRoot(id || top());
    if (!root || root.hidden) return [];
    return $$('button, input[type="range"]', root).filter((el) => el.tabIndex !== -1 && visible(el));
  }
  function setFocus(el, opt) {
    if (focused && focused !== el) focused.classList.remove('is-focus');
    focused = el || null;
    if (!el) return;
    el.classList.add('is-focus');
    try { el.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    if (!(opt && opt.noScroll)) {
      try { el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: U.reducedMotion() ? 'auto' : 'smooth' }); } catch (e) { /* ignore */ }
    }
  }
  function defaultFor(id) {
    const root = ctxRoot(id); if (!root) return null;
    if (id === 'setup') return $('.deckTile.sel', root) || $('#startBtn', root);
    if (id === 'settings') return $('#setMusic', root);
    return $('.btn.primary', root) || focusables(id)[0] || null;
  }
  function focusDefault(id, fresh) {
    const items = focusables(id);
    const rem = fresh ? null : lastFocus[id];
    const el = rem && document.contains(rem) && items.indexOf(rem) >= 0 ? rem : defaultFor(id);
    setFocus(el && items.indexOf(el) >= 0 ? el : items[0] || null, { noScroll: id === 'setup' && !FM.input.navMode });
  }
  function nav(dir, fresh) {
    const ctx = top();
    const items = focusables(ctx);
    if (!items.length) return;
    if (!focused || items.indexOf(focused) < 0) { focusDefault(ctx); U.sfx('ui', 'move'); return; }
    if (fresh) { setFocus(focused); return; }
    if (focused.type === 'range' && (dir === 'left' || dir === 'right')) { stepRange(focused, dir === 'right' ? 1 : -1); return; }
    const rect = FM.input.domRect;
    const others = items.filter((e) => e !== focused);
    let next = FM.input.spatial(rect(focused), others, dir, rect);
    if (!next && WRAP[ctx] && (dir === 'up' || dir === 'down')) {
      const f = rect(focused);
      const far = dir === 'down' ? { x: f.x, y: -1e5, w: f.w, h: 1 } : { x: f.x, y: 1e5, w: f.w, h: 1 };
      next = FM.input.spatial(far, others, dir, rect);
    }
    if (next) { setFocus(next); U.sfx('ui', 'move'); }
  }
  function activate() {
    const ctx = top();
    if (!focused || focusables(ctx).indexOf(focused) < 0) { focusDefault(ctx); return; }
    if (focused.tagName === 'BUTTON') focused.click();
  }
  function stepRange(el, sign) {
    const step = Number(el.step) || 1;
    const mult = el.id === 'countSlider' ? 1 : 2;
    const v = U.clamp(Number(el.value) + sign * step * mult, Number(el.min), Number(el.max));
    if (v === Number(el.value)) return;
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    U.sfx('ui', 'move');
  }

  /* ================= input routing ================= */
  function onAction(a, src, fresh) {
    const ctx = top();
    if (ctx === 'game') {
      if (FM.game.state() === 'error') {
        if (DIRS[a]) nav(a, fresh); else if (a === 'select' || a === 'start') activate();
        return;
      }
      if (a === 'pause' || a === 'start' || (a === 'back' && src === 'key')) { openPause(); return; }
      if (a === 'back') return;                     // controller B does nothing in game
      FM.game.onAction(a, src, fresh);
      return;
    }
    if (a === 'pause') { if (ctx === 'pause') resume(); return; }
    if (a === 'back') { goBack(ctx); return; }
    if (a === 'start') {
      if (ctx === 'pause') { resume(); return; }
      if (ctx === 'settings' || ctx === 'howto') { U.sfx('ui', 'back'); close(ctx); return; }
      if (ctx === 'setup') { startGame(); return; }
      activate(); return;
    }
    if (a === 'select') { activate(); return; }
    if (DIRS[a]) nav(a, fresh);
  }
  function goBack(ctx) {
    if (ctx === 'setup') { U.sfx('ui', 'back'); show('title'); }
    else if (ctx === 'settings' || ctx === 'howto') { U.sfx('ui', 'back'); close(ctx); }
    else if (ctx === 'pause') resume();
  }

  /* ================= actions (buttons) ================= */
  function act(name, el) {
    switch (name) {
      case 'play': U.sfx('ui', 'select'); show('setup'); break;
      case 'howto': U.sfx('ui', 'select'); open('howto'); break;
      case 'settings': U.sfx('ui', 'select'); open('settings'); break;
      case 'arcade': U.sfx('ui', 'back'); backToArcade(); break;
      case 'setup-back': U.sfx('ui', 'back'); show('title'); break;
      case 'start': startGame(); break;
      case 'count-dec': setCount(S.count - 2); break;
      case 'count-inc': setCount(S.count + 2); break;
      case 'pause': openPause(); break;
      case 'resume': resume(); break;
      case 'restart': case 'again': U.sfx('ui', 'select'); closeAll(); FM.game.restart(); break;
      case 'newgame': U.sfx('ui', 'select'); FM.game.quit(); show('setup'); break;
      case 'menu': U.sfx('ui', 'back'); FM.game.quit(); show('title'); break;
      case 'close': U.sfx('ui', 'back'); close(top()); break;
      case 'music': case 'toggle-music': toggleMusic(); break;
      case 'next-track': nextTrack(); break;
      default: break;
    }
    void el;
  }
  function onClick(e) {
    const t = e.target.closest('button');
    if (!t || t.disabled) return;
    const ctx = top();
    const root = ctx === 'game' ? $('#game') : $('#' + ctx);
    if (root && !root.contains(t)) return;              // ignore clicks on screens underneath
    if (t.dataset.act) { act(t.dataset.act, t); return; }
    if (t.dataset.deck) { selectDeck(t.dataset.deck); return; }
    if (t.dataset.back) { selectBack(t.dataset.back); return; }
    if (t.dataset.count) { setCount(Number(t.dataset.count)); return; }
    if (t.dataset.peek) { setPeek(t.dataset.peek); return; }
  }

  /* ================= title ================= */
  function samplePool() {
    const pool = [];
    decks.forEach((d) => d.samples.forEach((f) => pool.push({ d, f })));
    return pool;
  }
  function fillFanFace(card, used) {
    const pool = samplePool();
    const face = $('.fface', card); face.textContent = '';
    if (!pool.length) { face.style.background = 'linear-gradient(160deg,#fffdf7,#efe2c6)'; return; }
    let pick = U.pick(pool), tries = 0;
    while (used && used.has(pick.d.id + pick.f.key) && tries++ < 12) pick = U.pick(pool);
    if (used) used.add(pick.d.id + pick.f.key);
    card.dataset.deck = pick.d.id;
    face.style.background = pick.d.deck.faceBg;
    face.appendChild(U.art.faceNode(pick.d.deck, pick.f));
  }
  function buildFan() {
    const fan = $('#titleFan'); if (!fan) return;
    fan.textContent = '';
    const N = 5, used = new Set();
    const nb = U.art.backs().length;
    const firstBack = nb ? Math.floor(Math.random() * nb) : -1;
    for (let k = 0; k < N; k++) {
      const off = k - (N - 1) / 2;
      const card = document.createElement('div');
      card.className = 'fcard' + (k === 1 ? ' down' : '');
      card.style.setProperty('--rot', (off * 12) + 'deg');
      card.style.zIndex = String(10 - Math.abs(off));
      card.innerHTML = '<div class="fbob"><div class="fin"><div class="fface"></div><div class="fback"></div></div></div>';
      $('.fbob', card).style.setProperty('--delay', (-k * 0.9) + 's');
      fillFanFace(card, used);
      setFanBack(card, nb ? (firstBack + k) % nb : -1);
      fan.appendChild(card);
    }
  }
  function setFanBack(card, i) {
    const b = $('.fback', card); b.textContent = ''; b.classList.remove('back', 'css');
    const n = i >= 0 ? U.art.backNode(i) : null;
    if (n) b.appendChild(n); else b.classList.add('back', 'css');
  }
  function fanStep() {
    const cards = $$('#titleFan .fcard');
    if (!cards.length) return;
    const down = cards.filter((c) => c.classList.contains('down'));
    down.forEach((c) => { fillFanFace(c); c.classList.remove('down'); });
    const up = cards.filter((c) => !c.classList.contains('down') && down.indexOf(c) < 0);
    if (up.length) {
      const c = U.pick(up);
      const nb = U.art.backs().length;
      if (nb) setFanBack(c, Math.floor(Math.random() * nb));
      c.classList.add('down');
    }
  }
  function startTitle() {
    stopTitle();
    if (!$('#titleFan').children.length) buildFan();
    fanTimer = setInterval(fanStep, 2600);
  }
  function stopTitle() { clearInterval(fanTimer); fanTimer = 0; }

  /* ================= setup ================= */
  function buildSetup() {
    const g = $('#deckGrid'); g.textContent = '';
    if (!decks.length) {
      const p = document.createElement('p'); p.className = 'empty'; p.textContent = 'No card decks could be loaded. Please reload the page.'; g.appendChild(p);
    }
    decks.forEach((d) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'deckTile'; b.dataset.deck = d.id; b.setAttribute('role', 'radio');
      b.style.setProperty('--accent', d.deck.accent);
      const fan = document.createElement('span'); fan.className = 'fanMini';
      d.samples.forEach((f) => {
        const m = document.createElement('span'); m.className = 'mini';
        m.style.background = d.deck.faceBg;
        m.appendChild(U.art.faceNode(d.deck, f));
        fan.appendChild(m);
      });
      const txt = document.createElement('span'); txt.className = 'txt';
      const nm = document.createElement('b'); nm.textContent = d.deck.name;
      const bl = document.createElement('small'); bl.textContent = d.deck.blurb;
      txt.append(nm, bl);
      const ck = document.createElement('span'); ck.className = 'check'; ck.innerHTML = CHECK_SVG;
      b.append(fan, txt, ck);
      b.setAttribute('aria-label', d.deck.name + '. ' + d.deck.blurb);
      g.appendChild(b);
    });
    const chips = $('#countChips'); chips.textContent = '';
    PRESETS.forEach((n) => {
      const c = document.createElement('button'); c.type = 'button'; c.className = 'chip'; c.dataset.count = String(n); c.textContent = String(n);
      c.setAttribute('aria-label', n + ' cards');
      chips.appendChild(c);
    });
    const bg = $('#backGrid'); bg.textContent = '';
    const backs = U.art.backs();
    const rnd = document.createElement('button'); rnd.type = 'button'; rnd.className = 'backTile random'; rnd.dataset.back = 'random'; rnd.setAttribute('role', 'radio'); rnd.setAttribute('aria-label', 'Random back');
    const ri = document.createElement('span'); ri.className = 'bimg';
    const stackEl = document.createElement('span'); stackEl.className = 'stack';
    [0, 1, 2].forEach((k) => {
      const i = document.createElement('i');
      const n = backs.length ? U.art.backNode((k * 3 + 1) % backs.length) : null;
      if (n) i.appendChild(n); else i.className = 'back css';
      stackEl.appendChild(i);
    });
    ri.appendChild(stackEl); rnd.appendChild(ri);
    const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = 'Random'; rnd.appendChild(tag);
    bg.appendChild(rnd);
    backs.forEach((b, i) => {
      const t = document.createElement('button'); t.type = 'button'; t.className = 'backTile'; t.dataset.back = String(b.id || i); t.setAttribute('role', 'radio');
      t.setAttribute('aria-label', (b.name || 'Back ' + (i + 1)) + ' card back');
      t.title = b.name || '';
      const s = document.createElement('span'); s.className = 'bimg';
      const n = U.art.backNode(i); if (n) s.appendChild(n);
      t.appendChild(s); bg.appendChild(t);
    });
    let nameEl = $('#backName');
    if (!nameEl) { nameEl = document.createElement('p'); nameEl.id = 'backName'; nameEl.className = 'backName'; bg.after(nameEl); }
  }
  function backLabel() {
    if (S.back === 'random') return 'Random back';
    const b = U.art.backs().find((x, i) => String(x.id || i) === S.back);
    return b ? (b.name || 'Card back') : 'Random back';
  }
  function refreshSetup() {
    const d = curDeck();
    $$('#deckGrid .deckTile').forEach((t) => { const on = d && t.dataset.deck === d.id; t.classList.toggle('sel', !!on); t.setAttribute('aria-checked', on ? 'true' : 'false'); });
    const max = d ? d.max : 100;
    const before = S.count;
    S.count = FM.board.legalCount(S.count, max);
    const sl = $('#countSlider');
    sl.max = String(max); sl.value = String(S.count);
    sl.style.setProperty('--p', ((S.count - 10) / Math.max(2, max - 10)) * 100 + '%');
    $('#countNum').textContent = String(S.count);
    $('#countSub').textContent = 'cards · ' + S.count / 2 + ' pairs';
    $('[data-act="count-dec"]').disabled = S.count <= 10;
    $('[data-act="count-inc"]').disabled = S.count >= max;
    $$('#countChips .chip').forEach((c) => { const n = Number(c.dataset.count); c.disabled = n > max; c.classList.toggle('sel', n === S.count); });
    const note = $('#countNote');
    note.textContent = d && max < 100 ? d.deck.name + ' has ' + d.faces.length + ' pictures, so up to ' + max + ' cards.' : '';
    if (before !== S.count && before > max) toast('Up to ' + max + ' cards with ' + (d ? d.deck.name : 'this deck'));
    const backs = U.art.backs();
    if (S.back !== 'random' && !backs.some((b, i) => String(b.id || i) === S.back)) S.back = 'random';
    $$('#backGrid .backTile').forEach((t) => { const on = t.dataset.back === S.back; t.classList.toggle('sel', on); t.setAttribute('aria-checked', on ? 'true' : 'false'); });
    const bn = $('#backName'); if (bn) bn.textContent = backLabel();
    $('#setupSummary').textContent = d ? d.deck.name + ' · ' + S.count + ' cards · ' + backLabel() : 'No decks available';
    $('#startBtn').disabled = !d;
    if (focused && focused.disabled) { const items = focusables('setup'); setFocus(items.indexOf($('#countSlider')) >= 0 ? $('#countSlider') : items[0], { noScroll: true }); }
    save();
  }
  function selectDeck(id) {
    if (!deckInfo(id)) return;
    const changed = S.deck !== id;
    S.deck = id; U.sfx('ui', changed ? 'select' : 'move');
    refreshSetup();
  }
  function selectBack(id) { S.back = id; U.sfx('ui', 'select'); refreshSetup(); }
  function setCount(n) {
    const d = curDeck();
    const c = FM.board.legalCount(n, d ? d.max : 100);
    if (c !== S.count) U.sfx('ui', 'move');
    S.count = c; refreshSetup();
  }
  function startGame() {
    const d = curDeck();
    if (!d) { toast('No decks available'); return; }
    U.sfx('ui', 'select');
    FM.game.start({ deckId: d.id, count: S.count, back: S.back });
  }

  /* ================= pause / win ================= */
  function openPause() {
    if (screen !== 'game' || stack.length) return;
    if (FM.game.state() !== 'play') return;
    FM.game.pause();
    const g = FM.game.summary();
    $('#pauseInfo').textContent = g ? g.deckName + ' · ' + g.count + ' cards · ' + g.matched + '/' + g.pairs + ' pairs · ' + U.fmtTime(g.time) : '';
    $('#pauseHint').textContent = FM.input.mode === 'pad' ? 'Press B or Start to resume' : 'Press Esc or P to resume';
    U.sfx('ui', 'select');
    open('pause');
  }
  function resume() {
    if (stack.indexOf('pause') < 0) return;
    U.sfx('ui', 'back');
    close('pause');
    FM.game.resume();
  }
  function autoPause() {
    if (screen === 'game' && !stack.length && FM.game.state() === 'play') openPause();
  }
  function showWin(r) {
    const stars = $('#winStars'); stars.textContent = '';
    for (let k = 0; k < 3; k++) {
      const w = document.createElement('span');
      w.innerHTML = STAR_SVG.replace(/\$/g, String(k));
      const svg = w.firstChild;
      if (k >= r.stars) svg.classList.add('off');
      stars.appendChild(svg);
    }
    stars.setAttribute('aria-label', r.stars + ' of 3 stars');
    const titles = ['Nicely done!', 'Lovely work!', 'Brilliant!'];
    $('#winTitle').textContent = r.perfect ? 'Perfect memory!' : titles[r.stars - 1] || 'All pairs found!';
    $('#winSub').textContent = r.deckName + ' · ' + r.count + ' cards · all ' + r.pairs + ' pairs found';
    $('#winTime').textContent = U.fmtTime(r.time);
    $('#winMoves').textContent = String(r.moves);
    $('#winAcc').textContent = Math.round(r.accuracy * 100) + '%';
    $('#bestTime').classList.toggle('on', !!r.newBestTime);
    $('#bestMoves').classList.toggle('on', !!r.newBestMoves);
    $('#prevTime').textContent = r.prevTime ? (r.newBestTime ? 'was ' : 'best ') + U.fmtTime(r.prevTime) : 'first at ' + r.count + ' cards';
    $('#prevMoves').textContent = r.prevMoves ? (r.newBestMoves ? 'was ' : 'best ') + r.prevMoves : 'first at ' + r.count + ' cards';
    $('#accNote').textContent = r.pairs + ' of ' + r.moves + ' tries';
    $('.winPanel').style.setProperty('--accent', r.accent || '#f7c862');
    const w = $('#win');
    w.classList.remove('on'); void w.offsetWidth;          // restart star animations
    open('win');
    confetti.start([r.accent || '#f7c862', '#ffe39b', '#fff6e4', '#ff9d8a', '#8fdcc6', '#f7c862', '#b9a2ff']);
  }

  /* ================= confetti ================= */
  const confetti = (function () {
    let raf = 0, parts = [], cv = null, cx = null, t0 = 0, W = 0, H = 0, dpr = 1;
    function size() {
      cv = $('#confetti'); if (!cv) return false;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth || window.innerWidth; H = cv.clientHeight || window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cx = cv.getContext('2d'); if (!cx) return false;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return true;
    }
    function start(colors) {
      stop();
      if (!size()) return;
      const n = U.reducedMotion() ? 40 : Math.round(Math.min(220, 90 + W * H / 9000));
      const sc = Math.max(0.7, Math.min(1.3, Math.min(W, H) / 700));
      parts = [];
      for (let k = 0; k < n; k++) {
        const left = k % 2 === 0;
        const burst = k < n * 0.7;
        const ang = burst ? (left ? -Math.PI / 2 + 0.25 + Math.random() * 0.55 : -Math.PI / 2 - 0.25 - Math.random() * 0.55) : Math.PI / 2;
        const sp = burst ? (9 + Math.random() * 9) * Math.sqrt(H / 800 + 0.2) : 1 + Math.random() * 2;
        parts.push({
          x: burst ? (left ? W * 0.06 : W * 0.94) : Math.random() * W,
          y: burst ? H + 10 : -20 - Math.random() * H * 0.6,
          vx: Math.cos(ang) * sp + (burst ? 0 : (Math.random() - 0.5)), vy: Math.sin(ang) * sp,
          r: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.3, flip: Math.random() * Math.PI * 2, vf: 0.08 + Math.random() * 0.12,
          w: (6 + Math.random() * 6) * sc, h: (9 + Math.random() * 7) * sc, c: colors[k % colors.length], shape: Math.random() < 0.25 ? 1 : 0,
          delay: burst ? Math.random() * 260 : Math.random() * 900,
        });
      }
      t0 = performance.now();
      raf = requestAnimationFrame(loop);
    }
    function loop(t) {
      const el = t - t0;
      cx.clearRect(0, 0, W, H);
      let alive = 0;
      for (const p of parts) {
        if (el < p.delay) { alive++; continue; }
        p.vy += 0.22; p.vx *= 0.985; p.vy *= 0.985;
        if (p.vy > 3.2) p.vy = 3.2;
        p.x += p.vx + Math.sin((el + p.delay) / 300) * 0.6; p.y += p.vy; p.r += p.vr; p.flip += p.vf;
        if (p.y > H + 30 && p.vy > 0) continue;
        alive++;
        const fade = el > 4200 ? Math.max(0, 1 - (el - 4200) / 900) : 1;
        cx.save(); cx.globalAlpha = fade; cx.translate(p.x, p.y); cx.rotate(p.r); cx.scale(1, Math.cos(p.flip));
        cx.fillStyle = p.c;
        if (p.shape) { cx.beginPath(); cx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2); cx.fill(); }
        else cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        cx.restore();
      }
      if (alive && el < 5200) raf = requestAnimationFrame(loop); else stop();
    }
    function stop() { cancelAnimationFrame(raf); raf = 0; if (cx) cx.clearRect(0, 0, W, H); }
    return { start, stop };
  })();

  /* ================= settings / music ================= */
  function syncSettings() {
    const tg = $('#setMusic'); tg.setAttribute('aria-checked', S.musicOn ? 'true' : 'false');
    const mv = $('#setMusicVol'), sv = $('#setSfxVol');
    mv.value = String(Math.round(S.musicVol * 100)); sv.value = String(Math.round(S.sfxVol * 100));
    [mv, sv].forEach((s) => s.style.setProperty('--p', s.value + '%'));
    $$('#settings .seg button').forEach((b) => { const on = b.dataset.peek === S.peek; b.classList.toggle('sel', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
    updateTrackLabel();
    const mb = $('#musicBtn'); if (mb) { mb.classList.toggle('off', !S.musicOn); mb.setAttribute('aria-pressed', S.musicOn ? 'true' : 'false'); }
  }
  function updateTrackLabel() {
    const tr = U.tracks();
    let cur = -1; try { cur = U.music().current; } catch (e) { /* ignore */ }
    const nm = S.musicOn && cur >= 0 ? U.trackName(cur) : '';
    $('#trackName').textContent = !tr.length ? 'No music' : nm ? nm : 'Next track';
    $('#setNext').disabled = !tr.length;
  }
  function applyAudio() {
    U.sfx('setSfxVolume', S.sfxVol);
    U.mus('setVolume', S.musicVol);
  }
  function startMusic() {
    applyAudio();
    U.mus('setEnabled', !!S.musicOn);
    if (S.musicOn) U.mus('play');
  }
  function toggleMusic() {
    S.musicOn = !S.musicOn; save();
    U.mus('setEnabled', S.musicOn);
    if (S.musicOn) { U.mus('setVolume', S.musicVol); U.mus('play'); }
    U.sfx('ui', 'toggle');
    syncSettings();
    toast(S.musicOn ? '♪ Music on' : 'Music off', { kind: 'music' });
  }
  function nextTrack() {
    if (!S.musicOn) { S.musicOn = true; save(); U.mus('setEnabled', true); U.mus('setVolume', S.musicVol); U.mus('play'); }
    else U.mus('next');
    U.sfx('ui', 'select');
    syncSettings();
    setTimeout(updateTrackLabel, 60);
  }
  function setPeek(p) { if (PEEKS.indexOf(p) < 0) return; S.peek = p; save(); U.sfx('ui', 'toggle'); syncSettings(); }
  function onTrack(i) {
    const nm = U.trackName(i);
    updateTrackLabel();
    if (!nm) return;
    toast('♪ ' + nm, { kind: 'music' });
    const np = $('#nowPlaying');
    if (np) {
      np.textContent = '♪ ' + nm; np.classList.add('on');
      clearTimeout(nowTimer); nowTimer = setTimeout(() => np.classList.remove('on'), 5000);
    }
  }
  function hookMusic() {
    try {
      const m = U.music();
      if (m && typeof m === 'object' && Object.isExtensible(m)) m.onchange = onTrack;
    } catch (e) { /* ignore */ }
  }

  /* ================= HUD / toasts ================= */
  function hud(o) {
    if (o.deckName !== undefined && hudCache.deckName !== o.deckName) { $('#hudDeckName').textContent = o.deckName; hudCache.deckName = o.deckName; }
    if (o.accent !== undefined) $('#game').style.setProperty('--accent', o.accent);
    if (o.pairs !== undefined) {
      const t = o.pairs + '/' + o.total;
      if (hudCache.pairs !== t) { const b = $('#hudPairs'); b.textContent = t; if (hudCache.pairs !== undefined && o.pairs > 0) bump(b); hudCache.pairs = t; }
    }
    if (o.moves !== undefined && hudCache.moves !== o.moves) { $('#hudMoves').textContent = String(o.moves); hudCache.moves = o.moves; }
    if (o.time !== undefined) { const t = U.fmtTime(o.time); if (hudCache.time !== t) { $('#hudTime').textContent = t; hudCache.time = t; } }
  }
  function bump(b) { const s = b.parentElement; s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); }
  function hudReset() { hudCache = {}; }
  function toast(text, opt) {
    const box = $('#toasts'); if (!box) return;
    const t = document.createElement('div');
    t.className = 'toast' + (opt && opt.kind ? ' ' + opt.kind : '');
    t.textContent = text;
    box.appendChild(t);
    while (box.children.length > 3) box.firstChild.remove();
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('in')));
    setTimeout(() => { t.classList.remove('in'); t.classList.add('out'); setTimeout(() => t.remove(), 450); }, (opt && opt.ms) || 2300);
  }

  function backToArcade() {
    try { if (window.parent !== window && window.parent.ARCADE) { window.parent.ARCADE.exitGame(); return; } } catch (e) { /* cross-origin or missing */ }
    location.href = ARCADE_URL;
  }

  /* ================= boot ================= */
  function init() {
    const t0 = performance.now();
    loadSettings();
    gatherDecks();
    const t1 = performance.now();
    buildSetup();
    const t2 = performance.now();
    buildFan();
    FM.ui.bootTimes = { decks: Math.round(t1 - t0), setup: Math.round(t2 - t1), fan: Math.round(performance.now() - t2) };
    syncSettings();
    applyAudio();
    hookMusic();
    document.addEventListener('click', onClick);
    $('#countSlider').addEventListener('input', (e) => { const v = Number(e.target.value); if (v !== S.count) { S.count = FM.board.legalCount(v, curDeck() ? curDeck().max : 100); refreshSetup(); } });
    $('#setMusicVol').addEventListener('input', (e) => { S.musicVol = Number(e.target.value) / 100; U.mus('setVolume', S.musicVol); e.target.style.setProperty('--p', e.target.value + '%'); save(); });
    $('#setSfxVol').addEventListener('input', (e) => { S.sfxVol = Number(e.target.value) / 100; U.sfx('setSfxVolume', S.sfxVol); e.target.style.setProperty('--p', e.target.value + '%'); save(); });
    $('#setSfxVol').addEventListener('change', () => U.sfx('flip'));
    // mouse hover moves the menu focus silently; Tab focus is tracked too
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse' || FM.input.mode !== 'mouse') return;
      const el = e.target.closest && e.target.closest('button, input[type="range"]');
      if (el && el !== focused && focusables().indexOf(el) >= 0) setFocus(el, { noScroll: true });
    });
    document.addEventListener('focusin', (e) => {
      const el = e.target;
      if (el !== focused && focusables().indexOf(el) >= 0) setFocus(el, { noScroll: true });
    });
    FM.input.onMode((m) => { if ((m === 'key' || m === 'pad') && focused && document.activeElement !== focused) { try { focused.focus({ preventScroll: true }); } catch (e) { /* ignore */ } } });
    FM.input.onGesture((first) => { if (first) startMusic(); });
    window.addEventListener('blur', autoPause);
    document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });
    window.addEventListener('pagehide', autoPause);
  }

  /** Re-read FM.decks (e.g. a deck registered late) and rebuild the pickers. */
  function refreshDecks() { gatherDecks(); buildSetup(); buildFan(); if (screen === 'setup') { refreshSetup(); focusDefault('setup', true); } }

  FM.ui = {
    init, show, refreshDecks, open, close, closeAll, top, toast, hud, hudReset, showWin, openPause, resume, backToArcade, deckInfo,
    onAction,
    get screen() { return screen; },
    get settings() { return S; },
    get decks() { return decks; },
    peekMs() { return { instant: 300, quick: 600, relaxed: 1200 }[S.peek] || 600; },
    focusDefault, focusables,
  };
})();
