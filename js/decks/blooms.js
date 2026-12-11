/* FlipMatch - deck "Garden Blooms" (js/decks/blooms.js).
   Painterly flowers and garden plants, drawn entirely in code (100% original, no assets).
   build() is deterministic and returns >= 54 faces { key, label, svg } with viewBox 0 0 100 100. */
window.FM = window.FM || {};
(function () {
  'use strict';
  if (!window.FM.decks) return;

  /* ---------- numbers & colour ---------- */
  const n = (v) => Math.round(v * 10) / 10;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * t)); };
  const lt = (c, t) => mix(c, '#ffffff', t);
  const dk = (c, t) => mix(c, '#2a0e1e', t);
  const ink = (c) => mix(c, '#33101f', 0.58);
  const rad = (d) => d * Math.PI / 180;
  /* polar point, angle in degrees: 0 = up, clockwise (matches rotate()) */
  const pol = (cx, cy, r, deg) => [cx + Math.sin(rad(deg)) * r, cy - Math.cos(rad(deg)) * r];
  const bez = (p0, p1, p2, p3, t) => { const u = 1 - t; return [0, 1].map((i) => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i]); };
  const bezAng = (p0, p1, p2, p3, t) => { const a = bez(p0, p1, p2, p3, Math.max(0, t - 0.01)), b = bez(p0, p1, p2, p3, Math.min(1, t + 0.01)); return Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI; };

  /* ---------- tiny SVG builder ---------- */
  function Art() { this.defs = []; this.cache = {}; this.k = 0; }
  Art.prototype.memo = function (key, make) {
    let id = this.cache[key];
    if (!id) { id = 'g' + (this.k++).toString(36); this.cache[key] = id; this.defs.push(make(id)); }
    return id;
  };
  const stops = (s) => s.map((x) => `<stop offset="${x[0]}" stop-color="${x[1]}"${x[2] != null ? ` stop-opacity="${x[2]}"` : ''}/>`).join('');
  Art.prototype.lg = function (s, x1, y1, x2, y2) {
    const v = [x1 || 0, y1 || 0, x2 || 0, y2 == null ? 1 : y2];
    return 'url(#' + this.memo('L' + JSON.stringify(s) + v, (id) => `<linearGradient id="${id}" x1="${v[0]}" y1="${v[1]}" x2="${v[2]}" y2="${v[3]}">${stops(s)}</linearGradient>`) + ')';
  };
  Art.prototype.rg = function (s, cx, cy, r, fx, fy) {
    const v = [cx == null ? 0.5 : cx, cy == null ? 0.5 : cy, r == null ? 0.5 : r];
    v.push(fx == null ? v[0] : fx, fy == null ? v[1] : fy);
    return 'url(#' + this.memo('R' + JSON.stringify(s) + v, (id) => `<radialGradient id="${id}" cx="${v[0]}" cy="${v[1]}" r="${v[2]}" fx="${v[3]}" fy="${v[4]}">${stops(s)}</radialGradient>`) + ')';
  };
  Art.prototype.rgu = function (s, cx, cy, r) {
    return 'url(#' + this.memo('U' + JSON.stringify(s) + [cx, cy, r], (id) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}">${stops(s)}</radialGradient>`) + ')';
  };
  Art.prototype.sym = function (key, inner) { return this.memo('S' + key, (id) => `<g id="${id}">${inner}</g>`); };
  Art.prototype.svg = function (body) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" stroke-linecap="round" stroke-linejoin="round">' +
      (this.defs.length ? '<defs>' + this.defs.join('') + '</defs>' : '') + body + '</svg>';
  };

  const at2 = (fill, stroke, sw, ex) => ` fill="${fill || 'none'}"${stroke ? ` stroke="${stroke}" stroke-width="${sw == null ? 1.1 : sw}"` : ''}${ex ? ' ' + ex : ''}`;
  const P = (d, fill, stroke, sw, ex) => `<path d="${d}"${at2(fill, stroke, sw, ex)}/>`;
  const C = (cx, cy, r, fill, stroke, sw, ex) => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}"${at2(fill, stroke, sw, ex)}/>`;
  const E = (cx, cy, rx, ry, fill, stroke, sw, ex) => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}"${at2(fill, stroke, sw, ex)}/>`;
  const R = (x, y, w, h, r, fill, stroke, sw, ex) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}"${at2(fill, stroke, sw, ex)}/>`;
  const G = (tr, inner, ex) => `<g${tr ? ` transform="${tr}"` : ''}${ex ? ' ' + ex : ''}>${inner}</g>`;
  const U = (id, tr, ex) => `<use href="#${id}"${tr ? ` transform="${tr}"` : ''}${ex ? ' ' + ex : ''}/>`;
  const OP = (o) => `opacity="${o}"`;
  const tf = (x, y, ang, sc, r0) => `translate(${n(x)} ${n(y)})${ang ? ` rotate(${n(ang)})` : ''}${r0 ? ` translate(0 ${n(-r0)})` : ''}${sc && sc !== 1 ? ` scale(${sc})` : ''}`;
  const at = (id, x, y, ang, sc, r0) => U(id, tf(x, y, ang, sc, r0));
  function ring(id, cx, cy, k, r0, rot, sc) { let s = ''; for (let i = 0; i < k; i++) s += at(id, cx, cy, (rot || 0) + i * 360 / k, sc, r0); return s; }

  /* ---------- shapes ---------- */
  /* petal pointing up: base (0,0), tip (0,-L); W = control half-width */
  function pet(L, W, kind) {
    const a = (x, y) => `${n(x)} ${n(y)}`;
    switch (kind) {
      case 'round': return `M0 0C${a(W * .95, -L * .12)} ${a(W * 1.2, -L * .92)} 0 ${n(-L)}C${a(-W * 1.2, -L * .92)} ${a(-W * .95, -L * .12)} 0 0Z`;
      case 'strap': return `M0 0C${a(W * .75, -L * .06)} ${a(W * .8, -L * .97)} 0 ${n(-L)}C${a(-W * .8, -L * .97)} ${a(-W * .75, -L * .06)} 0 0Z`;
      case 'notch': return `M0 0C${a(W * .9, -L * .2)} ${a(W * 1.15, -L * .8)} ${a(W * .55, -L)}Q${a(W * .2, -L * 1.03)} 0 ${n(-L * .86)}Q${a(-W * .2, -L * 1.03)} ${a(-W * .55, -L)}C${a(-W * 1.15, -L * .8)} ${a(-W * .9, -L * .2)} 0 0Z`;
      default: return `M0 0C${a(W, -L * .22)} ${a(W * .8, -L * .66)} 0 ${n(-L)}C${a(-W * .8, -L * .66)} ${a(-W, -L * .22)} 0 0Z`; // point
    }
  }
  /* reusable painted petal symbol: gradient base->tip, soft vein, highlight stroke */
  function petal(a, L, W, kind, c, o) {
    o = o || {};
    const tip = o.tipC || lt(c, o.tip == null ? 0.38 : o.tip), base = o.baseC || dk(c, o.base == null ? 0.28 : o.base);
    const g = a.lg(o.stops || [[0, tip], [0.5, c], [1, base]]);
    let s = P(o.d || pet(L, W, kind), g, o.ink || ink(c), o.sw == null ? 1.1 : o.sw);
    if (o.vein !== false) s += P(`M0 ${n(-L * .1)}L0 ${n(-L * .72)}`, 0, o.veinC || lt(c, .5), o.vw || 0.8, OP(o.vop || 0.5));
    if (o.hl !== false) s += P(`M${n(-W * .38)} ${n(-L * .3)}Q${n(-W * .52)} ${n(-L * .6)} ${n(-W * .2)} ${n(-L * .86)}`, 0, '#fff', n(Math.max(0.8, W * 0.16)), OP(0.32));
    if (o.extra) s += o.extra;
    return a.sym(JSON.stringify([L, W, kind, c, o]), s);
  }
  /* scalloped closed outline around (cx,cy): k bumps of depth dep */
  function scallop(cx, cy, r, k, dep, rot, ry) {
    ry = ry || r; rot = rot || 0;
    const p = (rr, rry, deg) => `${n(cx + Math.sin(rad(deg)) * rr)} ${n(cy - Math.cos(rad(deg)) * rry)}`;
    let d = 'M' + p(r, ry, rot);
    for (let i = 1; i <= k; i++) d += 'Q' + p(r + dep, ry + dep * ry / r, rot + (i - 0.5) * 360 / k) + ' ' + p(r, ry, rot + i * 360 / k);
    return d + 'Z';
  }
  const GREEN = { d: '#2d6b3c', a: '#46954a', b: '#79bd5d', ink: '#234c35' };
  const DEEP = { d: '#1d4a30', a: '#2e6e45', b: '#4f9a5e', ink: '#163a26' };
  const SAGE = { d: '#4d6b55', a: '#6f907a', b: '#9dbba4', ink: '#3a5242' };
  const leafD = (L, W) => `M0 0C${n(W)} ${n(-L * .2)} ${n(W * .85)} ${n(-L * .7)} 0 ${n(-L)}C${n(-W * .85)} ${n(-L * .7)} ${n(-W)} ${n(-L * .2)} 0 0Z`;
  function leaf(a, x, y, L, W, ang, pal, o) {
    pal = pal || GREEN; o = o || {};
    const g = a.lg([[0, pal.d], [0.46, pal.a], [0.54, pal.b], [1, lt(pal.b, 0.3)]], 0, 0, 1, 0);
    let s = P(o.d || leafD(L, W), g, pal.ink, o.sw || 1.1);
    if (o.rib !== false) s += P(`M0 ${n(-L * .04)}Q${n(W * .1)} ${n(-L * .5)} 0 ${n(-L * .92)}`, 0, lt(pal.b, 0.45), 0.8, OP(0.75));
    return G(tf(x, y, ang), s);
  }
  function stem(d, w, col, k) {
    w = w || 3; col = col || '#5c9e4c'; k = k || '#2b5a36';
    return P(d, 0, k, n(w + 1.6)) + P(d, 0, col, w) + P(d, 0, lt(col, 0.45), n(w * 0.3), 'opacity=".55" transform="translate(-.5 0)"');
  }
  const hl = (x, y, rx, ry, ang, o) => E(x, y, rx, ry, '#fff', 0, 0, `opacity="${o || 0.35}"${ang ? ` transform="rotate(${ang} ${n(x)} ${n(y)})"` : ''}`);
  function seeds(cx, cy, R, N, rr, c1, c2) {
    let s = '';
    for (let i = 1; i <= N; i++) { const r = R * Math.sqrt(i / N), p = pol(cx, cy, r, i * 137.508); s += C(p[0], p[1], rr * (0.55 + 0.45 * r / R), i % 4 ? c1 : c2); }
    return s;
  }
  /* concave-scalloped spiky leaf (holly, thistle) pointing up */
  function spiky(L, W, k) {
    const pts = []; for (let i = 0; i < k; i++) { const t = (i + 0.7) / (k + 0.6); pts.push([W * Math.sin(Math.PI * Math.min(0.95, t * 0.9 + 0.08)), -L * t]); }
    let d = 'M0 0', pv = [0, 0];
    for (const p of pts) { d += `Q${n((pv[0] + p[0]) * 0.28)} ${n((pv[1] + p[1]) / 2)} ${n(p[0])} ${n(p[1])}`; pv = p; }
    d += `Q${n(pv[0] * 0.3)} ${n((pv[1] - L) / 2)} 0 ${n(-L)}`; pv = [0, -L];
    for (const p of pts.slice().reverse()) { d += `Q${n(-(pv[0] + p[0]) * 0.28)} ${n((pv[1] + p[1]) / 2)} ${n(-p[0])} ${n(p[1])}`; pv = [p[0], p[1]]; }
    return d + `Q${n(-pv[0] * 0.3)} ${n(pv[1] / 2)} 0 0Z`;
  }
  function bow(a, x, y, c, sc) {
    const k = ink(c), g = a.lg([[0, lt(c, 0.35)], [1, dk(c, 0.15)]]);
    return G(tf(x, y, 0, sc || 1),
      P('M-1 1L-7 15L-3.5 13.5L-2 16.5L1 2Z', g, k, 1) + P('M1 1L7 15L3.5 13.5L2 16.5L-1 2Z', g, k, 1) +
      P('M0 0C-6 -8 -15 -7 -14 -1C-13 5 -5 3 0 0Z', g, k, 1) + P('M0 0C6 -8 15 -7 14 -1C13 5 5 3 0 0Z', g, k, 1) +
      P('M-11 -3C-9 -5 -6 -4 -4 -2M11 -3C9 -5 6 -4 4 -2', 0, '#fff', 1, OP(0.45)) + E(0, 0, 3, 3.2, lt(c, 0.15), k, 1));
  }

  /* =====================================================================
     FACES
     ===================================================================== */
  const FACES = [];
  const face = (key, label, fn) => FACES.push({ key, label, fn });

  /* ---- tulip ---- */
  function tulip(a, c) {
    const k = ink(c);
    let s = stem('M50 95C49 83 51 70 50 55', 3.4);
    s += leaf(a, 48, 95, 46, 12, -26) + leaf(a, 52, 95, 38, 11, 28);
    s += P('M33 25C40 19 45 22 50 14C55 22 60 19 67 25C71 37 67 53 50 58C33 53 29 37 33 25Z', a.lg([[0, dk(c, 0.2)], [1, dk(c, 0.55)]]), k, 1.2);
    const side = a.lg([[0, lt(c, 0.35)], [0.45, c], [1, dk(c, 0.4)]]);
    s += P('M50 58C35 57 29 45 30 32C30 25 32 19 36 15C44 21 51 31 52 44C52 50 51 55 50 58Z', side, k, 1.2);
    s += P('M50 58C65 57 71 45 70 32C70 25 68 19 64 15C56 21 49 31 48 44C48 50 49 55 50 58Z', side, k, 1.2);
    s += P('M50 58C41 54 39 42 42 29C44 22 47 17 50 13C53 17 56 22 58 29C61 42 59 54 50 58Z', a.lg([[0, lt(c, 0.5)], [0.5, c], [1, dk(c, 0.3)]]), k, 1.2);
    s += P('M46.5 24C44.5 33 45 43 48 51', 0, '#fff', 2, OP(0.4)) + P('M35 22C33 30 34 40 38 47', 0, '#fff', 1.4, OP(0.25));
    return s;
  }
  face('tulip-red', 'Red tulip', (a) => tulip(a, '#ee3234'));
  face('tulip-violet', 'Violet tulip', (a) => tulip(a, '#8a4fd8'));

  /* ---- rose ---- */
  function rose(a, c, sh) {
    const d = (t) => mix(c, sh, t), k = mix(c, sh, 0.85), gw = a.lg([[0, lt(c, 0.3)], [1, d(0.4)]]);
    let s = stem('M50 95C50 86 49 76 50 64', 3);
    s += P('M49 87L44 85 49.3 83Z', '#4e8a3c', '#2b5a36', 0.8);
    s += leaf(a, 50, 85, 25, 9, -60) + leaf(a, 50, 75, 23, 8.5, 58);
    s += leaf(a, 50, 63, 11, 3.4, -128) + leaf(a, 50, 63, 11, 3.4, 128);
    let h = P('M27 37C25 21 38 12 50 13C62 12 75 21 73 37C71 51 62 60 50 60C38 60 29 51 27 37Z', a.rg([[0, c], [1, d(0.6)]], 0.5, 0.4, 0.65), k, 1.1);
    h += P('M37 33C36 23 43 18 50 18C57 18 64 23 63 33C59 39 41 39 37 33Z', a.lg([[0, lt(c, 0.3)], [1, d(0.3)]]), k, 1);
    h += P('M41 28.5C43 23.5 57 23.5 59 28.5C55 31.5 45 31.5 41 28.5Z', d(0.55));
    h += P('M50 23.5C55.5 23.5 57 28 53 29.5C49 31 45.5 27.5 48.8 26', 0, lt(c, 0.4), 1.3);
    h += P('M29 31C27 46 37 56 50 56C44 50 40 41 42 29C37 27 32 28 29 31Z', gw, k, 1.1);
    h += P('M71 31C73 46 63 56 50 56C56 50 60 41 58 29C63 27 68 28 71 31Z', gw, k, 1.1);
    h += P('M31 43C35 56 43 62 50 62C57 62 65 56 69 43C63 50 57 53 50 53C43 53 37 50 31 43Z', a.lg([[0, lt(c, 0.45)], [1, d(0.3)]]), k, 1.1);
    h += P('M33 35C33 43 37 49 43 52', 0, '#fff', 1.6, OP(0.35)) + P('M41 57.5C46 59.5 53 59.5 58 58', 0, '#fff', 1.4, OP(0.35));
    return s + G('translate(50 38) scale(1.14) translate(-50 -37)', h);
  }
  face('rose-red', 'Red rose', (a) => rose(a, '#c8102e', '#3a0614'));
  face('rose-yellow', 'Yellow rose', (a) => rose(a, '#ffc62a', '#a04a06'));

  /* ---- calla lily ---- */
  face('calla', 'Calla lily', (a) => {
    const k = '#5f6e48';
    let s = leaf(a, 47, 95, 54, 15, -32) + stem('M53 70C53 79 52 87 52 95', 3.6);
    let f = P('M44 16C55 12 66 10 77 7C74 13 70 18 66 21Z', a.lg([[0, '#ffffff'], [1, '#e9e5cc']]), k, 1.1);
    f += P('M28 24C29 40 44 54 48 72L55 72C57 54 71 40 72 24Z', a.lg([[0, '#ffffff'], [0.5, '#f4f2e4'], [0.8, '#cde0a2'], [1, '#78ac56']]), k, 1.2);
    f += E(50, 24, 22, 10, a.rg([[0, '#d6c98e'], [0.55, '#f3eed6'], [1, '#ffffff']], 0.5, 0.85, 0.75), k, 1.2);
    f += P('M47.5 32C46.5 25 49 17 53 14C55 17 54.5 25 52.5 32Z', a.lg([[0, '#ffe680'], [1, '#e8a91a']]), '#b07a12', 1);
    f += P('M31 28C38 33 48 35 59 33.5', 0, '#fff', 1.8, OP(0.7)) + P('M36 44C40 52 44 60 47 68', 0, '#fff', 1.6, OP(0.45));
    return s + G('translate(0 3) rotate(-10 50 50)', f);
  });

  /* ---- iris ---- */
  face('iris', 'Iris', (a) => {
    const st = '#8f7ae8', fa = '#5634bd', fk = ink(fa);
    let s = leaf(a, 46, 96, 46, 5.5, -14) + leaf(a, 54, 96, 40, 5.5, 16) + stem('M50 96C50 86 50 76 50 62', 3);
    const ps = petal(a, 31, 12, 'round', st, { tip: 0.3 });
    s += at(ps, 50, 44, -38, 0.82) + at(ps, 50, 44, 38, 0.82) + at(ps, 50, 44, 0);
    const gf = a.lg([[0, lt(fa, 0.25)], [1, dk(fa, 0.3)]]);
    s += P('M49 45C40 43 26 46 19 55C14 63 21 72 30 68C38 64 45 55 50 47Z', gf, fk, 1.2);
    s += P('M51 45C60 43 74 46 81 55C86 63 79 72 70 68C62 64 55 55 50 47Z', gf, fk, 1.2);
    s += P('M50 46C43 53 41 64 44 72C46 78 54 78 56 72C59 64 57 53 50 46Z', a.lg([[0, dk(fa, 0.2)], [0.5, fa], [1, lt(fa, 0.2)]]), fk, 1.2);
    const br = 'M45 49Q37 52 30 58M55 49Q63 52 70 58M50 52L50 66';
    s += P('M42 52Q34 57 27 64M58 52Q66 57 73 64M46 56L47 70M54 56L53 70', 0, lt(fa, 0.55), 0.8, OP(0.7));
    s += P(br, 0, '#fff', 5, OP(0.5)) + P(br, 0, '#ffbf2e', 2.6);
    return s;
  });

  /* ---- daffodil ---- */
  face('daffodil', 'Daffodil', (a) => {
    let s = leaf(a, 50, 96, 52, 6, -16) + leaf(a, 56, 96, 46, 6, 14) + stem('M52 96C52 84 51 72 49 60', 3);
    s += P('M47 62C44 58 45 54 49 53C51 56 51 59 49.5 63Z', '#d9c89a', '#9a8a5c', 0.9);
    const pe = petal(a, 27, 12.5, 'point', '#f9dc52', { tip: 0.5, base: 0.08 });
    s += ring(pe, 48, 37, 3, 0, 0) + ring(pe, 48, 37, 3, 0, 60, 0.95);
    s += C(48, 37, 15, '#000', 0, 0, OP(0.08));
    s += P(scallop(48, 37, 13, 12, 2.4), a.rg([[0, '#ffb43a'], [0.7, '#f89a1c'], [1, '#e7780f']]), '#b0570c', 1.1);
    s += C(48, 37, 8.5, a.rg([[0, '#c85508'], [1, '#f2901c']]), '#b0570c', 0.9);
    s += C(48, 37, 3, '#ffd75a', '#b07a12', 0.7) + hl(43, 30, 4, 2, -30, 0.45);
    return s;
  });

  /* ---- tiger lily ---- */
  face('tiger-lily', 'Tiger lily', (a) => {
    const c = '#f5761d', cx = 50, cy = 50, sp = '#6e1d10';
    const spots = C(-2, -12, 1.3, sp) + C(2.2, -17, 1.2, sp) + C(-1.6, -22, 1.1, sp) + C(2.4, -9, 1, sp) + C(-2.6, -28, 0.9, sp) + C(1.2, -26, 0.8, sp);
    const p1 = petal(a, 42, 13, 'point', c, { tipC: '#ef5810', baseC: '#ffc650', extra: spots });
    const p2 = petal(a, 38, 12, 'point', c, { tipC: '#f26a18', baseC: '#ffcf5a', extra: spots });
    let s = ring(p1, cx, cy, 3, 0, 0) + ring(p2, cx, cy, 3, 0, 60);
    let st = '', an = '';
    for (let i = 0; i < 6; i++) {
      const ang = 22 + i * 60 + (i % 2) * 14, p = pol(cx, cy, 25, ang);
      st += `M${cx} ${cy}L${n(p[0])} ${n(p[1])}`;
      an += E(p[0], p[1], 3.4, 1.4, '#7a3416', '#4a1a08', 0.6, `transform="rotate(${n(ang + 90)} ${n(p[0])} ${n(p[1])})"`);
    }
    const pp = pol(cx, cy, 22, 200);
    s += P(st, 0, '#a7d46e', 1.1) + an + P(`M${cx} ${cy}L${n(pp[0])} ${n(pp[1])}`, 0, '#b9e07e', 1.4) + C(pp[0], pp[1], 1.8, '#7fae4a');
    s += C(cx, cy, 5, a.rg([[0, '#d9f08a'], [1, '#7fae3a']]), '#5a7a2a', 0.7);
    return s;
  });

  /* ---- moth orchid ---- */
  face('orchid', 'Orchid', (a) => {
    const c = '#e05aa8', cx = 46, cy = 42;
    let s = leaf(a, 36, 92, 29, 11, -70, DEEP) + leaf(a, 36, 93, 25, 10, -104, DEEP);
    s += stem('M86 96C88 82 82 64 64 52', 2.2, '#7a9a52', '#40562c');
    s += stem('M84 74C88 70 90 66 90 62', 1.4, '#7a9a52', '#40562c') + P('M90 62C86 58 86 52 90 50C94 52 94 58 90 62Z', a.lg([[0, '#f4a8cf'], [1, '#a9c76a']]), '#5f7f3a', 1);
    const sep = petal(a, 28, 11, 'point', c, { tip: 0.5, base: 0.05 });
    const pt = petal(a, 30, 24, 'round', c, { tip: 0.6, base: 0.02, veinC: dk(c, 0.2), vop: 0.35 });
    s += at(sep, cx, cy, 0) + at(sep, cx, cy, 145) + at(sep, cx, cy, -145);
    s += at(pt, cx, cy, -74) + at(pt, cx, cy, 74);
    s += P('M39 46C35 44 33 49 36 52C38 54 41 53 42 50Z', '#f7d24a', '#b0571c', 0.8) + P('M53 46C57 44 59 49 56 52C54 54 51 53 50 50Z', '#f7d24a', '#b0571c', 0.8);
    s += P('M40 48C38 56 42 65 46 66C50 65 54 56 52 48C49 51 43 51 40 48Z', a.lg([[0, '#c4247a'], [1, '#7a1048']]), '#5c0c36', 1);
    s += P('M42.5 50C44 53 48 53 49.5 50', 0, '#ffd34a', 2) + P('M44 65Q42 69 38.5 69M48 65Q50 69 53.5 69', 0, '#7a1048', 1);
    s += E(cx, 44, 3, 3.6, '#fff4f9', '#a33a78', 0.8);
    return s;
  });

  /* ---- bird of paradise ---- */
  face('bird-of-paradise', 'Bird of paradise', (a) => {
    let s = leaf(a, 60, 96, 42, 9, 32) + stem('M42 96C42 84 40 72 38 63', 3.6);
    const o = petal(a, 40, 6.5, 'point', '#ff9a1a', { tipC: '#ffd84a', baseC: '#f2620e' });
    const b = petal(a, 33, 4.6, 'point', '#3d5fd8', { tipC: '#86a8ff', baseC: '#26389a' });
    s += at(o, 50, 57, -14) + at(o, 50, 57, 8) + at(b, 50, 57, 22) + at(o, 50, 57, 34, 0.92) + at(b, 52, 57, 48, 0.8);
    s += P('M16 64C28 55 55 51 92 55C72 61 50 66 33 68C24 69 18 67 16 64Z', a.lg([[0, '#74b874'], [0.55, '#3e7d55'], [1, '#7b3a64']]), '#24503a', 1.2);
    s += P('M26 62C40 57 60 55 80 56', 0, '#c9f0b0', 1.2, OP(0.6)) + P('M34 66C50 64 66 61 82 57', 0, '#d0607a', 1.2, OP(0.55));
    return s;
  });

  /* ---- king protea ---- */
  face('protea', 'King protea', (a) => {
    const c = '#d23a52';
    let s = stem('M50 96C50 91 50 87 50 80', 4) + leaf(a, 50, 95, 26, 9, -62, SAGE) + leaf(a, 50, 92, 24, 8.5, 62, SAGE);
    const back = petal(a, 46, 10, 'point', dk(c, 0.12), { tipC: '#f6d2d8', base: 0.35 });
    for (const t of [-66, -45, -23, 0, 23, 45, 66]) s += at(back, 50, 80, t);
    s += P('M31 47C31 27 69 27 69 47C64 52 36 52 31 47Z', a.rg([[0, '#fff6f3'], [0.7, '#f3cbd2'], [1, '#d88a9a']], 0.5, 0.6, 0.6), '#b05a72', 1);
    let fz = ''; for (let i = 0; i < 9; i++) { const x = 35 + i * 3.75; fz += `M${n(x)} 46Q${n(x + (i - 4) * 0.6)} 39 ${n(50 + (x - 50) * 0.7)} 32`; }
    s += P(fz, 0, '#ffffff', 1.1, OP(0.8)) + P(fz, 0, '#c86a84', 0.5, 'opacity=".5" transform="translate(1.4 0)"');
    const front = petal(a, 36, 9.5, 'point', c, { tipC: '#fbe6ea', base: 0.3 });
    for (const t of [-50, -18, 18, 50]) s += at(front, 50, 84, t);
    s += at(front, 50, 86, 0, 0.78);
    return s;
  });

  /* ---- foxglove ---- */
  face('foxglove', 'Foxglove', (a) => {
    const c = '#c8509e', k = ink(c);
    let s = leaf(a, 50, 96, 30, 12, -64) + leaf(a, 52, 96, 28, 11, 66);
    s += stem('M51 96C50 72 49 44 51 8', 2.6);
    s += E(51.5, 9, 2, 2.8, '#b5d08a', '#5a7a3a', 0.6) + E(53, 15, 2.4, 3.2, '#e0a8cc', k, 0.7) + E(49, 20, 2.8, 3.6, '#d98abd', k, 0.7);
    const sp = '#7d2058';
    const bell = a.sym('fg', P('M-3.5 0C-5 6 -8 13 -9.5 18C-10 21 -6 22 -4 20C-2 22 2 22 4 20C6 22 10 21 9.5 18C8 13 5 6 3.5 0Z', a.lg([[0, dk(c, 0.2)], [0.7, c], [1, lt(c, 0.3)]]), k, 1) +
      E(0, 18.5, 7.6, 2.5, '#fbe8f2', k, 0.8) + C(-2.5, 18.3, 0.9, sp) + C(1.6, 18.9, 0.9, sp) + C(-0.3, 17.6, 0.7, sp) + C(3.6, 17.9, 0.6, sp) +
      P('M-2 2C-3 7 -5 12 -6.5 16', 0, '#fff', 1.4, OP(0.35)));
    const rows = [[27, -1, 0.55], [33, 1, 0.63], [40, -1, 0.72], [47, 1, 0.8], [55, -1, 0.88], [63, 1, 0.96], [72, -1, 1.02], [80, 1, 1.08]];
    for (const r of rows) s += at(bell, 51 + r[1] * 1.5, r[0], r[1] * -40, r[2]);
    return s;
  });

  /* ---- lupine ---- */
  face('lupine', 'Lupine', (a) => {
    let s = stem('M50 96C50 92 50 88 50 82', 3);
    const pal = (cx, cy, sc) => { let r = ''; for (let i = 0; i < 7; i++) r += leaf(a, cx, cy, 15 * sc, 3.6 * sc, -150 + i * 50, GREEN, { rib: false }); return r + C(cx, cy, 1.6 * sc, '#2d6b3c'); };
    s += pal(30, 87, 1) + pal(71, 89, 0.9);
    s += P('M37 83C37 60 44 30 50 8C56 30 63 60 63 83Z', a.lg([[0, '#7f9ef0'], [1, '#1c2a86']]), '#1a2470', 1);
    for (let i = 12; i >= 0; i--) {
      const y = 80 - i * 5.8, hw = 12.5 * (1 - i / 14.5), t = i / 12;
      const cnt = Math.max(1, Math.round((hw * 2) / 7.5) + 1), col = mix('#2a4cd8', '#a9c6ff', t * t * 0.9 + t * 0.1);
      const fl = a.sym('lu' + i, E(0, 0, 4.8, 3.6, a.rg([[0, lt(col, 0.35)], [1, dk(col, 0.15)]], 0.45, 0.35, 0.6), dk(col, 0.45), 0.7) + E(0, 1.7, 2.4, 1.3, '#fff', 0, 0, OP(0.75)));
      for (let j = 0; j < cnt; j++) {
        const x = cnt === 1 ? 50 : 50 - hw + j * (2 * hw / (cnt - 1)), sc = 1 - t * 0.45;
        s += at(fl, x + (i % 2 ? 1.2 : -1.2), y + (j % 2) * 1.2, (x - 50) * 1.2, sc);
      }
    }
    return s;
  });

  /* ---- lavender ---- */
  face('lavender', 'Lavender', (a) => {
    let s = leaf(a, 48, 93, 30, 3.5, -32, SAGE) + leaf(a, 52, 93, 28, 3.5, 34, SAGE);
    const spikes = [[[50, 93], [42, 70], [30, 40], [24, 12]], [[50, 93], [50, 66], [50, 36], [51, 7]], [[50, 93], [58, 70], [70, 40], [77, 13]]];
    for (const p of spikes) s += stem(`M${p[0]}C${p[1]} ${p[2]} ${p[3]}`.replace(/,/g, ' '), 1.8, '#8aa877', '#4f6b45');
    const fl = a.sym('lv', E(-2.4, 0, 2.5, 3.4, a.rg([[0, '#c9b2f2'], [1, '#6f4fbf']], 0.4, 0.35, 0.6), '#4a3290', 0.55) +
      E(2.4, 0, 2.5, 3.4, a.rg([[0, '#b49ae8'], [1, '#5f40b0']], 0.4, 0.35, 0.6), '#4a3290', 0.55) + E(0, -1.4, 2.3, 3.2, a.rg([[0, '#d8c6fa'], [1, '#8463d0']], 0.4, 0.35, 0.6), '#4a3290', 0.55));
    for (const p of spikes) {
      for (let i = 9; i >= 0; i--) {
        const t = 1 - i * 0.052, q = bez(p[0], p[1], p[2], p[3], t);
        s += at(fl, q[0], q[1], bezAng(p[0], p[1], p[2], p[3], t), 1.08 - i * 0.045);
      }
    }
    s += bow(a, 50, 78, '#f2c64a', 1.05);
    return s;
  });

  /* ---- bluebells ---- */
  face('bluebells', 'Bluebells', (a) => {
    const c = '#4a6bd6', k = ink(c);
    let s = leaf(a, 34, 96, 46, 6.5, -20) + leaf(a, 39, 96, 40, 6, 10);
    const P0 = [38, 96], P1 = [35, 64], P2 = [46, 28], P3 = [78, 18];
    s += stem('M38 96C35 64 46 28 78 18', 2.4);
    const bell = a.sym('bb', P('M-4.6 0C-6 5 -6.6 10 -8 14.5C-8.6 16.6 -6 17.2 -5 15.6C-3.5 17.2 -1.5 17.2 0 15.6C1.5 17.2 3.5 17.2 5 15.6C6 17.2 8.6 16.6 8 14.5C6.6 10 6 5 4.6 0C2.5 -1.5 -2.5 -1.5 -4.6 0Z',
      a.lg([[0, dk(c, 0.25)], [0.65, c], [1, lt(c, 0.35)]]), k, 1) + P('M-2 1.5C-3 6 -4 10 -5 13', 0, '#fff', 1.4, OP(0.4)) + E(0, 15.4, 4.5, 1.2, dk(c, 0.45), 0, 0, OP(0.6)));
    const ts = [[0.4, 1.12], [0.52, 1.05], [0.63, 0.96], [0.74, 0.86], [0.84, 0.76], [0.93, 0.64]];
    for (const [t, sc] of ts) {
      const q = bez(P0, P1, P2, P3, t), hx = q[0] + 5 * sc, hy = q[1] + 4 * sc;
      s += P(`M${n(q[0])} ${n(q[1])}Q${n(q[0] + 5 * sc)} ${n(q[1] - 1)} ${n(hx)} ${n(hy)}`, 0, '#3f7a3a', 1.3);
      s += at(bell, hx, hy, -8, sc);
    }
    return s;
  });

  /* ---- lily of the valley ---- */
  face('lily-of-the-valley', 'Lily of the valley', (a) => {
    let s = leaf(a, 40, 96, 74, 19, -12, DEEP);
    const P0 = [54, 96], P1 = [56, 66], P2 = [62, 34], P3 = [88, 26];
    s += stem('M54 96C56 66 62 34 88 26', 2);
    const k = '#6a8462';
    const bell = a.sym('lv', P('M-5 0C-6.5 0 -7.5 5 -7.5 8.5C-6.5 10.5 -5 9.5 -4 10.5C-2.5 11.5 -1 10.5 0 11.2C1 10.5 2.5 11.5 4 10.5C5 9.5 6.5 10.5 7.5 8.5C7.5 5 6.5 0 5 0C3 -1.6 -3 -1.6 -5 0Z',
      a.rg([[0, '#ffffff'], [0.7, '#f4f6ea'], [1, '#cfdcc0']], 0.4, 0.3, 0.75), k, 1) + hl(-2.6, 3.5, 1.6, 2.6, 0, 0.8));
    const ts = [[0.42, 1.35], [0.53, 1.25], [0.64, 1.12], [0.74, 1], [0.84, 0.86], [0.93, 0.72]];
    for (const [t, sc] of ts) {
      const q = bez(P0, P1, P2, P3, t), hx = q[0] + 2 * sc, hy = q[1] + 6 * sc;
      s += P(`M${n(q[0])} ${n(q[1])}Q${n(q[0] + 3 * sc)} ${n(q[1] + 1)} ${n(hx)} ${n(hy)}`, 0, '#4f8a42', 1.1);
      s += at(bell, hx, hy, 0, sc);
    }
    return s;
  });

  /* ---- fuchsia ---- */
  face('fuchsia', 'Fuchsia', (a) => {
    const br = '#8a4a3a', bk = '#5a2a22';
    let s = stem('M42 4C46 12 49 18 50 28', 1.8, br, bk) + stem('M46 13C58 17 68 23 73 33', 1.4, br, bk);
    s += leaf(a, 45, 10, 18, 7, -96) + leaf(a, 47, 13, 15, 6, 84);
    s += P('M73 33C67 40 68 50 73 55C78 50 79 40 73 33Z', a.lg([[0, '#f0607f'], [1, '#b81a44']]), '#7a1030', 1) + P('M73 55L73 60', 0, '#7a1030', 1);
    s += P('M48 60L44.5 82M50 62L50 86M52 60L55.5 82M49 61L41 77M51 61L59 77', 0, '#f07aa0', 0.9);
    s += C(44.5, 82, 1.3, '#f6c0d4') + C(55.5, 82, 1.3, '#f6c0d4') + C(41, 77, 1.2, '#f6c0d4') + C(59, 77, 1.2, '#f6c0d4') + P('M50 86L50 91', 0, '#f07aa0', 1) + C(50, 91.5, 1.8, '#fff6f8', '#c05080', 0.6);
    s += P('M39 41C35 50 33 58 35 64C39 68 43 64 45.5 67C48 70.5 52 70.5 54.5 67C57 64 61 68 65 64C67 58 65 50 61 41Z', a.lg([[0, '#5a2690'], [1, '#a866e0']]), '#36125c', 1.1);
    s += P('M45 45C44 52 44 58 45.5 65M55 45C56 52 56 58 54.5 65', 0, '#c89af0', 1, OP(0.55));
    const sp = petal(a, 27, 6.8, 'point', '#e0335f', { tip: 0.3, base: 0.12 });
    s += P('M47 27L53 27 52.5 40 47.5 40Z', a.lg([[0, '#c82850'], [1, '#e8456c']], 0, 0, 1, 0), '#7a1030', 1);
    s += at(sp, 50, 40, -70) + at(sp, 50, 40, 70) + at(sp, 50, 40, -112, 0.9) + at(sp, 50, 40, 112, 0.9);
    return s;
  });

  /* ---- bleeding heart ---- */
  face('bleeding-heart', 'Bleeding heart', (a) => {
    const P0 = [12, 95], P1 = [8, 48], P2 = [52, 12], P3 = [92, 28];
    let s = leaf(a, 13, 95, 26, 8, 14) + leaf(a, 13, 95, 22, 7, 52) + leaf(a, 13, 95, 20, 7, -18);
    s += stem('M12 95C8 48 52 12 92 28', 2.2, '#6f9a4e', '#3c5a2c');
    const ht = a.sym('bh', P('M0 0C-2 -3 -9 -3 -10 3C-10.5 8 -5 11 0 15C5 11 10.5 8 10 3C9 -3 2 -3 0 0Z', a.lg([[0, '#ff8db2'], [0.6, '#f0508a'], [1, '#c8306a']]), '#8a1a48', 1) +
      P('M-6 1C-7.5 3 -7.5 6 -5.5 8', 0, '#fff', 1.4, OP(0.45)) + P('M-1.8 13C-2.2 16 -1 19.5 0 20.5C1 19.5 2.2 16 1.8 13Z', '#ffffff', '#a07a8a', 0.7));
    const ts = [[0.3, 1.35], [0.45, 1.2], [0.59, 1.05], [0.72, 0.9], [0.84, 0.75], [0.94, 0.6]];
    for (const [t, sc] of ts) {
      const q = bez(P0, P1, P2, P3, t);
      s += P(`M${n(q[0])} ${n(q[1])}Q${n(q[0] + 2)} ${n(q[1] + 2)} ${n(q[0] + 1)} ${n(q[1] + 5 * sc)}`, 0, '#6f9a4e', 1.1);
      s += at(ht, q[0] + 1, q[1] + 5 * sc, 0, sc);
    }
    return s;
  });

  /* ---- sweet pea ---- */
  face('sweet-pea', 'Sweet pea', (a) => {
    let s = stem('M52 96C50 80 46 66 42 52', 1.8) + stem('M52 96C55 86 62 80 66 72', 1.6);
    s += P('M53 84C61 84 65 78 61 75C58 73 56 77 59 78M45 70C37 70 33 64 37 61C40 59 42 63 39 64', 0, '#4f8a42', 1.3);
    s += leaf(a, 51, 88, 14, 5, -70) + leaf(a, 53, 82, 13, 4.5, 66);
    const bloom = (c, key) => {
      const k = ink(c), g = a.rg([[0, lt(c, 0.55)], [0.7, c], [1, dk(c, 0.12)]], 0.5, 0.9, 0.9);
      return a.sym('sp' + key, P('M-16 3C-20 -8 -11 -19 0 -19C11 -19 20 -8 16 3C12 0 8 -1.5 6 0C4 -2 -4 -2 -6 0C-8 -1.5 -12 0 -16 3Z', g, k, 1.1) +
        P('M-7 -15Q-5 -7 -3.5 -1M7 -15Q5 -7 3.5 -1M0 -17L0 -2', 0, dk(c, 0.2), 0.8, OP(0.45)) + P('M-12 -6C-10 -12 -6 -15 -2 -16', 0, '#fff', 1.6, OP(0.4)) +
        P('M0 3C-6 -3 -14 1 -13 8C-12 13 -4 13 0 9Z', a.lg([[0, lt(c, 0.25)], [1, dk(c, 0.15)]]), k, 1) +
        P('M0 3C6 -3 14 1 13 8C12 13 4 13 0 9Z', a.lg([[0, lt(c, 0.25)], [1, dk(c, 0.15)]]), k, 1) +
        P('M-3.5 8C-3.5 13.5 3.5 13.5 3.5 8C1.5 6.5 -1.5 6.5 -3.5 8Z', lt(c, 0.7), k, 0.9) + P('M-3 12L0 17L3 12Z', '#5f9a4c', '#2b5a36', 0.8));
    };
    s += at(bloom('#a77be0', 'b'), 68, 62, 14, 1.05) + at(bloom('#f27aa9', 'a'), 40, 38, -12, 1.3);
    return s;
  });

  /* ---- morning glory ---- */
  face('morning-glory', 'Morning glory', (a) => {
    const hd = 'M0 0C-5 -3 -13 0 -14 -9C-15 -18 -8 -26 0 -34C8 -26 15 -18 14 -9C13 0 5 -3 0 0Z';
    const lg = a.lg([[0, GREEN.d], [0.46, GREEN.a], [0.54, GREEN.b], [1, lt(GREEN.b, 0.3)]], 0, 0, 1, 0);
    const hleaf = (x, y, ang, sc) => G(tf(x, y, ang, sc), P(hd, lg, GREEN.ink, 1.1) + P('M0 -2L0 -30', 0, '#b8e09a', 0.8, OP(0.7)));
    let s = P('M28 97C24 84 32 76 44 74C56 72 66 78 72 84', 0, '#2b5a36', 3.2) + P('M28 97C24 84 32 76 44 74C56 72 66 78 72 84', 0, '#5c9e4c', 1.8);
    s += hleaf(28, 92, -52, 0.85) + hleaf(56, 76, 44, 0.75);
    s += P('M86 56C93 52 93 44 87 43C83 43 83 48 87 48', 0, '#4f8a42', 1.4);
    let rays = ''; for (let i = 0; i < 5; i++) { const p = pol(0, 0, 30, 36 + i * 72); rays += 'M0 0L' + n(p[0]) + ' ' + n(p[1]); }
    const bloom = a.sym('mg', P(scallop(0, 0, 30, 5, 3.6, 0), a.rg([[0, '#ffffff'], [0.2, '#f4f7ff'], [0.42, '#93b6f6'], [0.8, '#3f74e0'], [1, '#2a50b4']]), '#1f3c8a', 1.2) +
      P(rays, 0, '#ffffff', 3, OP(0.5)) + P(rays, 0, '#b070d8', 0.9, OP(0.55)) + C(0, 0, 6.5, a.rg([[0, '#fff0a0'], [1, '#ffffff']]), '#d8cfa8', 0.5) + C(0, 0, 2.4, '#f2cf5a') + hl(-14, -14, 6, 3, -45, 0.35));
    s += at(bloom, 78, 74, 20, 0.44) + at(bloom, 44, 40, 0, 0.93);
    return s;
  });
  /* ---- hibiscus ---- */
  face('hibiscus', 'Hibiscus', (a) => {
    const c = '#ffcf3a', cx = 46, cy = 52;
    let s = leaf(a, cx, cy, 46, 15, 150) + leaf(a, cx, cy, 42, 14, -142) + leaf(a, cx, cy, 40, 13, 62);
    const pd = 'M0 0C12 -4 22 -20 16 -32C12 -38 5 -37 0 -34C-5 -37 -12 -38 -16 -32C-22 -20 -12 -4 0 0Z';
    const g = a.lg([[0, '#fff0a0'], [0.45, c], [0.72, '#f7a524'], [0.86, '#d42a3a'], [1, '#8a0a24']]);
    const id = a.sym('hib', P(pd, g, '#a8600c', 1.1) + P('M0 -3L0 -28M-2 -4Q-7 -16 -10 -27M2 -4Q7 -16 10 -27', 0, '#e8901a', 0.7, OP(0.55)) + P('M-12 -28C-9 -33 -4 -34 -1 -32', 0, '#fff', 1.6, OP(0.35)));
    s += ring(id, cx, cy, 5, 0, 16);
    s += C(cx, cy, 6, a.rg([[0, '#5a0820'], [1, '#9a1838', 0]]));
    s += P(`M${cx} ${cy}C${cx + 6} ${cy - 8} ${cx + 14} ${cy - 18} ${cx + 23} ${cy - 29}`, 0, '#8a0a24', 3.6) + P(`M${cx} ${cy}C${cx + 6} ${cy - 8} ${cx + 14} ${cy - 18} ${cx + 23} ${cy - 29}`, 0, '#f04a4a', 2.2);
    let pol2 = ''; for (let i = 0; i < 9; i++) { const t = 0.55 + i * 0.045; pol2 += C(cx + 23 * t + ((i % 3) - 1) * 2.2, cy - 29 * t + ((i % 2) * 2 - 1) * 1.5, 1.3, '#ffe066', '#b06010', 0.4); }
    s += pol2 + C(cx + 24, cy - 31, 1.5, '#d81a3a') + C(cx + 26, cy - 29, 1.5, '#d81a3a') + C(cx + 22, cy - 32.5, 1.5, '#d81a3a');
    return s;
  });

  /* ---- poppy ---- */
  face('poppy', 'Poppy', (a) => {
    const c = '#e8361e', cx = 42, cy = 40;
    let s = stem('M62 96C62 84 57 70 48 56', 2.6, '#7aa060', '#3f5a32') + stem('M62 96C66 86 74 78 79 72', 2, '#7aa060', '#3f5a32');
    s += P('M79 72C85 73 88 80 85 86C81 89 76 86 75 80C74.5 76 76 73 79 72Z', a.lg([[0, '#a8c292'], [1, '#6f8f5a']]), '#3f5a32', 1) + P('M77 76L74 75M84 78L87 77M80 85L80 88M76 82L73 83', 0, '#3f5a32', 0.6);
    const pd = 'M0 0C14 -4 25 -18 21 -30C17 -38 6 -36 0 -32C-6 -36 -17 -38 -21 -30C-25 -18 -14 -4 0 0Z';
    const g = a.lg([[0, '#ff7046'], [0.55, c], [0.8, '#b81a12'], [0.88, '#1f0c0e'], [1, '#14080a']]);
    const id = a.sym('pop', P(pd, g, '#7a1410', 1.1) + P('M-8 -10Q-12 -20 -14 -29M8 -10Q12 -20 14 -29M0 -8L0 -26', 0, '#ff9070', 0.7, OP(0.5)) + P('M-16 -27C-12 -33 -6 -33 -2 -30', 0, '#fff', 1.8, OP(0.3)));
    s += at(id, cx, cy, -45) + at(id, cx, cy, 45) + at(id, cx, cy, 135, 0.95) + at(id, cx, cy, -135, 0.95);
    let st = ''; for (let i = 0; i < 20; i++) { const p = pol(cx, cy, 9, i * 18); st += C(p[0], p[1], 1.4, '#22141e'); }
    s += st + C(cx, cy, 6.5, a.rg([[0, '#b4c49a'], [1, '#5e7356']], 0.4, 0.35, 0.7), '#3c4a36', 0.8);
    let rays = ''; for (let i = 0; i < 8; i++) { const p = pol(cx, cy, 5.5, i * 45); rays += `M${cx} ${cy}L${n(p[0])} ${n(p[1])}`; }
    s += P(rays, 0, '#4a2a4a', 0.9);
    return s;
  });

  /* ---- anemone (white, dark eye) ---- */
  face('anemone', 'Anemone', (a) => {
    const cx = 50, cy = 45;
    let s = stem('M50 70C50 80 50 88 50 96', 2.6) + leaf(a, 50, 91, 20, 7, -52) + leaf(a, 50, 91, 20, 7, 52);
    const p = petal(a, 33, 22, 'round', '#ffffff', { tipC: '#ffffff', baseC: '#d4cae8', ink: '#857ca0', veinC: '#d9d2ea', vop: 0.8 });
    s += ring(p, cx, cy, 6, 0, 0);
    let st = ''; for (let i = 0; i < 28; i++) { const t = i * 12.86, p1 = pol(cx, cy, 9, t), p2 = pol(cx, cy, 14.5, t); st += `M${n(p1[0])} ${n(p1[1])}L${n(p2[0])} ${n(p2[1])}`; }
    s += P(st, 0, '#1e1830', 1);
    for (let i = 0; i < 28; i++) { const p2 = pol(cx, cy, 14.5, i * 12.86); s += C(p2[0], p2[1], 1.25, '#2a2240'); }
    s += C(cx, cy, 10, a.rg([[0, '#4a3a6a'], [1, '#110d1c']], 0.4, 0.35, 0.65), '#0a0812', 1);
    s += C(cx - 3, cy - 3, 1.2, '#6a5a8a') + C(cx + 1, cy - 4, 1, '#6a5a8a') + C(cx - 4, cy + 1, 1, '#6a5a8a');
    return s;
  });

  /* ---- daisy ---- */
  face('daisy', 'Daisy', (a) => {
    const p = petal(a, 27, 5.6, 'strap', '#ffffff', { tipC: '#ffffff', baseC: '#e6e2c4', ink: '#9e9b80', vein: false });
    let s = stem('M74 84C72 88 70 92 68 96', 2) + stem('M44 62C46 74 47 86 47 96', 2.6) + leaf(a, 47, 92, 22, 6, -56) + leaf(a, 47, 88, 18, 5, 50);
    s += ring(p, 76, 76, 18, 2.5, 5, 0.48) + C(76, 76, 4.5, a.rg([[0, '#ffe36a'], [1, '#e2a01a']], 0.4, 0.35, 0.7), '#a87010', 0.6);
    s += ring(p, 44, 40, 22, 5, 8.2, 0.9) + ring(p, 44, 40, 22, 5, 0);
    s += C(44, 40, 9.5, a.rg([[0, '#ffe36a'], [0.7, '#f4b51e'], [1, '#d88a10']], 0.4, 0.35, 0.7), '#a87010', 0.9) + seeds(44, 40, 8, 26, 0.8, '#c47a12', '#fff0a0');
    return s;
  });

  /* ---- sunflower ---- */
  face('sunflower', 'Sunflower', (a) => {
    const cx = 50, cy = 42;
    let s = stem('M50 70C50 80 50 88 50 96', 3.6) + leaf(a, 50, 86, 26, 12, -64) + leaf(a, 50, 90, 24, 11, 66);
    const p1 = petal(a, 22, 7, 'point', '#f2a516', { tip: 0.2, base: 0.25 });
    const p2 = petal(a, 21, 7.5, 'point', '#ffd02e', { tip: 0.4, base: 0.12 });
    s += ring(p1, cx, cy, 20, 13, 9) + ring(p2, cx, cy, 20, 13, 0);
    s += C(cx, cy, 16, a.rg([[0, '#7a4a20'], [0.7, '#4a2812'], [1, '#2e180a']]), '#24120a', 1.2);
    s += seeds(cx, cy, 14, 66, 1.15, '#2a1408', '#a2742e') + C(cx - 5, cy - 6, 6, '#fff', 0, 0, OP(0.08));
    return s;
  });

  /* ---- pansy ---- */
  face('pansy', 'Pansy', (a) => {
    const cx = 50, cy = 46;
    let s = leaf(a, cx, cy + 4, 42, 13, 142) + leaf(a, cx, cy + 4, 42, 13, -142);
    const top = petal(a, 32, 22, 'round', '#5a2e9c', { tip: 0.25, base: 0.2 });
    const side = petal(a, 27, 19, 'round', '#f3cd3a', { stops: [[0, '#7a52c8'], [0.35, '#e8c23a'], [1, '#f7d64a']], ink: '#6a4a1a' });
    const bot = petal(a, 32, 23, 'round', '#ffd43b', { stops: [[0, '#8a5ad0'], [0.2, '#f6cd36'], [1, '#ffe066']], ink: '#7a5a18' });
    s += at(top, cx, cy, -28) + at(top, cx, cy, 28) + at(side, cx, cy, -100) + at(side, cx, cy, 100) + at(bot, cx, cy, 180);
    s += C(cx, cy + 3, 15, a.rg([[0, '#2a1240', 0.95], [0.55, '#2a1240', 0.8], [1, '#2a1240', 0]]));
    let w = ''; for (const t of [140, 160, 180, 200, 220, 105, 255]) { const p = pol(cx, cy, t > 230 || t < 120 ? 13 : 17, t); w += `M${cx} ${cy}L${n(p[0])} ${n(p[1])}`; }
    s += P(w, 0, '#2a1240', 1.1);
    s += C(cx, cy, 3, '#fff3a6', '#8a6a1a', 0.6) + C(cx, cy + 0.6, 1.2, '#6fa83a');
    return s;
  });

  /* ---- plumeria ---- */
  face('plumeria', 'Plumeria', (a) => {
    let s = leaf(a, 60, 62, 40, 11, 120, DEEP) + leaf(a, 58, 64, 38, 10, 170, DEEP);
    const pd = 'M0 0C10 -3 17 -17 13 -27C10 -33 2 -34 -2 -29C-6 -23 -5 -10 0 0Z';
    const id = a.sym('plu', P(pd, a.lg([[0, '#ee5f8e'], [0.4, '#fbcfd9'], [0.78, '#ffe48a'], [1, '#ffc531']]), '#a8405e', 1.1) + P('M2 -4C5 -12 7 -20 6 -27', 0, '#fff', 1.8, OP(0.35)) + P('M0 -2C1 -10 2 -18 3 -24', 0, '#e8a020', 0.6, OP(0.4)));
    s += ring(id, 76, 74, 5, 0, 20, 0.62) + C(76, 74, 2.2, '#ffc531');
    s += ring(id, 44, 42, 5, 0, 0) + C(44, 42, 4, a.rg([[0, '#ffd23a'], [1, '#ffd23a', 0]]));
    return s;
  });

  /* ---- passionflower ---- */
  face('passionflower', 'Passionflower', (a) => {
    const cx = 50, cy = 50;
    const t1 = petal(a, 39, 9.5, 'strap', '#e4dcf6', { tipC: '#f6f0ff', baseC: '#a68ad8', ink: '#7a62b0', vein: false });
    let s = ring(t1, cx, cy, 5, 0, 36, 0.94) + ring(t1, cx, cy, 5, 0, 0);
    s += P(scallop(cx, cy, 25, 40, 1.8), '#7f6fe0', '#4a3a9a', 0.6);
    s += P(scallop(cx, cy, 19, 34, 1.5), '#ffffff', '#9a90c8', 0.5);
    s += P(scallop(cx, cy, 13.5, 28, 1.3), '#5a1f78', '#3a0f50', 0.6);
    let fl = ''; for (let i = 0; i < 40; i++) { const p1 = pol(cx, cy, 14, i * 9), p2 = pol(cx, cy, 25.5, i * 9 + 4); fl += `M${n(p1[0])} ${n(p1[1])}L${n(p2[0])} ${n(p2[1])}`; }
    s += P(fl, 0, '#4a3a9a', 0.5, OP(0.5));
    s += C(cx, cy, 5.5, a.rg([[0, '#c8e08a'], [1, '#7a9a40']]), '#4a6a24', 0.8);
    for (let i = 0; i < 5; i++) { const p = pol(cx, cy, 8.5, i * 72 + 36); s += E(p[0], p[1], 3.4, 1.6, '#e8d85a', '#8a7a20', 0.6, `transform="rotate(${n(i * 72 + 36 + 90)} ${n(p[0])} ${n(p[1])})"`); }
    s += P('M50 50L43 41M50 50L57 41M50 50L50 38', 0, '#6a4a2a', 1.5) + C(43, 41, 1.8, '#5a3a2a') + C(57, 41, 1.8, '#5a3a2a') + C(50, 38, 1.8, '#5a3a2a');
    return s;
  });

  /* ---- lotus ---- */
  face('lotus', 'Lotus', (a) => {
    let s = E(50, 84, 44, 10, a.rg([[0, '#7fc8c0', 0.9], [0.7, '#7fc8c0', 0.55], [1, '#7fc8c0', 0]]));
    s += E(24, 84, 17, 5, a.lg([[0, '#79b65e'], [1, '#3f7a40']]), '#2a5a34', 1);
    s += P('M14 90C26 86 38 92 50 89C62 92 74 86 88 90', 0, '#fff', 1.2, OP(0.65));
    const st = [[0, '#e04f86'], [0.42, '#f7a9c4'], [1, '#fff3f7']];
    const back = petal(a, 44, 13, 'point', '#f287ad', { stops: st, ink: '#b0386a' });
    const mid = petal(a, 38, 14, 'point', '#f287ad', { stops: st, ink: '#b0386a' });
    const front = petal(a, 30, 15, 'point', '#f287ad', { stops: st, ink: '#b0386a' });
    s += at(back, 50, 78, -16) + at(back, 50, 78, 16) + at(back, 50, 78, 0);
    s += E(50, 48, 7, 3, '#f6d24a', '#b0861a', 0.8);
    s += at(mid, 50, 79, -44) + at(mid, 50, 79, 44) + at(front, 50, 80, -74) + at(front, 50, 80, 74);
    s += at(mid, 50, 80, -18, 0.88) + at(mid, 50, 80, 18, 0.88) + at(front, 50, 81, 0, 0.9);
    return s;
  });

  /* ---- water lily ---- */
  face('water-lily', 'Water lily', (a) => {
    const pad = (cx, cy, rx, ry, gapAt, gap) => {
      const p = (t) => `${n(cx + Math.sin(rad(t)) * rx)} ${n(cy - Math.cos(rad(t)) * ry)}`;
      return `M${n(cx)} ${n(cy)}L${p(gapAt + gap / 2)}A${rx} ${ry} 0 1 1 ${p(gapAt - gap / 2)}Z`;
    };
    let s = E(50, 66, 46, 26, a.rg([[0, '#8fd0c8', 0.6], [1, '#8fd0c8', 0]]));
    s += P(pad(24, 32, 16, 9, 120, 30), a.rg([[0, '#8fcc6a'], [1, '#4a8a44']]), '#2f5f34', 1);
    s += P(pad(50, 64, 40, 24, 160, 26), a.rg([[0, '#9ad472'], [0.7, '#5ea24c'], [1, '#3f7a3c']], 0.45, 0.4, 0.6), '#2a5a30', 1.2);
    let v = ''; for (const t of [10, 50, 90, 220, 260, 300, 340]) { const p = pol(50, 64, 1, t); v += `M50 64L${n(50 + Math.sin(rad(t)) * 36)} ${n(64 - Math.cos(rad(t)) * 21)}`; }
    s += P(v, 0, '#c4ec9a', 0.9, OP(0.55));
    const pw = petal(a, 20, 7.5, 'point', '#ffffff', { tipC: '#ffd6e6', baseC: '#ffffff', ink: '#b08aa0', vein: false });
    s += G('translate(52 50) scale(1 .72)', ring(pw, 0, 0, 8, 0, 22.5) + ring(pw, 0, 0, 8, 0, 0, 0.82));
    s += E(52, 50, 6, 4.4, a.rg([[0, '#fff0a0'], [1, '#f0b020']]), '#b07a12', 0.8);
    return s;
  });

  /* ---- cherry blossom sprig ---- */
  face('cherry-blossom', 'Cherry blossom', (a) => {
    const br = '#6e4a38', bk = '#3e271c';
    let s = stem('M6 90C26 78 44 66 58 50C68 38 80 28 94 20', 4.4, br, bk) + stem('M40 68C38 58 32 50 24 44', 2.6, br, bk) + stem('M66 40C64 32 60 26 54 22', 2, br, bk);
    s += leaf(a, 16, 84, 13, 5, -30, { d: '#5a7a2a', a: '#7a9a3a', b: '#a8c45a', ink: '#3f5a24' });
    const pt = petal(a, 14, 9.5, 'notch', '#f9b9cc', { stops: [[0, '#fde8ef'], [0.6, '#f7b2c8'], [1, '#e2668f']], ink: '#c0587a', vein: false });
    let ctr = P('M0 0L0 -6M0 0L5 -3M0 0L4 4M0 0L-4 4M0 0L-5 -3M0 0L2.5 -5.5M0 0L-2.5 -5.5', 0, '#c03a66', 0.6);
    for (const t of [0, 72, 144, 216, 288, 36, 108, 180, 252, 324]) { const p = pol(0, 0, t % 72 ? 5.2 : 6, t); ctr += C(p[0], p[1], 0.8, '#ffd35a'); }
    const bl = a.sym('cb', ring(pt, 0, 0, 5, 0, 0) + C(0, 0, 2.6, '#d94f7a') + ctr);
    s += at(bl, 26, 42, 10, 1) + at(bl, 82, 26, -14, 0.85) + at(bl, 58, 50, 0, 1.2);
    s += E(52, 20, 3, 4, '#f48aaa', '#b0406a', 0.8, 'transform="rotate(-30 52 20)"') + E(94, 14, 2.4, 3.2, '#f48aaa', '#b0406a', 0.8, 'transform="rotate(30 94 14)"');
    return s;
  });

  /* ---- dahlia ---- */
  face('dahlia', 'Dahlia', (a) => {
    const cx = 50, cy = 50;
    const rings = [[40, 8.5, 16, 0, '#c42a78'], [33, 8, 16, 11.25, '#d4458c'], [26, 7.5, 14, 0, '#e2649e'], [19, 6.5, 12, 15, '#ee8cb8'], [12, 5.5, 10, 0, '#f6bdd4']];
    let s = '';
    for (const [L, W, k, rot, col] of rings) s += ring(petal(a, L, W, 'point', col, { tip: 0.32, base: 0.32, veinC: dk(col, 0.35), vop: 0.6, hl: false }), cx, cy, k, 0, rot);
    s += C(cx, cy, 4.5, a.rg([[0, '#f7d86a'], [1, '#e09a30']]), '#a86a10', 0.7);
    return s;
  });
  /* ---- marigold ---- */
  face('marigold', 'Marigold', (a) => {
    const cx = 50, cy = 43;
    const pin = (x, y, ang) => { let r = ''; for (let i = 0; i < 4; i++) r += leaf(a, 0, -i * 5 - 3, 7 - i, 2.4, -60, DEEP, { rib: false }) + leaf(a, 0, -i * 5 - 3, 7 - i, 2.4, 60, DEEP, { rib: false }); return G(tf(x, y, ang), P('M0 0L0 -22', 0, DEEP.a, 1.2) + r + leaf(a, 0, -21, 6, 2.2, 0, DEEP, { rib: false })); };
    let s = stem('M50 72C50 82 50 90 50 96', 3) + pin(50, 92, -58) + pin(50, 92, 58);
    s += P('M38 72C42 80 58 80 62 72C56 75 44 75 38 72Z', '#4f8a42', '#2b5a36', 1);
    const L = [[34, 18, 4, '#d84c12', 0], [28, 16, 3.6, '#ee7014', 10], [22, 14, 3.2, '#f8901c', 4], [15.5, 12, 2.8, '#ffad2a', 14], [9, 10, 2.2, '#ffc644', 0]];
    for (const [r, k, dep, col, rot] of L) {
      s += P(scallop(cx, cy, r, k, dep, rot), a.rg([[0, lt(col, 0.25)], [1, dk(col, 0.22)]], 0.5, 0.42, 0.55), ink(col), 1);
      let ru = ''; for (let i = 0; i < k; i++) { const q1 = pol(cx, cy, r - 1.5, rot + (i + 0.25) * 360 / k), q2 = pol(cx, cy, r - 1.5, rot + (i + 0.75) * 360 / k), qm = pol(cx, cy, r - 3.5, rot + (i + 0.5) * 360 / k); ru += `M${n(q1[0])} ${n(q1[1])}Q${n(qm[0])} ${n(qm[1])} ${n(q2[0])} ${n(q2[1])}`; }
      s += P(ru, 0, dk(col, 0.3), 0.7, OP(0.55));
    }
    s += hl(cx - 8, cy - 10, 6, 3, -40, 0.25);
    return s;
  });

  /* ---- gardenia ---- */
  face('gardenia', 'Gardenia', (a) => {
    const cx = 50, cy = 48;
    let s = leaf(a, cx, cy, 46, 15, 50, DEEP) + leaf(a, cx, cy, 44, 14, 140, DEEP) + leaf(a, cx, cy, 46, 15, 228, DEEP) + leaf(a, cx, cy, 42, 14, 315, DEEP);
    const o = { tipC: '#ffffff', baseC: '#ece2c2', ink: '#a89a6c', veinC: '#efe7cf', vop: 0.9 };
    const p = petal(a, 30, 19, 'round', '#fffdf3', o);
    s += ring(p, cx, cy, 6, 0, 0) + ring(p, cx, cy, 6, 0, 30, 0.72) + ring(p, cx, cy, 5, 0, 12, 0.46);
    s += C(cx, cy, 3.6, a.rg([[0, '#fff3c0'], [1, '#e8d488']]), '#b8a060', 0.6);
    return s;
  });

  /* ---- poinsettia ---- */
  face('poinsettia', 'Poinsettia', (a) => {
    const cx = 50, cy = 50;
    let s = ring(petal(a, 40, 12, 'point', '#2f7a44', { tip: 0.25, base: 0.3, ink: '#1a4a2a' }), cx, cy, 5, 0, 36);
    s += ring(petal(a, 36, 11, 'point', '#d81f2a', { tip: 0.25, base: 0.25 }), cx, cy, 7, 0, 0);
    s += ring(petal(a, 23, 8.5, 'point', '#ec3a36', { tip: 0.3, base: 0.2 }), cx, cy, 6, 0, 26);
    for (let i = 0; i < 7; i++) { const p = i ? pol(cx, cy, 4, i * 60) : [cx, cy]; s += C(p[0], p[1], 2.3, a.rg([[0, '#f2ec7a'], [1, '#9aa82a']]), '#b8202a', 0.8); }
    return s;
  });

  /* ---- hydrangea ---- */
  face('hydrangea', 'Hydrangea', (a) => {
    const cx = 50, cy = 41;
    let s = stem('M50 66C50 78 50 88 50 96', 3) + leaf(a, 50, 64, 36, 14, -132) + leaf(a, 50, 64, 36, 14, 132);
    s += C(cx, cy, 29, a.rg([[0, '#7fb6f2'], [1, '#24509e']], 0.4, 0.35, 0.7));
    const tones = ['#b0dcff', '#84bdf6', '#6a9cf0', '#8a9af0'];
    const flo = (i) => { const col = tones[i]; return a.sym('hy' + i, ring(petal(a, 7.4, 5.8, 'round', col, { vein: false, hl: false, sw: 0.7, tip: 0.45, base: 0.25 }), 0, 0, 4, 0, 45) + C(0, 0, 1.3, '#fbf3cc', dk(col, 0.4), 0.5)); };
    const pts = []; const N = 30;
    for (let i = 0; i < N; i++) { const r = 24 * Math.sqrt((i + 0.5) / N), p = pol(cx, cy, r, i * 137.508); pts.push([p[0], p[1], r, i]); }
    pts.sort((p, q) => q[2] - p[2]);
    for (const [x, y, r, i] of pts) { const tone = Math.max(0, Math.min(3, Math.floor(((x - cx) + (y - cy)) / 16 + 2))); s += at(flo(tone), x, y, i * 23, 1.18 - (r / 24) * 0.28); }
    return s;
  });

  /* ---- dandelion clock ---- */
  face('dandelion', 'Dandelion puff', (a) => {
    const cx = 50, cy = 38, Rr = 29;
    let s = stem('M50 96C51 82 49 66 50 50', 2.2, '#9cbf74', '#5a7a44');
    s += leaf(a, 50, 96, 28, 7, -42, GREEN, { d: spiky(28, 7, 5) }) + leaf(a, 50, 96, 24, 6, 46, GREEN, { d: spiky(24, 6, 4) });
    s += C(cx, cy, Rr, a.rg([[0, '#ffffff'], [0.5, '#eef3f8'], [1, '#aebdd0']], 0.4, 0.36, 0.72), '#7d8ba0', 0.9);
    let rays = '', tufts = '';
    for (let i = 0; i < 36; i++) {
      const t = i * 10 + (i % 2) * 4, p1 = pol(cx, cy, 4, t), p2 = pol(cx, cy, Rr - 3, t);
      rays += 'M' + n(p1[0]) + ' ' + n(p1[1]) + 'L' + n(p2[0]) + ' ' + n(p2[1]);
      tufts += C(p2[0], p2[1], 2.9, '#ffffff', '#76839a', 0.7);
    }
    s += P(rays, 0, '#8a93a4', 0.8) + tufts;
    const seed = (x, y, ang) => G(tf(x, y, ang), P('M0 0L0 -7', 0, '#968f74', 0.7) + E(0, 1.4, 0.9, 1.8, '#7a6a4a') + P('M0 -7L-3 -9.5M0 -7L3 -9.5M0 -7L0 -10.5M0 -7L-1.7 -10.2M0 -7L1.7 -10.2', 0, '#968f74', 0.7));
    s += seed(84, 24, 30) + seed(87, 40, 52) + seed(79, 15, 16);
    s += C(cx, cy, 4.4, a.rg([[0, '#c2b27a'], [1, '#6a5a2a']]), '#4a3a1a', 0.6);
    /* a fresh yellow bloom beside the clock: gives the face a colour anchor at small sizes */
    s += stem('M46 96C40 88 32 84 25 78', 2, '#9cbf74', '#5a7a44');
    const yp = petal(a, 13.5, 3, 'strap', '#ffcc1a', { tip: 0.4, base: 0.22, vein: false, hl: false, sw: 0.7 });
    s += ring(yp, 23, 73, 18, 0, 0) + ring(yp, 23, 73, 13, 0, 14, 0.66) + C(23, 73, 3.4, a.rg([[0, '#ffd84a'], [1, '#e08a10']]), '#a86a10', 0.6);
    return s;
  });
  /* ---- four-leaf clover ---- */
  face('clover', 'Four-leaf clover', (a) => {
    const cx = 48, cy = 42;
    let s = stem(`M${cx} ${cy}C52 60 58 80 64 95`, 2.6);
    const hd = 'M0 0C-5 -3 -17 -9 -17 -20C-17 -28 -6 -31 0 -23C6 -31 17 -28 17 -20C17 -9 5 -3 0 0Z';
    const id = a.sym('clv', P(hd, a.lg([[0, '#74c85e'], [1, '#2f8a3c']]), '#1f5a2c', 1.1) + P('M-9 -18L0 -11L9 -18', 0, '#d8f2c0', 2.2, OP(0.75)) + P('M0 -2L0 -21', 0, '#a8dc8a', 0.8, OP(0.7)) + P('M-12 -24C-10 -27 -6 -27 -4 -25', 0, '#fff', 1.4, OP(0.4)));
    s += ring(id, cx, cy, 4, 1, 45, 1.1);
    s += C(cx, cy, 2.2, '#2f7a3a') + C(cx + 12, cy - 14, 2.2, '#ffffff', '#8ac0a0', 0.5, OP(0.85)) + C(cx + 11.4, cy - 14.6, 0.7, '#fff');
    return s;
  });

  /* ---- potted succulent ---- */
  face('succulent', 'Potted succulent', (a) => {
    let s = E(50, 94, 24, 3, '#3a2010', 0, 0, OP(0.14));
    s += P('M30 69L34 92C34.5 95 65.5 95 66 92L70 69Z', a.lg([[0, '#b2552e'], [0.3, '#e88a5a'], [1, '#9a4422']], 0, 0, 1, 0), '#6a2a14', 1.1);
    s += R(26, 61, 48, 10, 2.5, a.lg([[0, '#c8653a'], [0.3, '#f2a074'], [1, '#a84a26']], 0, 0, 1, 0), '#6a2a14', 1.1);
    s += P('M29 64H71', 0, '#ffd2b0', 1, OP(0.5));
    const st = [[0, '#ea829e'], [0.22, '#b2d2c0'], [1, '#5c9686']];
    const o = petal(a, 26, 9.5, 'point', '#7fb3a6', { stops: st, ink: '#3e6a60' });
    s += G('translate(50 55) scale(1 .62)', ring(o, 0, 0, 11, 2, 0));
    s += G('translate(50 52) scale(1 .66)', ring(petal(a, 19, 8, 'point', '#7fb3a6', { stops: st, ink: '#3e6a60' }), 0, 0, 8, 1, 22));
    s += G('translate(50 49) scale(1 .7)', ring(petal(a, 11, 6, 'point', '#8fc0b0', { stops: [[0, '#e88aa4'], [0.3, '#c2e0cc'], [1, '#78b0a0']], ink: '#3e6a60' }), 0, 0, 6, 0, 8));
    return G('translate(50 95) scale(1.18) translate(-50 -95)', s);
  });

  /* ---- flowering barrel cactus ---- */
  face('cactus', 'Cactus flower', (a) => {
    let s = E(50, 94, 22, 3, '#1a2a3a', 0, 0, OP(0.14));
    s += P('M27 72H73L68.5 91C67.5 95 32.5 95 31.5 91Z', a.lg([[0, '#3a6aa8'], [0.35, '#7ab0e0'], [1, '#2f5a94']], 0, 0, 1, 0), '#1f3a64', 1.1);
    s += P('M29.5 80H70.5', 0, '#ffffff', 2, OP(0.55)) + P('M30.5 84H69.5', 0, '#ffffff', 0.8, OP(0.4));
    s += E(50, 54, 22, 21, a.rg([[0, '#7cc070'], [0.7, '#3f8a4c'], [1, '#2a643a']], 0.42, 0.38, 0.65), '#1d4a2a', 1.2);
    s += P('M50 33C45 44 45 64 50 75M40 35C34 46 34 63 40 73M60 35C66 46 66 63 60 73M32 41C28 49 28 60 32 67M68 41C72 49 72 60 68 67', 0, '#1d4a2a', 1, OP(0.55));
    let sp = ''; for (const x of [32, 40, 50, 60, 68]) for (const y of [44, 54, 64]) { const xx = x + (x - 50) * 0.1 * Math.cos((y - 54) / 12); sp += `M${n(xx - 1.5)} ${y - 1.5}L${n(xx + 1.5)} ${y + 1.5}M${n(xx + 1.5)} ${y - 1.5}L${n(xx - 1.5)} ${y + 1.5}`; }
    s += P(sp, 0, '#f4ecc8', 0.7);
    s += R(25, 68, 50, 6, 2, a.lg([[0, '#4a7ab8'], [0.3, '#9ac4ea'], [1, '#2f5a94']], 0, 0, 1, 0), '#1f3a64', 1.1);
    const fp = petal(a, 12, 5.5, 'point', '#f24f8f', { tip: 0.45, base: 0.2 });
    s += ring(fp, 60, 33, 9, 1, 10, 0.85) + C(60, 33, 2.6, '#ffd84a', '#b08010', 0.5);
    s += ring(fp, 42, 34, 10, 1.5, 0) + C(42, 34, 3, '#ffd84a', '#b08010', 0.5);
    return G('translate(50 95) scale(1.1) translate(-50 -95)', s);
  });

  /* ---- wrapped bouquet ---- */
  face('bouquet', 'Wildflower bouquet', (a) => {
    let s = P('M20 44C30 38 70 38 80 44L54 95H46Z', a.lg([[0, '#b8884e'], [1, '#8a6436']]), '#5a3e1e', 1.1);
    s += leaf(a, 36, 50, 30, 6, -50) + leaf(a, 64, 50, 30, 6, 48) + leaf(a, 50, 50, 32, 5, -8);
    s += P('M74 30L71 16M71 16L68 22M71 16L74 21', 0, '#5f9a4c', 1) + E(71, 14, 3, 5, a.lg([[0, '#b49aee'], [1, '#6a4ab8']]), '#4a3290', 0.8);
    for (const [x, y] of [[26, 30], [30, 24], [24, 36], [80, 36], [76, 42]]) s += C(x, y, 1.8, '#ffffff', '#a8a490', 0.5);
    s += P(scallop(36, 38, 11, 9, 2.2), a.rg([[0, '#ffc2d6'], [1, '#e2507e']], 0.45, 0.4, 0.6), '#a8285a', 1) + P(scallop(36, 38, 6, 6, 1.6, 20), a.rg([[0, '#ffd8e4'], [1, '#e86a92']]), '#a8285a', 0.8) + P('M34 37C35 35 38 35 38.5 37.5', 0, '#a8285a', 0.9);
    const dp = petal(a, 10, 3.4, 'strap', '#ffffff', { tipC: '#ffffff', baseC: '#f0e8b8', ink: '#a8a070', vein: false, hl: false, sw: 0.8 });
    s += ring(dp, 62, 32, 13, 2.5, 0) + C(62, 32, 3.6, a.rg([[0, '#ffe36a'], [1, '#e2a01a']]), '#a87010', 0.6);
    const bp = petal(a, 5.5, 4.2, 'round', '#5a8ef0', { vein: false, hl: false, sw: 0.6 });
    for (const [x, y] of [[50, 22], [46, 28], [55, 27]]) s += ring(bp, x, y, 5, 0, 0) + C(x, y, 1.1, '#ffe36a');
    s += P('M14 50C28 57 42 60 50 60C58 60 72 57 86 50L55 95H45Z', a.lg([[0, '#e8c48a'], [0.5, '#d6aa6c'], [1, '#b8884e']], 0, 0, 1, 0), '#7a5428', 1.1);
    s += P('M50 61L50 92M30 56L47 90M70 56L53 90', 0, '#fff4dc', 1, OP(0.45));
    s += bow(a, 50, 74, '#e0506e', 1);
    return s;
  });

  /* ---- thistle ---- */
  face('thistle', 'Thistle', (a) => {
    let s = leaf(a, 47, 95, 32, 10, -60, SAGE, { d: spiky(32, 10, 4) }) + leaf(a, 53, 95, 30, 9.5, 58, SAGE, { d: spiky(30, 9.5, 4) });
    s += stem('M50 96C50 88 50 82 50 74', 3.2, '#7aa07a', '#3f5f44');
    const K = 13; let d = 'M36 58', fl = '';
    for (let i = 0; i <= K; i++) {
      const ang = -33 + i * 66 / K, tip = pol(50, 62, i % 2 ? 41 : 48, ang), val = pol(50, 62, 34, ang + 33 / K);
      d += 'L' + n(tip[0]) + ' ' + n(tip[1]) + (i < K ? 'L' + n(val[0]) + ' ' + n(val[1]) : '');
      const b = pol(50, 62, 14, ang * 0.8); fl += 'M' + n(b[0]) + ' ' + n(b[1]) + 'L' + n(tip[0]) + ' ' + n(tip[1]);
    }
    s += P(d + 'L64 58Z', a.lg([[0, '#ff8ce4'], [0.45, '#d84ac2'], [1, '#7a2a92']]), '#5a1a6a', 1.1) + P(fl, 0, '#ffc6f2', 0.8, OP(0.7));
    let sp = ''; for (let i = 0; i < 13; i++) { const t = 95 + i * 14, p1 = pol(50, 64, 15.5, t), p2 = pol(50, 64, 20, t); sp += 'M' + n(p1[0]) + ' ' + n(p1[1]) + 'L' + n(p2[0]) + ' ' + n(p2[1]); }
    s += P(sp, 0, '#5a7a4a', 1.1);
    s += E(50, 64, 16, 13.5, a.rg([[0, '#b2d094'], [1, '#4a7a4a']], 0.4, 0.32, 0.7), '#2a4a2c', 1.1);
    let sc = ''; for (const [x, y] of [[43, 57], [50, 56.5], [57, 57], [39, 63], [46, 63], [54, 63], [61, 63], [43, 69.5], [50, 70.5], [57, 69.5]]) sc += 'M' + (x - 2.8) + ' ' + (y - 1.8) + 'L' + x + ' ' + (y + 1.6) + 'L' + (x + 2.8) + ' ' + (y - 1.8);
    s += P(sc, 0, '#2a4a2c', 0.9) + hl(44, 58, 4, 2, -30, 0.35);
    return s;
  });
  /* ---- magnolia ---- */
  face('magnolia', 'Magnolia', (a) => {
    const br = '#7a5a44', bk = '#4a3426';
    let s = stem('M14 96C26 84 38 76 48 70', 4.6, br, bk) + stem('M34 80C44 72 58 62 70 50', 2.4, br, bk);
    s += E(73, 45, 4.6, 8, a.lg([[0, '#c8c8a8'], [1, '#7a7a5a']]), '#5a5a3a', 0.9, 'transform="rotate(40 73 45)"') + P('M70 44C72 41 75 40 77 41', 0, '#fff', 1, OP(0.5));
    const st = [[0, '#fff7fb'], [0.3, '#f6cde2'], [0.68, '#c4479a'], [1, '#741a5c']];
    const pb = petal(a, 46, 13, 'round', '#d77ab0', { stops: st, ink: '#5a1446', vein: false });
    const pf = petal(a, 40, 14.5, 'round', '#d77ab0', { stops: st, ink: '#5a1446', vein: false });
    s += at(pb, 48, 70, -30) + at(pb, 48, 70, 30) + at(pb, 48, 70, 0);
    s += at(pf, 48, 71, -62, 0.8) + at(pf, 48, 72, -14) + at(pf, 48, 72, 16);
    return s;
  });

  /* ---- carnation ---- */
  face('carnation', 'Carnation', (a) => {
    const fr = (cx, cy, R, a0, a1, k, dep, seed) => {
      const p0 = pol(cx, cy, R, a0); let d = 'M' + cx + ' ' + cy + 'L' + n(p0[0]) + ' ' + n(p0[1]);
      for (let i = 1; i <= k; i++) {
        const t1 = a0 + (a1 - a0) * i / k, tm = a0 + (a1 - a0) * (i - 0.5) / k, jr = R + (((i * 7 + seed) % 5) - 2) * 0.9;
        const q = pol(cx, cy, jr + dep, tm), e = pol(cx, cy, i === k ? R : jr, t1);
        d += 'Q' + n(q[0]) + ' ' + n(q[1]) + ' ' + n(e[0]) + ' ' + n(e[1]);
      }
      return d + 'Z';
    };
    let s = stem('M50 96C50 84 50 74 50 62', 2.6, '#7fae78', '#3f6a44');
    s += leaf(a, 50, 88, 22, 3, -62, SAGE) + leaf(a, 50, 88, 22, 3, 62, SAGE) + leaf(a, 50, 76, 18, 2.6, -55, SAGE) + leaf(a, 50, 76, 18, 2.6, 55, SAGE);
    const L = [[35, 50, -84, 84, 15, 3.4, '#d82c5e', 1], [29, 52, -76, 76, 13, 3.2, '#ea4a76', 3], [22.5, 54, -68, 68, 11, 3, '#f56a8e', 2], [16, 56, -58, 58, 8, 2.8, '#fb8eaa', 4]];
    for (const [R, cy, a0, a1, k, dep, col, sd] of L) {
      s += P(fr(50, cy, R, a0, a1, k, dep, sd), a.rgu([[0, '#ffffff'], [0.6, '#fff0f3'], [0.8, '#f47a94'], [0.92, '#d42a50'], [1, '#b8163c']], 50, cy, R + dep), '#9a1436', 1);
      let fz = ''; for (let i = 0; i < k; i++) { const t = a0 + (a1 - a0) * (i + 0.5) / k, p1 = pol(50, cy, R - 0.5, t), p2 = pol(50, cy, R - 5, t + 3); fz += 'M' + n(p1[0]) + ' ' + n(p1[1]) + 'L' + n(p2[0]) + ' ' + n(p2[1]); }
      s += P(fz, 0, '#c0284c', 0.7, OP(0.6));
    }
    s += P('M42 52C42 60 45 66 50 68C55 66 58 60 58 52C54 55 46 55 42 52Z', a.lg([[0, '#9ac48a'], [1, '#5a8a52']]), '#2f5a36', 1) + P('M46 55L47 65M54 55L53 65', 0, '#c8e8b0', 0.8, OP(0.7));
    return s;
  });
  /* ---- peony (side view cup) ---- */
  face('peony', 'Coral peony', (a) => {
    const c = '#ff7a5a', k = ink(c);
    let s = leaf(a, 50, 64, 34, 11, -126, DEEP) + leaf(a, 50, 64, 34, 11, 126, DEEP) + stem('M50 70C50 80 50 88 50 96', 3);
    const guard = petal(a, 30, 22, 'round', c, { tip: 0.25, base: 0.3 });
    s += at(guard, 50, 64, -70) + at(guard, 50, 64, 70);
    s += P(scallop(50, 40, 24, 12, 2.6, 8, 21), a.rg([[0, '#ffc2a6'], [1, '#e2523a']], 0.5, 0.45, 0.6), k, 1);
    const ip = petal(a, 20, 14, 'round', '#ffa486', { tip: 0.5, base: 0.22, vein: false });
    const pts = [[50, 20, 0, 0.55], [42, 22, -22, 0.55], [58, 22, 22, 0.55], [35, 28, -38, 0.66], [45, 27, -10, 0.66], [55, 27, 10, 0.66], [65, 28, 38, 0.66], [31, 37, -52, 0.76], [41, 34, -20, 0.76], [59, 34, 20, 0.76], [69, 37, 52, 0.76], [50, 35, 0, 0.72]];
    for (const [x, y, ang, sc] of pts) s += at(ip, x, y + 14 * sc, ang, sc);
    s += at(guard, 50, 66, -38, 0.95) + at(guard, 50, 66, 38, 0.95) + at(guard, 50, 67, 0, 0.88);
    return s;
  });
  /* ---- allium ---- */
  face('allium', 'Allium', (a) => {
    const cx = 50, cy = 32;
    let s = leaf(a, 48, 96, 30, 6, -52) + leaf(a, 52, 96, 28, 6, 56) + stem('M50 96C50 78 51 62 50 50', 2.6);
    s += C(cx, cy, 24, a.rg([[0, '#b884e8'], [0.7, '#7a40b8'], [1, '#4a2280']], 0.42, 0.38, 0.62), '#3a1a6a', 1);
    let st6 = ''; for (let i = 0; i < 6; i++) { const p = pol(0, 0, 3.4, i * 60); st6 += `M0 0L${n(p[0])} ${n(p[1])}`; }
    const star = a.sym('al', P(st6, 0, '#e8d4ff', 1.1) + C(0, 0, 0.9, '#fff6c8'));
    const N = 46;
    for (let i = 0; i < N; i++) { const r = 22 * Math.sqrt((i + 0.5) / N), p = pol(cx, cy, r, i * 137.508); s += at(star, p[0], p[1], i * 17, 1.15 - (r / 22) * 0.45); }
    s += hl(cx - 9, cy - 10, 7, 4, -40, 0.18);
    return s;
  });

  /* ---- mimosa ---- */
  face('mimosa', 'Mimosa', (a) => {
    let s = stem('M12 94C28 72 48 56 88 30', 2.4, '#7a7a4a', '#4a4a2a');
    const pinna = (x, y, ang, L) => { let r = P(`M0 0L0 ${-L}`, 0, '#6f8a5a', 0.9); for (let i = 1; i < L / 3; i++) r += E(-2.2, -i * 3, 2.4, 1.1, '#9ab88a', '#5a7a4a', 0.4) + E(2.2, -i * 3, 2.4, 1.1, '#9ab88a', '#5a7a4a', 0.4); return G(tf(x, y, ang), r); };
    s += pinna(28, 74, 150, 22) + pinna(44, 62, 160, 20) + pinna(22, 82, -110, 18) + pinna(70, 42, 140, 18);
    const ball = a.sym('mb', P(scallop(0, 0, 5.6, 14, 1.3), a.rg([[0, '#fff6a0'], [0.6, '#ffd82a'], [1, '#e8a810']], 0.4, 0.35, 0.65), '#b08010', 0.7) + C(-1.6, -1.8, 1.5, '#fff', 0, 0, OP(0.6)));
    for (const [x, y, bx, by, sc] of [[38, 44, 44, 58, 1.15], [52, 32, 56, 50, 1.1], [30, 54, 34, 66, 1], [64, 46, 64, 44, 1], [72, 22, 70, 38, 1.05], [46, 20, 52, 34, 0.9], [84, 18, 82, 32, 0.9], [60, 18, 62, 36, 0.85]]) {
      s += P(`M${bx} ${by}L${x} ${y}`, 0, '#7a7a4a', 0.9) + at(ball, x, y, 0, sc);
    }
    return s;
  });

  /* ---- fern frond & fiddlehead ---- */
  face('fern', 'Fern frond', (a) => {
    const P0 = [30, 95], P1 = [34, 60], P2 = [48, 28], P3 = [78, 12];
    let s = stem('M30 95C34 60 48 28 78 12', 2.6, '#4f8a3c', '#2a5a24');
    const pal = { d: '#3f8a3a', a: '#5aa648', b: '#8acc64', ink: '#25552a' };
    for (let i = 0; i < 13; i++) {
      const t = 0.14 + i * 0.065, q = bez(P0, P1, P2, P3, t), ang = bezAng(P0, P1, P2, P3, t), L = 21 * (1 - t * 0.72);
      s += leaf(a, q[0], q[1], L, L * 0.3, ang - 60, pal, { rib: false }) + leaf(a, q[0], q[1], L, L * 0.3, ang + 60, pal, { rib: false });
    }
    s += stem('M70 95C70 82 72 70 80 66C88 62 92 70 88 75C85 79 79 77 80 72C81 69 85 70 84 73', 3.2, '#7cb84e', '#3f6a24');
    return s;
  });

  /* ---- holly ---- */
  face('holly', 'Holly sprig', (a) => {
    const cx = 50, cy = 50, pal = { d: '#1f5a30', a: '#2e7a42', b: '#4f9a5a', ink: '#143a20' };
    let s = leaf(a, cx, cy, 40, 13, -50, pal, { d: spiky(40, 13, 5) }) + leaf(a, cx, cy, 40, 13, 56, pal, { d: spiky(40, 13, 5) }) + leaf(a, cx, cy, 36, 12, 182, pal, { d: spiky(36, 12, 4) });
    for (const [x, y, r] of [[45, 50, 6.5], [56, 48, 6], [51, 58, 6.2], [42, 59, 5]]) s += C(x, y, r, a.rg([[0, '#ff6a5a'], [0.6, '#d8202a'], [1, '#8a0a16']], 0.38, 0.32, 0.7), '#5a0810', 1) + C(x - r * 0.35, y - r * 0.38, r * 0.28, '#fff', 0, 0, OP(0.75)) + C(x + r * 0.3, y + r * 0.45, 0.7, '#3a0a10');
    return G('translate(51 54) scale(1.24) translate(-51 -54)', s);
  });

  /* ---- nasturtium ---- */
  face('nasturtium', 'Nasturtium', (a) => {
    const rl = (cx, cy, r) => { let v = ''; for (let i = 0; i < 9; i++) { const p = pol(cx + 1, cy + 1, r - 1.5, i * 40); v += `M${cx + 1} ${cy + 1}L${n(p[0])} ${n(p[1])}`; } return C(cx, cy, r, a.rg([[0, '#9ad66e'], [1, '#4a9a44']], 0.45, 0.4, 0.6), '#2a6a30', 1.1) + P(v, 0, '#d4f2b0', 0.8, OP(0.7)); };
    let s = P('M30 64C32 76 40 86 44 96M70 74C66 82 58 88 52 96M56 50C54 70 52 84 50 96', 0, '#7cb050', 1.8) + rl(28, 64, 19) + rl(72, 74, 15);
    const c = '#f7781a';
    s += P('M70 28C78 20 86 14 90 10C88 16 82 24 74 32Z', a.lg([[0, '#ffc04a'], [1, '#e0600e']]), '#9a3a08', 1);
    const pt = petal(a, 22, 16, 'round', c, { stops: [[0, '#ffb43a'], [0.5, c], [0.85, '#d8400e'], [1, '#a82a08']], vein: false, extra: P('M0 -3L0 -12M-3 -3L-5 -11M3 -3L5 -11', 0, '#a8200a', 0.9, OP(0.7)) });
    s += ring(pt, 56, 36, 5, 0, 18);
    s += C(56, 36, 3.6, a.rg([[0, '#ffe066'], [1, '#f0a020']]), '#a86010', 0.6);
    return s;
  });

  /* ---- cornflowers ---- */
  face('cornflower', 'Cornflowers', (a) => {
    const c = '#3f6fe0';
    let s = stem('M50 96C50 80 47 62 42 46', 2.2, '#8aa878', '#4a6a44') + stem('M50 96C54 82 64 72 74 64', 1.8, '#8aa878', '#4a6a44') + stem('M50 96C48 86 36 80 24 74', 1.8, '#8aa878', '#4a6a44');
    s += leaf(a, 50, 90, 22, 2.6, -30, SAGE) + leaf(a, 51, 86, 20, 2.6, 34, SAGE);
    const d = 'M0 0L-4 -19L-7.5 -21.5L-5 -25L-2 -22.5L0 -27L2 -22.5L5 -25L7.5 -21.5L4 -19Z';
    const id = petal(a, 27, 7.5, 'x', c, { d, tip: 0.3, base: 0.3, vein: false, hl: false, sw: 0.9, extra: P('M0 -2L0 -20', 0, '#9ab8ff', 0.7, OP(0.6)) });
    let dots = ''; for (let i = 0; i < 10; i++) { const p = pol(0, 0, i < 4 ? 2 : 4.3, i * (i < 4 ? 90 : 60)); dots += C(p[0], p[1], 0.8, '#b89af0'); }
    const head = a.sym('cfh', P('M-7 4C-7 12 -3 15 0 15C3 15 7 12 7 4Z', a.lg([[0, '#9ab88a'], [1, '#5a7a4a']]), '#3a5a34', 1) +
      ring(id, 0, 0, 13, 4, 0) + ring(id, 0, 0, 10, 2, 16, 0.62) + C(0, 0, 6, a.rg([[0, '#6a4ab8'], [1, '#2a1a6a']]), '#1a0f4a', 0.8) + dots);
    s += at(head, 75, 60, 12, 0.56) + at(head, 23, 70, -12, 0.52) + at(head, 42, 38, 0, 0.92);
    return s;
  });
  /* ---- jade vine (pendant cluster of turquoise claws) ---- */
  face('jade-vine', 'Jade vine', (a) => {
    let s = stem('M8 18C22 8 34 21 50 13C64 6 78 13 92 8', 3.2, '#8a6440', '#4a3020');
    s += leaf(a, 17, 12, 25, 8.5, 208) + leaf(a, 17, 12, 22, 7.5, 150) + leaf(a, 83, 10, 25, 8.5, 152) + leaf(a, 83, 10, 22, 7.5, 212);
    s += stem('M50 13C52 32 50 62 50 92', 1.8, '#6f8a4a', '#3a4a26');
    const claw = (id, sd, light) => a.sym(id, G(sd < 0 ? 'scale(-1 1)' : '',
      P('M-2.8 0C-4.6 6.5 -2.6 13 3.8 18C5.8 19.4 7.8 17.4 6.3 15.4C2.4 11.2 1.4 6.2 2.8 0Z',
        a.lg(light ? [[0, '#139a86'], [0.45, '#3fe3c6'], [0.8, '#9af8e6'], [1, '#e2fff8']] : [[0, '#0b6e62'], [0.5, '#1fbfa4'], [1, '#6fe8d2']]), '#0a4f47', 1) +
      P('M-1.2 2.5C-2.2 7.5 -0.6 11.5 3.4 15.4', 0, '#fff', 1.1, OP(0.5))));
    const R1 = claw('jvr', 1, 1), L1 = claw('jvl', -1, 1), R2 = claw('jvr2', 1, 0), L2 = claw('jvl2', -1, 0);
    for (let i = 9; i >= 0; i--) {
      const y = 19 + i * 7.6, sc = 1.32 - i * 0.085, sp = 2.4 + (9 - i) * 0.3, lt2 = i < 7;
      s += U(lt2 ? L1 : L2, `translate(${n(50 - sp)} ${n(y)}) rotate(${n(28 - i * 2)}) scale(${n(sc)})`) +
        U(lt2 ? R1 : R2, `translate(${n(50 + sp)} ${n(y + 2.5)}) rotate(${n(-28 + i * 2)}) scale(${n(sc)})`);
      if (i % 2 === 0 && i < 8) s += U(R1, `translate(50 ${n(y + 4)}) rotate(8) scale(${n(sc * 0.85)})`);
    }
    s += E(50, 92, 2.4, 3.6, a.lg([[0, '#3fcfb4'], [1, '#0b6e62']]), '#0a4f47', 0.8);
    return s;
  });
  /* ---- monstera leaf ---- */
  face('monstera', 'Monstera leaf', (a) => {
    const c1 = [[50, 5], [59, 7], [92, 19], [91, 47]], c2 = [[91, 47], [90, 72], [72, 89], [55, 84]], N = 60;
    const edge = []; for (let i = 0; i <= N; i++) { const t = i / N; edge.push(t <= 0.5 ? bez(c1[0], c1[1], c1[2], c1[3], t * 2) : bez(c2[0], c2[1], c2[2], c2[3], t * 2 - 1)); }
    const mid = (j) => [50, Math.min(79, 10 + (j / N) * 72)];
    const B = [0, 13, 21, 29, 37, 45, 53, 60];
    const g = a.lg([[0, '#4fb070'], [0.5, '#2e8a50'], [1, '#17583a']], 0, 0, 1, 1);
    let d = '';
    for (const sd of [1, -1]) {
      const X = (x) => n(50 + (x - 50) * sd);
      for (let k = 0; k < B.length - 1; k++) {
        const j0 = B[k] + (k ? 1 : 0), j1 = B[k + 1] - (k < B.length - 2 ? 1 : 0), m0 = mid(B[k] + (k ? 1 : 0)), m1 = mid(B[k + 1]);
        d += 'M' + X(m0[0]) + ' ' + n(m0[1]);
        for (let j = j0; j <= j1; j++) d += 'L' + X(edge[j][0]) + ' ' + n(edge[j][1]);
        d += 'L' + X(m1[0]) + ' ' + n(m1[1]) + 'Z';
      }
    }
    let band = 'M50 8'; for (let j = 0; j <= N; j += 6) { const y = mid(j)[1], w = 4 + 6 * Math.sin(Math.PI * j / N); band += 'L' + n(50 + w) + ' ' + n(y); }
    for (let j = N; j >= 0; j -= 6) { const y = mid(j)[1], w = 4 + 6 * Math.sin(Math.PI * j / N); band += 'L' + n(50 - w) + ' ' + n(y); }
    let veins = ''; for (const sd of [1, -1]) for (let k = 0; k < B.length - 1; k++) { const jm = Math.round((B[k] + B[k + 1]) / 2), e = edge[jm], m = mid(jm); veins += 'M' + n(50 + 6 * sd) + ' ' + n(m[1]) + 'L' + n(50 + (e[0] - 50) * sd * 0.92) + ' ' + n(m[1] + (e[1] - m[1]) * 0.92); }
    let f = P(d, g, '#0f3a22', 1.1) + P(band + 'Z', g) + P(veins, 0, '#8fd8a0', 1, OP(0.5));
    f += P('M50 9L50 80', 0, '#a6e0a0', 2.4) + P('M50 9L50 80', 0, '#2f7a44', 0.8, OP(0.6));
    return stem('M50 80C51 88 53 92 56 97', 3.2, '#4a9a52', '#1f5a2c') + G('rotate(-12 50 50)', f);
  });
  /* ---- heliconia ---- */
  face('heliconia', 'Heliconia', (a) => {
    let s = leaf(a, 44, 96, 48, 11, -26) + stem('M50 96C49 76 51 44 50 16', 2.6, '#6f9a4e', '#3c5a2c');
    const br = a.sym('hel', P('M0 3C9 4 19 -3 24 -17C17 -12 9 -8 0 -6Z', a.lg([[0, '#c81830'], [0.55, '#f0402e'], [0.85, '#ff9a2a'], [1, '#ffd23a']], 0, 0, 1, 0), '#7a0a18', 1.1) +
      P('M0 -6C9 -8 17 -12 24 -17', 0, '#8ad06a', 2.2) + P('M2 -1.5C9 -1.5 15 -5 19 -10', 0, '#fff', 1.2, OP(0.35)));
    const rows = [[22, 1, 0.52], [30, -1, 0.63], [39, 1, 0.74], [49, -1, 0.85], [60, 1, 0.96], [72, -1, 1.06], [84, 1, 1.16]];
    for (const [y, sd, sc] of rows) s += U(br, 'translate(' + (50 + sd) + ' ' + y + ') scale(' + sd * sc + ' ' + sc + ')');
    s += E(50, 15, 2, 3, '#9ac46a', '#4a6a2a', 0.7);
    return s;
  });

  /* ---- pussy willow ---- */
  face('pussy-willow', 'Pussy willow', (a) => {
    const tw = '#7a3a2e', tk = '#4a1e16';
    const twigs = [[[48, 97], [46, 70], [50, 40], [46, 6]], [[47, 72], [40, 60], [30, 46], [22, 30]], [[49, 54], [58, 44], [68, 34], [80, 18]]];
    let s = '';
    for (const p of twigs) s += stem(('M' + p[0] + 'C' + p[1] + ' ' + p[2] + ' ' + p[3]).replace(/,/g, ' '), 1.8, tw, tk);
    const cap = P('M-2.6 3C-3.4 1 -3 -1 -2 -2L2 -2C3 -1 3.4 1 2.6 3Z', '#6a2a1e', '#3a120c', 0.6);
    const body = E(0, -7.5, 4.4, 7.2, a.rg([[0, '#ffffff'], [0.55, '#efedf3'], [1, '#a29cb2']], 0.4, 0.32, 0.72), '#7d7690', 0.85) + E(-1.5, -9.5, 1.2, 2.6, '#fff', 0, 0, OP(0.85));
    const cat = a.sym('pw', cap + body);
    let pol2 = ''; for (const [x, y] of [[-1.8, -11.5], [1.4, -12.5], [1.8, -9], [-1.2, -8]]) pol2 += C(x, y, 0.85, '#ffd84a', '#b08a10', 0.3);
    const cat2 = a.sym('pw2', cap + body + pol2);
    twigs.forEach((p, k) => {
      for (let i = 0; i < 5; i++) {
        const t = 0.22 + i * 0.17, q = bez(p[0], p[1], p[2], p[3], t), ang = bezAng(p[0], p[1], p[2], p[3], t), sd = i % 2 ? 1 : -1;
        if (k && i === 0) continue;
        s += at((i + k) % 3 === 1 ? cat2 : cat, q[0], q[1], ang + sd * 30, 1.2 - i * 0.06);
      }
      const tip = p[3]; s += at(cat, tip[0], tip[1] + 2, bezAng(p[0], p[1], p[2], p[3], 0.99), 0.85);
    });
    return s;
  });

  /* ---- golden wheat ---- */
  face('wheat', 'Golden wheat', (a) => {
    const GOLD = { d: '#a87a28', a: '#c89a3a', b: '#e8c46a', ink: '#7a5418' };
    const st = [[[50, 96], [46, 72], [36, 46], [27, 26]], [[50, 96], [51, 68], [51, 44], [52, 24]], [[50, 96], [56, 72], [66, 46], [76, 27]]];
    let s = leaf(a, 49, 92, 30, 4, -42, GOLD) + leaf(a, 51, 88, 28, 4, 46, GOLD);
    for (const p of st) s += stem(('M' + p[0] + 'C' + p[1] + ' ' + p[2] + ' ' + p[3]).replace(/,/g, ' '), 1.7, '#dcb466', '#8a6420');
    const grain = a.sym('wg', P('M0 -6L0 -17', 0, '#b88a34', 0.6) + E(0, -2.8, 2.7, 4.2, a.rg([[0, '#fff3b8'], [0.6, '#f0c65a'], [1, '#c08a2a']], 0.4, 0.3, 0.7), '#8a5a14', 0.7));
    for (const p of st) {
      const T = p[3], ang = bezAng(p[0], p[1], p[2], p[3], 0.98), ux = Math.sin(rad(ang)), uy = -Math.cos(rad(ang));
      for (let i = 6; i >= 0; i--) {
        const bx = T[0] - ux * (i * 3.6 - 6), by = T[1] - uy * (i * 3.6 - 6), sc = i > 4 ? 0.9 : 1;
        s += at(grain, bx - uy * 2, by + ux * 2, ang - 20, sc) + at(grain, bx + uy * 2, by - ux * 2, ang + 20, sc);
      }
      s += at(grain, T[0] + ux * 7, T[1] + uy * 7, ang, 0.85);
    }
    return s;
  });

  /* compact faces are enlarged about their measured centre so they read at a 40 px card:
     [cx, cy, scale, source-cy (optional: shifts the art so it stays inside 0..100)] */
  const FIT = {
    pansy: [49.5, 48.5, 1.22], gardenia: [50, 49, 1.15], succulent: [49.5, 60.5, 1.12, 63],
    passionflower: [49.5, 48, 1.12], poinsettia: [49.5, 51.5, 1.1],
    /* tall faces nudged inside the frame (their tips touched the viewBox edge) */
    'pussy-willow': [50, 52, 0.93, 48], lavender: [50, 50, 0.96, 48], wheat: [50, 50, 0.96, 48], orchid: [50, 50, 0.96, 52],
    foxglove: [50, 50, 0.97, 52], lupine: [50, 50, 0.97, 52], plumeria: [50, 50, 0.96, 52], monstera: [50, 50, 0.97, 51],
  };

  /* =====================================================================
     REGISTER
     ===================================================================== */
  FM.decks.register({
    id: 'blooms',
    name: 'Garden Blooms',
    blurb: 'Hand-painted flowers in every colour.',
    accent: '#e0688f',
    faceBg: 'linear-gradient(160deg,#fffdf6 0%,#f7f3e4 52%,#e2ebd5 100%)',
    fullBleed: false,
    build() {
      return FACES.map((f) => {
        const a = new Art(), body = f.fn(a), z = FIT[f.key];
        return { key: f.key, label: f.label, svg: a.svg(z ? G(`translate(${z[0]} ${z[1]}) scale(${z[2]}) translate(${-z[0]} ${-(z[3] || z[1])})`, body) : body) };
      });
    },
  });
})();
