// Dev-only unit tests for js/board.js (deal + mandatory deal check + layout). Usage: node tools/test_board.mjs
// Loads util.js + board.js in a VM sandbox (no DOM). Exit code 1 on any failure.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ROOT = new URL('../', import.meta.url);
const ctx = { console, Math, JSON, Array, Object, String, Number, Map, Set, Error, Infinity, NaN };
ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
const load = (rel) => vm.runInContext(readFileSync(new URL(rel, ROOT), 'utf8'), ctx, { filename: rel });
load('js/util.js');
load('js/board.js');
const { board: B, util: U } = ctx.FM;

let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) pass++; else { fail++; console.log('FAIL', msg); } }
function throws(fn, msg) { let t = false; try { fn(); } catch (e) { t = true; } ok(t, msg + ' (expected a throw)'); }

const mkFaces = (n, tag = 'f') => Array.from({ length: n }, (_, i) => ({ key: tag + i, label: 'Face ' + i, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="${i % 40 + 5}" fill="#${(i * 99991 % 0xffffff).toString(16).padStart(6, '0')}"/><!--${tag}${i}--></svg>` }));
const faces60 = mkFaces(60);
const emojiFaces = Array.from({ length: 54 }, (_, i) => ({ key: 'e' + i, label: 'E' + i, emoji: String.fromCodePoint(0x1F600 + i) }));

// ---------- deal + validate for every legal count ----------
for (let count = 10; count <= 100; count += 2) {
  for (const seed of [1, 2, 3, 42, 1234567, 987654321]) {
    const d = B.deal(faces60, count, U.rng(seed));
    const v = B.validate(d.cards, count, faces60);
    ok(v.ok, `deal ${count} seed ${seed} validates: ${v.errors.join('; ')}`);
    ok(d.cards.length === count && d.pairs === count / 2, `deal ${count} seed ${seed} has ${count} cards / ${count / 2} pairs`);
    const tally = new Map();
    d.cards.forEach((c, i) => { tally.set(c.face.key, (tally.get(c.face.key) || 0) + 1); ok(c.i === i, `card index ${i}`); });
    ok([...tally.values()].every((n) => n === 2) && tally.size === count / 2, `deal ${count} seed ${seed}: every face exactly twice`);
  }
}
// deterministic with the same seed, different with another
{
  const a = B.deal(faces60, 40, U.rng(7)).cards.map((c) => c.face.key).join();
  const b = B.deal(faces60, 40, U.rng(7)).cards.map((c) => c.face.key).join();
  const c = B.deal(faces60, 40, U.rng(8)).cards.map((c) => c.face.key).join();
  ok(a === b, 'same seed -> same deal'); ok(a !== c, 'different seed -> different deal');
}
// emoji decks deal too
ok(B.validate(B.deal(emojiFaces, 100, U.rng(5)).cards, 100, emojiFaces).ok, 'emoji deck deals 100');
// deal refuses impossible requests
throws(() => B.deal(faces60, 11, U.rng(1)), 'deal odd count');
throws(() => B.deal(mkFaces(20), 50, U.rng(1)), 'deal with too few faces');
// duplicate keys / duplicate art in a deck are ignored by deal, and a deck with enough unique faces still deals
{
  const dup = faces60.concat([{ key: 'f3', label: 'dup key', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="9" height="9"/></svg>' }, { key: 'zz', label: 'dup art', svg: faces60[4].svg }]);
  ok(B.uniqueFaces(dup).length === 60, 'uniqueFaces drops duplicate keys and artwork');
  const d = B.deal(dup, 100, U.rng(3));
  ok(B.validate(d.cards, 100, dup).ok, 'deal from a deck with duplicates still validates');
}

// ---------- validate rejects broken deals ----------
const good = B.deal(faces60, 20, U.rng(99)).cards;
const clone = (cards) => cards.map((c) => ({ i: c.i, face: c.face }));
const bad = (cards, count, f, why) => { const v = B.validate(cards, count, f); ok(!v.ok && v.errors.length > 0, 'validate rejects: ' + why + ' -> ' + v.errors.join('; ')); };
ok(B.validate(good, 20, faces60).ok, 'good deal validates');
bad(good.slice(0, 19).map((c, i) => ({ i, face: c.face })), 19, faces60, 'odd count (19)');
bad(good, 21, faces60, 'odd requested count with 20 cards');
bad(good, 22, faces60, 'wrong total (20 cards, 22 requested)');
bad(good.slice(0, 18), 20, faces60, 'wrong total (18 cards, 20 requested)');
{ // a face appearing once: replace one card with a new face
  const c = clone(good); c[0] = { i: 0, face: faces60[59] === c[0].face ? faces60[58] : faces60[59] };
  if (c.some((x, i) => i && x.face.key === c[0].face.key)) c[0] = { i: 0, face: mkFaces(1, 'new')[0] };
  bad(c, 20, faces60.concat(mkFaces(1, 'new')), 'a face appearing once');
}
{ // a face appearing 3 times
  const c = clone(good); const k = c[0].face; const j = c.findIndex((x, i) => i > 0 && x.face.key !== k.key); c[j] = { i: j, face: k };
  bad(c, 20, faces60, 'a face appearing 3 times');
}
{ // two pairs sharing a face key (one pair's face replaced by another pair's face -> key appears 4 times)
  const c = clone(good); const k1 = c[0].face.key; const other = c.find((x) => x.face.key !== k1).face;
  c.forEach((x, i) => { if (x.face.key === other.key) c[i] = { i, face: c[0].face }; });
  bad(c, 20, faces60, 'two pairs sharing a face key');
}
{ // two pairs whose faces have different keys but identical artwork
  const twin = { key: 'twin', label: 'twin', svg: good[0].face.svg };
  const c = clone(good); const k2 = c.find((x) => x.face.key !== c[0].face.key).face.key;
  c.forEach((x, i) => { if (x.face.key === k2) c[i] = { i, face: twin }; });
  bad(c, 20, faces60.concat([twin]), 'two pairs with identical artwork');
}
{ // the two cards of a pair showing different artwork under the same key
  const c = clone(good); const k = c[0].face.key; const j = c.findIndex((x, i) => i > 0 && x.face.key === k);
  c[j] = { i: j, face: { key: k, label: 'imposter', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M0 0h9v9z"/></svg>' } };
  bad(c, 20, faces60, 'a pair with mismatched artwork');
}
bad(good, 20, mkFaces(9), 'too few faces in the deck (9 faces for 10 pairs)');
bad(good, 20, [], 'empty deck');
bad(good.map((c) => ({ i: c.i })), 20, faces60, 'cards without faces');
bad('nope', 20, faces60, 'cards not an array');
bad(clone(good).reverse(), 20, faces60, 'card indexes out of order');

// ---------- legalCount / maxCount ----------
ok(B.legalCount(11, 100) === 12 && B.legalCount(9, 100) === 10 && B.legalCount(101, 100) === 100 && B.legalCount(99, 100) === 100, 'legalCount snaps to even 10..100');
ok(B.legalCount(100, 60) === 60 && B.legalCount(59, 60) === 60, 'legalCount respects deck max');
ok(B.maxCount(mkFaces(30)) === 60 && B.maxCount(faces60) === 100, 'maxCount');

// ---------- layout ----------
const SIZES = [[375, 600], [360, 740], [844, 350], [1280, 720], [1920, 1000], [375, 667], [320, 500], [3840, 2000]];
function bruteBest(n, W, H) { // independent brute force: biggest whole-pixel width over every column count, same gap rule
  let best = 0;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    for (let cw = Math.floor(W / cols) + 1; cw > best; cw--) {
      const g = Math.max(3, Math.min(18, cw * 0.1));
      if (cols * cw + (cols - 1) * g <= W + 1e-9 && rows * Math.floor(cw * 4 / 3) + (rows - 1) * g <= H + 1e-9) { best = cw; break; }
    }
  }
  return best;
}
for (const n of [10, 20, 50, 72, 100]) {
  for (const [W, H] of SIZES) {
    const L = B.layout(n, W, H);
    const tag = `layout ${n} @ ${W}x${H}`;
    ok(L.positions.length === n, tag + ': one position per card');
    ok(L.cols * L.rows >= n && (L.rows - 1) * L.cols < n, tag + ': rows/cols consistent');
    ok(L.ch === Math.floor(L.cw * 4 / 3), tag + ': 3:4 cards');
    let inside = true, overlap = false;
    for (const p of L.positions) if (p.x < 0 || p.y < 0 || p.x + L.cw > W + 1e-6 || p.y + L.ch > H + 1e-6) inside = false;
    for (let a = 0; a < n && !overlap; a++) for (let b = a + 1; b < n; b++) {
      const p = L.positions[a], q = L.positions[b];
      if (p.x < q.x + L.cw && q.x < p.x + L.cw && p.y < q.y + L.ch && q.y < p.y + L.ch) { overlap = true; break; }
    }
    ok(inside, tag + ': all cards inside the box');
    ok(!overlap, tag + ': no overlaps');
    const bb = bruteBest(n, W, H);
    ok(L.cw >= bb, `${tag}: cards as large as possible (got ${L.cw}, brute force ${bb})`);
    // last partial row is centred
    const lastRow = L.positions.slice((L.rows - 1) * L.cols);
    const minX = Math.min(...lastRow.map((p) => p.x)), maxX = Math.max(...lastRow.map((p) => p.x)) + L.cw;
    ok(Math.abs((minX + maxX) / 2 - W / 2) <= 1.5, tag + ': last row centred');
    if (n === 100 && W === 375 && H === 600) console.log(`  info: 100 cards @ 375x600 -> ${L.cols}x${L.rows}, ${L.cw}x${L.ch}px, gap ${L.gap.toFixed(1)}`);
  }
}
// 100 cards on a 375x667 portrait phone (board area after the HUD) stay readable
{ const L = B.layout(100, 359, 599); ok(L.cw >= 30, `100 cards fit a 375x667 phone at a usable size (${L.cw}px)`); }
// maxCw cap is respected
{ const L = B.layout(10, 1920, 1000, { maxCw: 240 }); ok(L.cw === 240, 'maxCw cap respected'); }
// degenerate boxes do not throw
ok(B.layout(10, 0, 0).positions.length === 10, 'zero-size box does not throw');

// ---------- keyboard / controller navigation: every card reachable from every card ----------
// Board boxes = the #board size the game uses at common viewports (viewport minus HUD and padding).
const NAV_BOXES = [[1236, 698], [1880, 978], [359, 573], [374, 750], [758, 354], [300, 480], [3800, 1960], [1000, 1000]];
let navStates = 0;
for (const n of [10, 14, 30, 58, 100]) {
  for (const [W, H] of NAV_BOXES) {
    const L = B.layout(n, W, H, { maxCw: 300, minGap: 4, maxGap: 20, gapRatio: 0.1 });
    const tag = `nav ${n} @ ${W}x${H} (${L.cols}x${L.rows})`;
    const rows = B.rowsOf(L);
    ok(rows.length === L.rows && rows.flat().length === n, tag + ': rows found');
    const rowOf = new Map(); rows.forEach((r, k) => r.forEach((i) => rowOf.set(i, k)));
    const cx = (i) => L.positions[i].x + L.cw / 2;
    let stepsOk = true, rowsOk = true;
    // every single step goes to a neighbour: same row and next column for left/right, the adjacent row for up/down
    for (let i = 0; i < n; i++) {
      for (const dir of ['left', 'right', 'up', 'down']) {
        const r = B.navigate(L, i, dir, null);
        if (!r) continue;
        const dr = rowOf.get(r.i) - rowOf.get(i);
        if (dir === 'left' || dir === 'right') {
          if (dr !== 0 || Math.abs(Math.abs(cx(r.i) - cx(i)) - (L.cw + L.gap)) > 1.5 || (dir === 'right') !== (cx(r.i) > cx(i))) stepsOk = false;
        } else if (dr !== (dir === 'down' ? 1 : -1)) rowsOk = false;
      }
    }
    ok(stepsOk, tag + ': left/right move to the next card in the same row');
    ok(rowsOk, tag + ': up/down move to the adjacent row');
    // reachability over the full state space (card, remembered column), from every card
    let allReach = true, worst = null;
    for (let s = 0; s < n; s++) {
      const seen = new Set([s]), key = (i, x) => i + '|' + (x === null ? 'n' : Math.round(x));
      const vis = new Set([key(s, null)]); const q = [[s, null]];
      while (q.length) {
        const [i, x] = q.shift(); navStates++;
        for (const dir of ['left', 'right', 'up', 'down']) {
          const r = B.navigate(L, i, dir, x);
          if (!r) continue;
          seen.add(r.i);
          const k = key(r.i, r.x);
          if (!vis.has(k)) { vis.add(k); q.push([r.i, r.x]); }
        }
      }
      if (seen.size !== n) { allReach = false; worst = { from: s, reached: seen.size }; break; }
    }
    ok(allReach, tag + ': every card reachable from every card' + (worst ? ' ' + JSON.stringify(worst) : ''));
    // down then up (and up then down) returns to the same card, also across the centred last row
    let back = true;
    for (let i = 0; i < n; i++) for (const [d1, d2] of [['down', 'up'], ['up', 'down']]) {
      const a = B.navigate(L, i, d1, null); if (!a) continue;
      const b = B.navigate(L, a.i, d2, a.x); if (!b || b.i !== i) back = false;
    }
    ok(back, tag + ': down-then-up returns to the same card');
    // edges stop (no wrap): the first card of a row cannot go left, the top row cannot go up
    ok(B.navigate(L, rows[0][0], 'left', null) === null && B.navigate(L, rows[0][0], 'up', null) === null && B.navigate(L, rows[rows.length - 1].slice(-1)[0], 'right', null) === null, tag + ': edges stop');
    // the greedy steering used by tools/test_play.mjs reaches every card from every card in at most rows + cols presses
    let steerOk = true;
    for (let s = 0; s < n && steerOk; s++) for (let t = 0; t < n && steerOk; t++) {
      let cur = s, x = null, presses = 0;
      while (cur !== t && presses <= L.rows + L.cols + 2) {
        const dy = L.positions[t].y - L.positions[cur].y, dxx = cx(t) - cx(cur);
        const dir = Math.abs(dy) > L.ch / 2 ? (dy > 0 ? 'down' : 'up') : (dxx > 0 ? 'right' : 'left');
        const r = B.navigate(L, cur, dir, x); presses++;
        if (!r) break;
        cur = r.i; x = r.x;
      }
      if (cur !== t) { steerOk = false; console.log('  steer stuck', tag, s, '->', t, 'at', cur); }
    }
    ok(steerOk, tag + ': simple steering (rows first, then columns) reaches every card');
  }
}
// "most cards matched" changes nothing: navigation never looks at card state, so a matched card is a normal stop
ok(B.navigate.length === 4 && !/state|matched/.test(B.navigate.toString()), 'navigation ignores matched state (matched cards stay reachable)');
ok(B.navigate({ positions: [] }, 0, 'left') === null && B.navigate(null, 0, 'up') === null, 'navigate tolerates empty layouts');
console.log(`  info: navigation BFS visited ${navStates} (card, column) states`);

console.log(`${fail ? 'FAILED' : 'OK'}: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
