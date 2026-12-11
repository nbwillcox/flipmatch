/* FlipMatch - board math: deal (with the mandatory deal check), validate, layout. Pure functions, node-testable (tools/test_board.mjs). */
window.FM = window.FM || {};
(function () {
  'use strict';
  const MIN_CARDS = 10, MAX_CARDS = 100, MAX_TRIES = 10;

  function shuffle(arr, r) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  const artOf = (f) => (f && (typeof f.svg === 'string' ? 's:' + f.svg : typeof f.emoji === 'string' ? 'e:' + f.emoji : ''));

  /** Usable faces of a deck: valid key + art, first occurrence of each key and of each artwork only. */
  function uniqueFaces(faces) {
    const out = [], keys = new Set(), arts = new Set();
    if (!Array.isArray(faces)) return out;
    for (const f of faces) {
      if (!f || typeof f.key !== 'string' || !f.key) continue;
      const a = artOf(f);
      if (!a || a.length < 3) continue;
      if (keys.has(f.key) || arts.has(a)) continue;
      keys.add(f.key); arts.add(a); out.push(f);
    }
    return out;
  }
  /** Largest even card count (<= 100) a deck can deal. */
  function maxCount(faces) { return Math.min(MAX_CARDS, uniqueFaces(faces).length * 2); }
  /** Snap any number to a legal card count for a deck. */
  function legalCount(n, max) {
    const hi = Math.max(MIN_CARDS, Math.min(MAX_CARDS, max || MAX_CARDS));
    let c = Math.round(Number(n) || MIN_CARDS);
    c = Math.max(MIN_CARDS, Math.min(hi, c));
    if (c % 2) c = c + 1 <= hi ? c + 1 : c - 1;
    return c;
  }

  /**
   * The mandatory deal check. Returns { ok, errors: [] }.
   * count even and equal to the number of cards, every face key exactly twice (same artwork on both cards),
   * every pair a distinct face (no key or artwork shared between pairs), faces come from the deck, deck had enough faces.
   */
  function validate(cards, count, faces) {
    const errors = [];
    if (typeof count !== 'number' || !Number.isInteger(count) || count < 2) errors.push('card count must be a positive whole number (got ' + count + ')');
    else if (count % 2 !== 0) errors.push('card count must be even (got ' + count + ')');
    if (!Array.isArray(cards)) { errors.push('cards is not an array'); return { ok: false, errors }; }
    if (cards.length !== count) errors.push('dealt ' + cards.length + ' cards but ' + count + ' were requested');
    if (cards.length % 2 !== 0) errors.push('dealt an odd number of cards (' + cards.length + ')');

    const deck = Array.isArray(faces) ? faces : [];
    const deckKeys = new Set();
    deck.forEach((f) => { if (f && typeof f.key === 'string') deckKeys.add(f.key); });
    const distinct = uniqueFaces(deck).length;
    const pairsWanted = Math.floor((Number.isFinite(count) ? count : 0) / 2);
    if (distinct < pairsWanted) errors.push('deck has only ' + distinct + ' distinct faces but ' + pairsWanted + ' pairs were requested');

    const byKey = new Map();
    cards.forEach((c, idx) => {
      const f = c && c.face;
      const k = f && f.key;
      if (typeof k !== 'string' || !k) { errors.push('card ' + idx + ' has no face'); return; }
      if (!artOf(f)) errors.push('card ' + idx + ' face "' + k + '" has no artwork');
      if (deck.length && !deckKeys.has(k)) errors.push('card ' + idx + ' face "' + k + '" is not in the deck');
      if (c.i !== undefined && c.i !== idx) errors.push('card ' + idx + ' has index ' + c.i);
      let e = byKey.get(k);
      if (!e) byKey.set(k, (e = { n: 0, arts: new Set() }));
      e.n++; e.arts.add(artOf(f));
    });
    const artOwner = new Map();
    byKey.forEach((e, k) => {
      if (e.n === 1) errors.push('face "' + k + '" appears only once (it has no match)');
      else if (e.n > 2 && e.n % 2 === 0) errors.push('face "' + k + '" is shared by ' + e.n / 2 + ' pairs');
      else if (e.n !== 2) errors.push('face "' + k + '" appears ' + e.n + ' times');
      if (e.arts.size > 1) errors.push('the two "' + k + '" cards show different artwork');
      e.arts.forEach((a) => {
        if (artOwner.has(a) && artOwner.get(a) !== k) errors.push('faces "' + artOwner.get(a) + '" and "' + k + '" look identical');
        else artOwner.set(a, k);
      });
    });
    if (!errors.length && byKey.size * 2 !== cards.length) errors.push('expected ' + cards.length / 2 + ' distinct pairs, found ' + byKey.size);
    return { ok: errors.length === 0, errors };
  }

  /**
   * Deal `count` cards (count/2 distinct faces, two of each) from `faces`, shuffled with `rng`.
   * The deal check runs on every attempt; up to 10 attempts, then throws (err.errors holds the reasons).
   * Returns { cards: [{ i, face }], pairs, attempts }.
   */
  function deal(faces, count, rng) {
    const r = typeof rng === 'function' ? rng : Math.random;
    const pool = uniqueFaces(faces);
    let last = ['no attempt made'];
    for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
      const chosen = shuffle(pool.slice(), r).slice(0, Math.max(0, Math.floor(count / 2)));
      const cards = [];
      chosen.forEach((f) => { cards.push({ face: f }); cards.push({ face: f }); });
      shuffle(cards, r).forEach((c, i) => { c.i = i; });
      const v = validate(cards, count, faces);
      if (v.ok) return { cards, pairs: count / 2, attempts: attempt };
      last = v.errors;
    }
    const err = new Error('[FlipMatch] deal check failed after ' + MAX_TRIES + ' tries: ' + last.slice(0, 4).join('; '));
    err.errors = last;
    throw err;
  }

  /* ---------- layout ---------- */
  function gapFor(cw, o) { return Math.max(o.minGap, Math.min(o.maxGap, cw * o.gapRatio)); }
  function fits(cw, cols, rows, W, H, o) {
    const g = gapFor(cw, o);
    return cols * cw + (cols - 1) * g <= W + 1e-9 && rows * Math.floor(cw * o.aspect) + (rows - 1) * g <= H + 1e-9;
  }
  /** Largest whole-pixel card width that fits cols x rows in W x H. */
  function maxWidthFor(cols, rows, W, H, o) {
    let lo = 0, hi = Math.floor(Math.min(W / cols, H / (rows * o.aspect))) + 1;
    if (hi > o.maxCw) hi = Math.floor(o.maxCw) + 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (fits(mid, cols, rows, W, H, o)) lo = mid; else hi = mid; }
    return lo;
  }
  function opts(o) {
    o = o || {};
    return {
      aspect: o.aspect || 4 / 3,
      gapRatio: o.gapRatio !== undefined ? o.gapRatio : 0.1,
      minGap: o.minGap !== undefined ? o.minGap : 3,
      maxGap: o.maxGap !== undefined ? o.maxGap : 18,
      maxCw: o.maxCw || Infinity,
    };
  }
  /**
   * Best grid for n cards (aspect 3:4) inside W x H: the column count that gives the largest card.
   * Returns { n, cols, rows, cw, ch, gap, gridW, gridH, ox, oy, positions: [{ x, y }] } (positions = top-left corners, last partial row centred).
   */
  function layout(n, W, H, o) {
    o = opts(o);
    n = Math.max(0, Math.floor(n));
    W = Math.max(0, W); H = Math.max(0, H);
    let best = null;
    for (let cols = 1; cols <= Math.max(1, n); cols++) {
      const rows = Math.max(1, Math.ceil(n / cols));
      const cw = maxWidthFor(cols, rows, W, H, o);
      if (cw <= 0) continue;
      const empty = cols * rows - n;
      const gridAspect = cols / rows, boxAspect = W / Math.max(1, H);
      const shape = Math.abs(Math.log(gridAspect / boxAspect));
      if (!best || cw > best.cw || (cw === best.cw && (empty < best.empty || (empty === best.empty && shape < best.shape)))) best = { cols, rows, cw, empty, shape };
    }
    if (!best) best = { cols: Math.max(1, n), rows: 1, cw: 0, empty: 0 };
    const { cols, rows, cw } = best;
    const ch = Math.floor(cw * o.aspect);
    const gap = gapFor(cw, o);
    const gridW = cols * cw + (cols - 1) * gap, gridH = rows * ch + (rows - 1) * gap;
    const ox = Math.max(0, (W - gridW) / 2), oy = Math.max(0, (H - gridH) / 2);
    const positions = [];
    for (let k = 0; k < n; k++) {
      const r = Math.floor(k / cols), c = k % cols;
      const inRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
      const shift = ((cols - inRow) * (cw + gap)) / 2;
      positions.push({ x: Math.floor(ox + shift + c * (cw + gap)), y: Math.floor(oy + r * (ch + gap)) });
    }
    return { n, cols, rows, cw, ch, gap, gridW, gridH, ox, oy, positions };
  }

  /* ---------- keyboard / controller navigation on the table ---------- */
  /** Group card indexes into visual rows (by y), each row sorted left to right. */
  function rowsOf(L) {
    const pos = (L && L.positions) || [];
    const tol = Math.max(1, ((L && L.ch) || 0) / 2);
    const order = pos.map((p, i) => i).sort((a, b) => pos[a].y - pos[b].y || pos[a].x - pos[b].x);
    const rows = [];
    let cur = null, y0 = -Infinity;
    for (const i of order) {
      if (!cur || pos[i].y - y0 > tol) { cur = []; rows.push(cur); y0 = pos[i].y; }
      cur.push(i);
    }
    rows.forEach((r) => r.sort((a, b) => pos[a].x - pos[b].x));
    return rows;
  }
  /**
   * Move the highlight one card in a direction on layout L. Plain grid rules, so every card is reachable from every card:
   * left / right = the neighbour in the same row (stops at the row ends), up / down = the card in the next row whose centre is
   * nearest to `prefX` (the remembered column, so down-then-up returns to the same card even across the centred last row).
   * Matched cards are ordinary stops. Returns { i, x } (x = the column to remember) or null at the edge of the table.
   */
  function navigate(L, from, dir, prefX) {
    const pos = L && L.positions;
    if (!pos || !pos.length || !pos[from]) return null;
    const cx = (k) => pos[k].x + (L.cw || 0) / 2;
    const rows = rowsOf(L);
    let r = -1, c = -1;
    for (let k = 0; k < rows.length && r < 0; k++) { const j = rows[k].indexOf(from); if (j >= 0) { r = k; c = j; } }
    if (r < 0) return null;
    if (dir === 'left' || dir === 'right') {
      const j = c + (dir === 'right' ? 1 : -1);
      if (j < 0 || j >= rows[r].length) return null;
      const i = rows[r][j];
      return { i, x: cx(i) };
    }
    if (dir !== 'up' && dir !== 'down') return null;
    const tr = r + (dir === 'down' ? 1 : -1);
    if (tr < 0 || tr >= rows.length) return null;
    const want = typeof prefX === 'number' && Number.isFinite(prefX) ? prefX : cx(from);
    let best = -1, bd = Infinity;
    for (const k of rows[tr]) { const d = Math.abs(cx(k) - want); if (d < bd - 0.5) { bd = d; best = k; } }
    return best < 0 ? null : { i: best, x: want };
  }

  FM.board = { deal, validate, layout, navigate, rowsOf, uniqueFaces, maxCount, legalCount, MIN_CARDS, MAX_CARDS };
})();
