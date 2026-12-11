/* FlipMatch - "Fruit Market" deck: glossy fruit and vegetables, every face drawn in code (100% original). See DESIGN.md "Deck API". */
window.FM = window.FM || {};
(function () {
  'use strict';
  if (!FM.decks) return;

  // ---------- tiny SVG kit ----------
  const OL = '#3e2414', SW = 2.4;
  const r1 = (n) => Math.round(n * 10) / 10;
  const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const lt = (c, t) => mix(c, '#ffffff', t), dk = (c, t) => mix(c, '#24100a', t);
  const N = ' stroke="none"';
  const sw = (w) => ` stroke-width="${w}"`, op = (o) => ` opacity="${o}"`, sc = (c) => ` stroke="${c}"`;
  const rot = (a, x, y) => ` transform="rotate(${a} ${r1(x)} ${r1(y)})"`;
  const tf = (s) => ` transform="${s}"`;
  const E = (cx, cy, rx, ry, f, x = '') => `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${f}"${x}/>`;
  const C = (cx, cy, r, f, x = '') => `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="${f}"${x}/>`;
  const P = (d, f, x = '') => `<path d="${d}" fill="${f}"${x}/>`;
  const G = (attr, s) => `<g${attr}>${s}</g>`;
  const uni = (s) => G(sw(SW * 2), s) + G(N, s);
  const line = (d, col, w, o = 1) => P(d, 'none', sc(col) + sw(w) + (o < 1 ? op(o) : ''));
  const tube = (d, col, w) => P(d, 'none', sw(w + SW * 2)) + P(d, 'none', sc(col) + sw(w));
  const sh = (rx, cy = 91, cx = 50) => E(cx, cy, rx, 3.6, '#6b4422', N + op(0.17));
  const gl = (x, y, rx, ry, a = -30, o = 0.55) => E(x, y, rx, ry, '#fff', N + op(o) + rot(a, x, y));
  const dot = (x, y, r = 2, o = 0.85) => C(x, y, r, '#fff', N + op(o));
  const pt = (cx, cy, rx, ry, a) => [r1(cx + rx * Math.cos(a * Math.PI / 180)), r1(cy + ry * Math.sin(a * Math.PI / 180))];
  const arc = (cx, cy, rx, ry, a0, a1) => { const p = pt(cx, cy, rx, ry, a0), q = pt(cx, cy, rx, ry, a1); return `M${p[0]} ${p[1]}A${rx} ${ry} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${q[0]} ${q[1]}`; };
  const shine = (cx, cy, rx, ry, a0, a1, w = 3, o = 0.5, col = '#fff') => line(arc(cx, cy, rx, ry, a0, a1), col, w, o);
  const circD = (x, y, r) => `M${r1(x - r)} ${r1(y)}a${r1(r)} ${r1(r)} 0 1 0 ${r1(2 * r)} 0a${r1(r)} ${r1(r)} 0 1 0 ${r1(-2 * r)} 0`;
  const LEAF = '#4f9e32', LEAF2 = '#2f7d36', STEM = '#7a4a26';

  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const seedOf = (k) => { let h = 2166136261; for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619); return h >>> 0; };
  // speckles scattered inside an ellipse, merged into one path (deterministic)
  function dots(R, cx, cy, rx, ry, n, col, r = 1, o = 1) {
    let d = '';
    for (let i = 0; i < n; i++) { const t = R() * Math.PI * 2, k = Math.sqrt(R()); d += circD(cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k, r * (0.7 + R() * 0.6)); }
    return P(d, col, N + (o < 1 ? op(o) : ''));
  }
  function scallopE(cx, cy, rx, ry, n, amp, a0 = -90, a1) {
    const span = a1 === undefined ? 360 : a1 - a0;
    let d = '';
    for (let i = 0; i <= n; i++) {
      const t = (a0 + i * span / n) * Math.PI / 180, x = cx + rx * Math.cos(t), y = cy + ry * Math.sin(t);
      if (!i) { d += `M${r1(x)} ${r1(y)}`; continue; }
      const m = (a0 + (i - 0.5) * span / n) * Math.PI / 180;
      d += `Q${r1(cx + (rx + amp * 2) * Math.cos(m))} ${r1(cy + (ry + amp * 2) * Math.sin(m))} ${r1(x)} ${r1(y)}`;
    }
    return d + (a1 === undefined ? 'Z' : '');
  }
  function star(cx, cy, ro, ri, n = 5, a0 = -90, ky = 1) {
    let d = '';
    for (let i = 0; i < n * 2; i++) { const t = (a0 + i * 180 / n) * Math.PI / 180, r = i % 2 ? ri : ro; d += (i ? 'L' : 'M') + r1(cx + r * Math.cos(t)) + ' ' + r1(cy + r * Math.sin(t) * ky); }
    return d + 'Z';
  }
  // star with every corner rounded (quadratic through edge midpoints)
  function softStar(cx, cy, ro, ri, n = 5, a0 = -90) {
    const v = [];
    for (let i = 0; i < n * 2; i++) { const t = (a0 + i * 180 / n) * Math.PI / 180, r = i % 2 ? ri : ro; v.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
    const m = (i) => { const p = v[i % v.length], q = v[(i + 1) % v.length]; return [r1((p[0] + q[0]) / 2), r1((p[1] + q[1]) / 2)]; };
    let d = `M${m(0)[0]} ${m(0)[1]}`;
    for (let i = 1; i <= v.length; i++) { const p = v[i % v.length], q = m(i); d += `Q${r1(p[0])} ${r1(p[1])} ${q[0]} ${q[1]}`; }
    return d + 'Z';
  }
  function leafD(x1, y1, x2, y2, w, bend = 0) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    return `M${r1(x1)} ${r1(y1)}Q${r1(mx + nx * (w * 2 + bend))} ${r1(my + ny * (w * 2 + bend))} ${r1(x2)} ${r1(y2)}Q${r1(mx - nx * (w * 2 - bend))} ${r1(my - ny * (w * 2 - bend))} ${r1(x1)} ${r1(y1)}Z`;
  }
  // glossy leaf with a pale midrib; pass `fill` to share one gradient between many leaves
  function leaf(a, x1, y1, x2, y2, w, col = LEAF, bend = 0, fill, rib) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    return P(leafD(x1, y1, x2, y2, w, bend), fill || a.b(col, { cx: 0.32, cy: 0.3, r: 0.9, l: 0.38 })) +
      line(`M${r1(x1)} ${r1(y1)}Q${r1(mx + nx * bend)} ${r1(my + ny * bend)} ${r1(x2 - dx * 0.12)} ${r1(y2 - dy * 0.12)}`, rib || lt(col, 0.5), 1.2, 0.8);
  }
  // fern-like frond (carrot tops)
  function frond(a, x1, y1, x2, y2, n, w, fill) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, base = Math.atan2(uy, ux);
    let s = tube(`M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}`, '#5aa634', 2);
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 0.5), px = x1 + dx * t, py = y1 + dy * t, len = w * (1.5 - t * 0.6);
      for (const g of [-1, 1]) { const an = base + g * 0.8; s += leaf(a, px, py, px + Math.cos(an) * len, py + Math.sin(an) * len, len * 0.2, LEAF, 0, fill); }
    }
    return s + leaf(a, x2 - ux * 2, y2 - uy * 2, x2 + ux * w * 1.1, y2 + uy * w * 1.1, w * 0.24, LEAF, 0, fill);
  }

  function Art() {
    let defs = '', n = 0;
    const id = () => 'f' + n++;
    const a = {
      defs: () => defs,
      b(c, o = {}) {
        const i = id(), h = o.h || lt(c, o.l === undefined ? 0.42 : o.l), s = o.s || dk(c, o.d === undefined ? 0.22 : o.d);
        const g = o.u ? ` gradientUnits="userSpaceOnUse" cx="${o.u[0]}" cy="${o.u[1]}" r="${o.u[2]}"` : ` cx="${o.cx === undefined ? 0.36 : o.cx}" cy="${o.cy === undefined ? 0.3 : o.cy}" r="${o.r === undefined ? 0.8 : o.r}"`;
        defs += `<radialGradient id="${i}"${g}><stop offset="0" stop-color="${h}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${s}"/></radialGradient>`;
        return `url(#${i})`;
      },
      l(stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1, user = false) {
        const i = id();
        defs += `<linearGradient id="${i}"${user ? ' gradientUnits="userSpaceOnUse"' : ''} x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">` + stops.map((s, k) => `<stop offset="${Array.isArray(s) ? s[0] : r1(k / (stops.length - 1) * 100) / 100}" stop-color="${Array.isArray(s) ? s[1] : s}"/>`).join('') + '</linearGradient>';
        return `url(#${i})`;
      },
      cl(shapes, inner) { const i = id(); defs += `<clipPath id="${i}">${shapes}</clipPath>`; return `<g clip-path="url(#${i})" stroke="none">${inner}</g>`; },
      // fill an element, paint clipped detail inside it, then stroke its outline on top
      in(el, inner) {
        const bare = el.replace(/ fill="[^"]*"/, '');
        return el.replace('/>', N + '/>') + a.cl(bare, inner) + el.replace(/ fill="[^"]*"/, ' fill="none"');
      },
    };
    return a;
  }

  const L = [];
  const add = (key, label, fn) => L.push([key, label, fn]);

  // ================= fruit =================
  const APPLE = 'M50 34C42 25 17 25 17 52C17 75 32 90 42 89C46 88.6 48 87.6 50 87.6C52 87.6 54 88.6 58 89C68 90 83 75 83 52C83 25 58 25 50 34Z';
  add('apple-red', 'Red apple', (a) => sh(28) +
    a.in(P(APPLE, a.b('#d41f2d', { cx: 0.32, cy: 0.28, l: 0.42, d: 0.35 })),
      line('M31 40Q23 60 34 81M41 37Q35 60 43 86M63 37Q72 58 64 85M72 43Q79 60 72 78', '#ff9a86', 1.5, 0.35) +
      E(50, 35, 11, 5, '#5a0612', N + op(0.35)) + E(66, 80, 20, 11, '#4a0410', N + op(0.22))) +
    tube('M50 37Q48 25 54 13', STEM, 3.2) + leaf(a, 53, 23, 79, 15, 6.5, LEAF, -4) +
    gl(30, 52, 5, 12, 15, 0.45) + dot(35, 40, 2.4) + shine(50, 58, 30, 30, 20, 70, 2.2, 0.3));

  add('apple-green', 'Green apple', (a) => {
    const body = 'M50 34C42 25 17 25 17 52C17 75 32 90 42 89C46 88.6 48 87.6 50 87.6C52 87.6 54 88.6 58 89C64 89.6 70 85 74 79.5Q63 77 65 68Q58 60 65 52Q61 42 79 36.5C74 27 58 26 50 34Z';
    const flesh = 'M74 79.5Q63 77 65 68Q58 60 65 52Q61 42 79 36.5C62 40 52 51 54 62C56 72 63 78 74 79.5Z';
    return sh(27, 91, 47) +
      a.in(P(body, a.b('#7cc43a', { cx: 0.3, cy: 0.28, h: '#e6f79a', d: 0.35 })), E(48, 35, 10, 5, '#2a5a08', N + op(0.3)) + line('M30 42Q23 62 35 82M41 38Q35 62 43 86', '#f2ffc0', 1.5, 0.35)) +
      P(flesh, a.b('#fbf0c0', { cx: 0.75, cy: 0.5, h: '#fffcec', s: '#e2cf8a' }), sw(2)) +
      E(61, 61, 1.8, 3.4, '#5a3014', N + rot(15, 61, 61)) + dot(60.5, 59.5, 0.6, 0.8) +
      tube('M49 37Q48 25 45 14', STEM, 3.2) + leaf(a, 46, 22, 22, 16, 6.5, LEAF, 4) +
      gl(29, 52, 5, 12, 15, 0.45) + dot(34, 41, 2.4);
  });

  add('pear', 'Pear', (a, R) => {
    const d = 'M50 25C43 25 41 32 41 38C41 46 33 51 27 60C19 74 29 89 50 89C71 89 81 74 73 60C67 51 59 46 59 38C59 32 57 25 50 25Z';
    return sh(25) + a.in(P(d, a.b('#c9d43a', { cx: 0.36, cy: 0.45, h: '#f4f7a0', d: 0.3 })),
      E(68, 70, 14, 16, '#f0703a', N + op(0.32)) + dots(R, 50, 64, 20, 20, 22, '#7a6a1a', 0.7, 0.45) + E(62, 82, 18, 8, '#5a5a0a', N + op(0.18))) +
      tube('M50 28Q50 18 56 11', STEM, 3) + leaf(a, 51, 19, 30, 10, 6, LEAF, 3) +
      gl(36, 66, 4.5, 11, 10, 0.45) + dot(44, 40, 1.8);
  });

  function banana(x1, y1, x2, y2, b, t, g) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    const q = (k) => `${r1(mx + nx * k)} ${r1(my + ny * k)}`;
    return P(`M${x1} ${y1}Q${q(2 * b)} ${x2} ${y2}Q${q(2 * (b - t))} ${x1} ${y1}Z`, g) +
      line(`M${x1} ${y1}Q${q(2 * (b - t * 0.42))} ${x2} ${y2}`, '#d9a011', 1.4, 0.55) +
      line(`M${x1} ${y1}Q${q(2 * (b - t * 0.85))} ${x2} ${y2}`, '#fff8c8', 1.6, 0.6) +
      C(x2, y2, 2.2, '#4a3418', N);
  }
  add('bananas', 'Bananas', (a) => {
    const g = a.b('#f8d330', { cx: 0.4, cy: 0.35, h: '#fff3a0', d: 0.28 });
    return sh(30, 91, 54) + banana(28, 31, 88, 38, 20, 15.5, g) + banana(28, 33, 83, 67, 20, 16, g) + banana(28, 35, 60, 89, 18, 16, g) +
      tube('M29 33L18 21', '#9aa23a', 7) + E(17, 20, 4.6, 4, '#5e4a22', rot(-45, 17, 20));
  });

  const cherry = (x, y, r, g) => C(x, y, r, g) + line(`M${r1(x - 3.5)} ${r1(y - r + 3.5)}Q${x} ${r1(y - r + 6)} ${r1(x + 3.5)} ${r1(y - r + 3.5)}`, '#4a0410', 1.4, 0.45) +
    gl(x - r * 0.42, y - r * 0.15, r * 0.2, r * 0.42, 20, 0.55) + dot(x - r * 0.3, y - r * 0.55, r * 0.14);
  add('cherries', 'Cherries', (a) => {
    const g = a.b('#c8102e', { cx: 0.35, cy: 0.3, l: 0.42, d: 0.45 });
    return sh(16, 90, 33) + sh(15, 90, 67) + tube('M34 54Q38 32 58 14', '#6a8a2a', 2.4) + tube('M67 58Q66 34 58 14', '#6a8a2a', 2.4) +
      leaf(a, 58, 15, 85, 11, 6.5, LEAF, 3) + cherry(33, 69, 16.5, g) + cherry(67, 72, 15.5, g);
  });

  add('grapes', 'Grapes', (a) => {
    const g = a.b('#7d3aa8', { cx: 0.35, cy: 0.3, l: 0.45, d: 0.42 });
    const pos = [[27, 35], [43, 33], [59, 34], [75, 38], [35, 47], [51, 46], [67, 48], [28, 59], [44, 59], [60, 60], [37, 71], [53, 71], [45, 83]];
    let s = tube('M51 30Q52 20 50 10', STEM, 3) + leaf(a, 53, 22, 84, 12, 8, LEAF, 4) + leaf(a, 51, 24, 70, 6, 5, LEAF2, -2) +
      line('M48 22Q36 16 33 22Q31 28 37 27', '#6a9a2a', 1.6);
    for (const [x, y] of pos) s += C(x, y, 9.2, g) + dot(x - 3.2, y - 3.4, 1.9, 0.75);
    return sh(22, 92, 48) + s;
  });

  add('strawberry', 'Strawberry', (a) => {
    const body = 'M50 89C36 84 19 66 20 47C21 34 33 29 50 33C67 29 79 34 80 47C81 66 64 84 50 89Z';
    let seeds = '', pits = '';
    for (let r = 0; r < 7; r++) for (let c = 0; c < 8; c++) {
      const x = 22 + c * 8.2 + (r % 2) * 4.1, y = 42 + r * 7;
      pits += circD(x + 0.5, y + 0.6, 2.1); seeds += `M${r1(x)} ${r1(y - 2)}q1.3 1.6 0 3.6q-1.3 -2 0 -3.6Z`;
    }
    return sh(23) + a.in(P(body, a.b('#e8283a', { cx: 0.35, cy: 0.3, l: 0.4, d: 0.4 })), P(pits, '#8a0a1a', op(0.4)) + P(seeds, '#ffe27a', sw(0.6) + sc('#c89a2a')) + E(64, 72, 16, 12, '#5a0410', op(0.2))) +
      gl(31, 52, 4.5, 10, 20, 0.45) + dot(34, 42, 2) +
      tube('M50 34Q50 22 55 13', '#5a9a2e', 3) +
      leaf(a, 50, 34, 23, 38, 5, LEAF, -2) + leaf(a, 50, 34, 77, 38, 5, LEAF, 2) + leaf(a, 50, 34, 33, 24, 4.5, LEAF2) + leaf(a, 50, 34, 67, 24, 4.5, LEAF2) +
      leaf(a, 50, 34, 42, 46, 4, LEAF) + leaf(a, 50, 34, 58, 46, 4, LEAF);
  });

  add('lemon', 'Lemon', (a, R) => {
    const d = 'M13 56Q12 50 19 49C25 33 75 33 81 49Q88 50 87 56Q88 62 81 63C75 79 25 79 19 63Q12 62 13 56Z';
    return sh(30, 90) + G(rot(-22, 50, 56),
      a.in(P(d, a.b('#f9d51c', { cx: 0.38, cy: 0.3, h: '#fff8b8', d: 0.3 })), dots(R, 50, 56, 32, 15, 40, '#d8a80a', 0.8, 0.5) + E(54, 70, 30, 8, '#a8780a', N + op(0.22))) +
      gl(42, 45, 15, 3.6, 0, 0.55) + dot(30, 48, 1.8) +
      tube('M87 55Q91 53 92 49', STEM, 2.2) + leaf(a, 92, 49, 96, 28, 6.5, LEAF2, -2));
  });

  add('lime', 'Lime', (a, R) => {
    let segs = '', juice = '';
    for (let i = 0; i < 10; i++) {
      const a0 = i * 36 + 5, a1 = (i + 1) * 36 - 5, am = i * 36 + 18;
      const p = pt(50, 54, 4.5, 4.5, am), q0 = pt(50, 54, 26.5, 26.5, a0), q1 = pt(50, 54, 26.5, 26.5, a1);
      segs += `M${p[0]} ${p[1]}L${q0[0]} ${q0[1]}A26.5 26.5 0 0 1 ${q1[0]} ${q1[1]}Z`;
      const j0 = pt(50, 54, 12, 12, am - 6), j1 = pt(50, 54, 20, 20, am - 4);
      juice += `M${j0[0]} ${j0[1]}L${j1[0]} ${j1[1]}`;
    }
    return sh(32, 92) + C(50, 58, 35, '#2f6a1a') +
      a.in(C(50, 54, 35, a.b('#5cb02c', { cx: 0.35, cy: 0.3, h: '#a8e45e', d: 0.3 })), dots(R, 50, 54, 34, 34, 40, '#2f7a1a', 0.7, 0.5)) +
      C(50, 54, 31, '#f2fadc', N) + P(segs, a.b('#a2d84a', { u: [50, 54, 28], h: '#e6f8b0', s: '#6eb02c' }), sw(1.2) + sc('#e6f4c4')) +
      line(juice, '#fff', 1.6, 0.55) + C(50, 54, 2.6, '#f6fce6', N) + gl(34, 38, 8, 3.5, -40, 0.5);
  });

  const blossom = (x, y, s = 1) => {
    let p = '';
    for (let k = 0; k < 5; k++) { const [px, py] = pt(x, y, 4.4 * s, 4.4 * s, k * 72 - 90); p += E(px, py, 3.2 * s, 4.6 * s, '#fffdf6', rot(k * 72, px, py) + sw(1.4)); }
    return p + C(x, y, 2.4 * s, '#ffd23a', sw(1.2)) + C(x - 0.6, y - 0.6, 0.8 * s, '#fff', N);
  };
  add('orange', 'Orange', (a, R) => sh(28) +
    a.in(C(50, 60, 30, a.b('#f7901a', { cx: 0.34, cy: 0.3, h: '#ffd390', d: 0.3 })), dots(R, 50, 60, 29, 29, 70, '#c86408', 0.75, 0.45) + E(66, 76, 20, 12, '#8a3a04', N + op(0.18))) +
    leaf(a, 49, 30, 22, 17, 7, LEAF2, 3) + leaf(a, 52, 30, 78, 15, 6.5, LEAF2, -3) + C(50, 31, 3, '#6a8a2a', sw(1.6)) + blossom(63, 26) +
    gl(35, 49, 5, 10, 30, 0.45) + dot(40, 41, 2.3) + shine(50, 60, 27, 27, 25, 70, 2.2, 0.3));

  add('watermelon', 'Watermelon slice', (a) => {
    const half = (r) => `M${50 - r} 38H${50 + r}A${r} ${r} 0 0 1 ${50 - r} 38Z`;
    let stripes = '';
    for (let k = 0; k < 14; k++) { const q = pt(50, 38, 46, 46, 6 + k * 13); stripes += `M50 38L${q[0]} ${q[1]}`; }
    let seeds = '';
    for (const [r, an] of [[21, 38], [22, 64], [22, 90], [22, 116], [21, 142], [12, 62], [12, 118]]) {
      const [x, y] = pt(50, 38, r, r, an);
      seeds += E(x, y, 1.8, 3.4, '#2a1610', N + rot(an - 90, x, y)) + dot(x - 0.5, y - 0.8, 0.6, 0.7);
    }
    return sh(36, 86) + G(rot(-8, 50, 50),
      a.in(P(half(41), a.b('#3f8f2a', { u: [50, 30, 44], h: '#6ab83a', s: '#2a6a1a' })), line(stripes, '#1f5a16', 3.5, 0.75)) +
      P(half(36.5), '#c8eaa0', N) + P(half(34), '#f6fbe2', N) +
      a.in(P(half(32), a.b('#f2384e', { u: [50, 34, 34], h: '#e01c3a', s: '#ff8a98' }), sw(1.4)), seeds + E(50, 40, 26, 3, '#fff', N + op(0.25))) +
      line('M9 38H91', OL, SW));
  });

  add('pineapple', 'Pineapple', (a) => {
    const lf = [[-62, 20, 4], [62, 20, 4], [-40, 27, 4.5], [40, 27, 4.5], [-20, 32, 4.5], [20, 32, 4.5], [0, 37, 5]];
    let crown = '';
    const f1 = a.b(LEAF2, { cx: 0.3, cy: 0.3, l: 0.35 }), f2 = a.b(LEAF, { cx: 0.3, cy: 0.3, l: 0.35 });
    lf.forEach(([an, len, w], i) => { const t = an * Math.PI / 180; crown += leaf(a, 50, 46, 50 + Math.sin(t) * len, 46 - Math.cos(t) * len, w, i % 2 ? LEAF : LEAF2, an > 0 ? -1.5 : 1.5, i % 2 ? f2 : f1); });
    let grid = '', eyes = '';
    for (let k = -8; k <= 8; k++) { grid += `M${30 + k * 9} 30l60 60M${30 + k * 9} 100l60 -60`; }
    for (let k = -2; k <= 9; k++) for (let m = -6; m <= 6; m++) {
      const x = 50 + m * 9 + (k % 2 ? 4.5 : 0), y = 42 + k * 4.5 * 2 / 2 * 1;
      if (Math.abs(x - 50) < 24 && y > 40 && y < 92) eyes += circD(x, y + 4.5, 1);
    }
    return sh(24) + crown + a.in(E(50, 67, 25, 26, a.b('#f5b631', { cx: 0.35, cy: 0.3, h: '#ffe590', d: 0.35 })),
      line(grid, '#a8620f', 1.4, 0.7) + P(eyes, '#7a3e08', op(0.7)) + E(64, 74, 12, 22, '#8a4a08', N + op(0.2))) +
      gl(38, 56, 4, 12, 15, 0.4);
  });

  add('kiwi', 'Kiwi', (a, R) => {
    let seeds = '', rays = '';
    for (let i = 0; i < 22; i++) {
      const an = i * 360 / 22, [x, y] = pt(42, 63, 11, 10.5, an);
      seeds += E(x, y, 0.9, 2.3, '#1a1208', N + rot(an + 90, x, y));
      const p = pt(42, 63, 7, 6.5, an + 8), q = pt(42, 63, 20, 19, an + 8); rays += `M${p[0]} ${p[1]}L${q[0]} ${q[1]}`;
    }
    let fuzz = '';
    for (let i = 0; i < 26; i++) { const t = R() * Math.PI * 2, k = 0.4 + R() * 0.6, x = 66 + Math.cos(t) * 22 * k, y = 40 + Math.sin(t) * 15 * k; fuzz += `M${r1(x)} ${r1(y)}l${r1(1 + R())} ${r1(1.6)}`; }
    return sh(32, 90, 48) + G(rot(-28, 66, 40), a.in(E(66, 40, 24, 16.5, a.b('#94622e', { cx: 0.35, cy: 0.3, h: '#c89a62', d: 0.3 })), line(fuzz, '#5a3a18', 1, 0.6)) + C(89, 40, 1.6, '#5a3a18', N)) +
      E(42, 63, 26, 25, a.b('#7a4e24', { cx: 0.4, cy: 0.3, d: 0.3 })) +
      E(42, 63, 23, 22, a.b('#82c63a', { u: [42, 63, 23], h: '#d4f08a', s: '#4e9a1e' }), N) +
      line(rays, '#f4fbd0', 1.2, 0.4) + E(42, 63, 6.5, 6, '#f6f9dc', N) + seeds +
      gl(30, 50, 6, 3, -40, 0.5) + shine(42, 63, 24.5, 23.5, 200, 250, 1.6, 0.35);
  });

  add('peach', 'Peach', (a) => {
    const d = 'M50 35C40 25 16 29 16 57C16 78 32 90 50 90C68 90 84 78 84 57C84 29 60 25 50 35Z';
    return sh(28) + a.in(P(d, a.l(['#ffe48c', '#ffb46a', '#f6786a', '#d8465a'], 0.1, 0.1, 0.95, 0.8)),
      E(34, 52, 18, 20, '#fff6c8', N + op(0.35)) + line('M50 37Q37 54 45 86', '#c8445a', 2.2, 0.55) + E(68, 78, 18, 10, '#8a1a2a', N + op(0.15))) +
      tube('M50 36Q50 30 53 26', STEM, 3) + leaf(a, 53, 27, 80, 15, 7, LEAF, -3) + leaf(a, 51, 28, 36, 14, 5, LEAF2, 2) +
      gl(29, 58, 5, 10, 15, 0.4) + dot(32, 46, 2);
  });

  add('plums', 'Plums', (a) => {
    const g = a.b('#6b2a8a', { cx: 0.33, cy: 0.28, h: '#c58ae0', d: 0.45 });
    const plum = (x, y, rx, ry) => a.in(E(x, y, rx, ry, g), E(x - rx * 0.2, y - ry * 0.3, rx * 0.7, ry * 0.5, '#e8d8f4', N + op(0.16)) + line(`M${x} ${r1(y - ry + 2)}Q${r1(x + rx * 0.5)} ${y} ${r1(x + 2)} ${r1(y + ry - 2)}`, '#3a0e4a', 1.6, 0.45)) +
      gl(x - rx * 0.45, y - ry * 0.1, rx * 0.16, ry * 0.36, 15, 0.45) + dot(x - rx * 0.35, y - ry * 0.5, 1.8);
    return sh(32, 91, 52) + tube('M64 28Q66 20 72 14', STEM, 2.6) + leaf(a, 70, 17, 90, 26, 6, LEAF, 2) +
      plum(64, 50, 20, 22) + tube('M41 38Q40 32 36 28', STEM, 2.6) + plum(41, 63, 23, 25);
  });

  add('mango', 'Mango', (a) => {
    const skin = a.l(['#86b83a', '#f2b02a', '#e2482e'], 0, 0, 1, 0);
    const cube = a.b('#ffb22a', { cx: 0.35, cy: 0.3, h: '#ffe680', d: 0.18 });
    let cubes = '';
    const rows = [[36, 3], [46, 5], [57, 5], [68, 5]];
    rows.forEach(([y, n], r) => {
      for (let c = 0; c < n; c++) {
        const x = 50 + (c - (n - 1) / 2) * 12.2, ang = (x - 50) * 0.55, yy = y + Math.abs(x - 50) * 0.08;
        cubes += P(`M${r1(x - 5.4)} ${r1(yy - 3.4)}Q${r1(x - 5.4)} ${r1(yy - 5.6)} ${r1(x - 3.2)} ${r1(yy - 5.6)}H${r1(x + 3.2)}Q${r1(x + 5.4)} ${r1(yy - 5.6)} ${r1(x + 5.4)} ${r1(yy - 3.4)}V${r1(yy + 3.6)}Q${r1(x + 5.4)} ${r1(yy + 5.6)} ${r1(x + 3.2)} ${r1(yy + 5.6)}H${r1(x - 3.2)}Q${r1(x - 5.4)} ${r1(yy + 5.6)} ${r1(x - 5.4)} ${r1(yy + 3.6)}Z`, cube, rot(ang, x, yy) + sw(1.8)) +
          E(x - 2, yy - 2.6, 2.2, 1.1, '#fff', N + op(0.6) + rot(ang, x, yy));
      }
    });
    return sh(34, 90) + E(50, 64, 37, 22, skin) + E(50, 62, 33, 18, '#f7c04a', N) + cubes +
      P('M13 64Q50 80 87 64Q85 84 50 87Q15 84 13 64Z', skin) + line('M18 70Q50 82 82 70', '#fff', 1.6, 0.35) +
      leaf(a, 80, 58, 94, 40, 5, LEAF, -2);
  });

  add('coconut', 'Coconut', (a, R) => {
    let fib = '';
    for (let i = 0; i < 40; i++) { const an = i * 9 + R() * 5, p = pt(50, 55, 30, 30, an), q = pt(50, 55, 34 + R() * 2, 34 + R() * 2, an + 4); fib += `M${p[0]} ${p[1]}L${q[0]} ${q[1]}`; }
    return sh(32, 92) + C(50, 59, 35, '#4a2a16') +
      a.in(C(50, 55, 35, a.b('#8a5430', { cx: 0.35, cy: 0.3, h: '#c08a5a', d: 0.35 })), line(fib, '#4a2a14', 1.3, 0.7) + line(fib.replace(/M(\d)/g, 'M$1'), '#d0a070', 0.6, 0.3)) +
      a.in(C(50, 55, 28.5, a.b('#fffdf6', { cx: 0.4, cy: 0.35, h: '#ffffff', s: '#e9dcc0' }), sw(1.6)), '') +
      C(50, 55, 19, a.b('#efe6d2', { cx: 0.5, cy: 0.75, r: 0.7, h: '#fbf6ea', s: '#cdbf9e' }), sw(1.6)) +
      E(50, 48, 15, 8, '#a89a7a', N + op(0.25)) + gl(37, 41, 6, 3, -40, 0.7) + shine(50, 55, 25, 25, 20, 80, 2, 0.5) + gl(58, 64, 5, 2.2, -30, 0.45);
  });

  const blueberry = (x, y, r, g) => C(x, y, r, g) + E(x - r * 0.2, y - r * 0.25, r * 0.65, r * 0.5, '#e6ecff', N + op(0.18)) +
    P(star(x + r * 0.12, y - r * 0.28, r * 0.36, r * 0.15, 5, -90), '#2a2a5a', sw(1.1)) + C(x + r * 0.12, y - r * 0.28, r * 0.1, '#6a6aa8', N) + dot(x - r * 0.45, y - r * 0.2, r * 0.13, 0.8);
  add('blueberries', 'Blueberries', (a) => {
    const g = a.b('#4a5fc4', { cx: 0.35, cy: 0.3, h: '#a9b8f4', d: 0.45 });
    return sh(34, 91) + tube('M50 42Q50 30 52 22', STEM, 2.4) + leaf(a, 51, 30, 26, 18, 6.5, LEAF, 3) + leaf(a, 51, 28, 76, 14, 6.5, LEAF2, -3) +
      blueberry(35, 47, 11, g) + blueberry(57, 44, 11.5, g) + blueberry(76, 53, 10.5, g) +
      blueberry(24, 65, 11, g) + blueberry(46, 63, 12.5, g) + blueberry(68, 67, 12, g) +
      blueberry(35, 80, 11.5, g) + blueberry(57, 81, 11, g) + blueberry(77, 82, 9, g);
  });

  add('raspberries', 'Raspberries', (a) => {
    const g = a.b('#e2336a', { cx: 0.35, cy: 0.3, h: '#ff9ab8', d: 0.4 });
    // one berry seen from the side: rows of drupelets narrowing to a rounded tip, calyx on the wide end
    const side = (cx, cy, s, an) => {
      let d = '', hi = '';
      [[-11, 11.5], [-5, 13], [1, 12], [7, 9.5], [12.5, 5.5], [16.5, 0]].forEach(([dy, w], r) => {
        const n = w ? Math.round(2 * w / 7.6) + 1 : 1;
        for (let c = 0; c < n; c++) { const x = cx + (n === 1 ? 0 : -w + c * (2 * w / (n - 1)) + (r % 2 ? 1 : -1)) * s, y = cy + dy * s; d += C(x, y, 4.6 * s, g); hi += circD(x - 1.4 * s, y - 1.6 * s, 0.95 * s); }
      });
      return G(rot(an, cx, cy), uni(d) + P(hi, '#fff', N + op(0.75)) + P(star(cx, cy - 15 * s, 8 * s, 2.6 * s, 6, -90, 0.5), '#5a9a34', sw(1.4)));
    };
    // one berry seen end-on: a ring of drupelets around the hollow
    let ring = '', rhi = '';
    for (let i = 0; i < 11; i++) { const [x, y] = pt(50, 71, 11, 10, i * 360 / 11); ring += C(x, y, 5, g); rhi += circD(x - 1.5, y - 1.7, 1); }
    for (let i = 0; i < 6; i++) { const [x, y] = pt(50, 71, 5.6, 5, i * 60 + 30); ring += C(x, y, 3.4, g); }
    return sh(36, 91) + leaf(a, 50, 30, 24, 14, 7, LEAF2, 3) + leaf(a, 50, 30, 78, 16, 7, LEAF, -3) + tube('M50 34Q50 26 50 20', '#5a9a2e', 2.4) +
      side(31, 50, 1, -24) + side(69, 49, 1, 22) +
      uni(ring) + P(rhi, '#fff', N + op(0.75)) + C(50, 71, 4.2, a.b('#8a1036', { cx: 0.5, cy: 0.6, h: '#5a0420', s: '#b8285a' }), sw(1.6));
  });

  add('pomegranate', 'Pomegranate', (a) => {
    const crown = 'M42 36L41 26L35 19L43 22L46 15L50 21L54 15L57 22L65 19L59 26L58 36Z';
    const aril = (x, y, an) => P(`M${x} ${y - 4.2}Q${x + 3.6} ${y - 2} ${x + 2.8} ${y + 2}Q${x} ${y + 4.4} ${x - 2.8} ${y + 2}Q${x - 3.6} ${y - 2} ${x} ${y - 4.2}Z`, '#e8203a', rot(an, x, y) + sw(1.4)) + dot(x - 0.8, y - 1.6, 0.9, 0.85);
    const rg = a.b('#c8283c', { cx: 0.34, cy: 0.3, h: '#ff9278', d: 0.42 }), ag = a.b('#e01a3c', { cx: 0.35, cy: 0.3, h: '#ff7a8a', d: 0.35 });
    let arils = '', hi = '';
    for (let r = 0; r < 7; r++) for (let c = 0; c < 8; c++) {
      const x = 22 + c * 4.4 + (r % 2) * 2.2, y = 57 + r * 3.9;
      if (((x - 36) / 15.5) ** 2 + ((y - 69) / 13.5) ** 2 < 1) { arils += C(x, y, 2.5, ag, N); hi += circD(x - 0.8, y - 0.9, 0.7); }
    }
    return sh(38, 91, 52) + G(tf('translate(62 47) scale(.78) translate(-50 -60)'), P(crown, a.b('#a8283a', { cx: 0.5, cy: 0.2, d: 0.3 })) + E(50, 23.5, 5.5, 2, '#4a0a14', N) +
      a.in(P('M50 31C68 31 82 44 82 61C82 78 68 89 50 89C32 89 18 78 18 61C18 44 32 31 50 31Z', rg),
        E(30, 52, 14, 18, '#ffd08a', N + op(0.25)) + E(66, 78, 20, 10, '#4a0410', N + op(0.25))) +
      gl(30, 56, 5, 11, 15, 0.45) + dot(35, 44, 2.6)) +
      E(36, 70, 22, 19.5, rg) + E(36, 69, 18.5, 16, '#fbe2cc', N) + line('M36 54V84M21 64Q36 70 51 64', '#f8d6c0', 2.2) + arils + P(hi, '#fff', N + op(0.8)) +
      gl(26, 60, 4, 1.8, -30, 0.5) + aril(68, 88, 20) + aril(78, 86, -15);
  });

  add('avocado', 'Avocado', (a) => {
    const d = 'M50 16C41 16 37 26 36 36C35 44 24 52 24 67C24 82 36 92 50 92C64 92 76 82 76 67C76 52 65 44 64 36C63 26 59 16 50 16Z';
    const flesh = a.b('#d8ea7a', { u: [50, 66, 30], h: '#f6f3b0', s: '#8cc43e' });
    const half = (pit) => P(d, a.b('#3e6e22', { cx: 0.35, cy: 0.3, d: 0.4 })) + P(d, flesh, N + tf('translate(50 60) scale(.86) translate(-50 -60)')) +
      (pit ? C(50, 66, 14, a.b('#9a5a2a', { cx: 0.35, cy: 0.3, h: '#d89a62', d: 0.35 })) + gl(44, 60, 4, 2.4, -35, 0.7) + dot(45, 59, 1.2)
        : C(50, 66, 14, a.b('#c8d878', { cx: 0.6, cy: 0.7, h: '#e8ee9a', s: '#9ab84a' }), sw(1.4)) + shine(50, 66, 12.5, 12.5, 200, 300, 2, 0.4, '#6a8a2a'));
    return sh(38, 91) + G(tf('translate(67 49) rotate(15) scale(.74) translate(-50 -54)'), half(false)) + G(tf('translate(34 55) rotate(-13) scale(.78) translate(-50 -54)'), half(true));
  });

  add('figs', 'Figs', (a, R) => {
    const fig = 'M50 14C46 14 46 20 46 24C46 30 30 36 28 54C26 70 36 82 50 82C64 82 74 70 72 54C70 36 54 30 54 24C54 20 54 14 50 14Z';
    let seeds = '', rays = '';
    for (let i = 0; i < 18; i++) { const t = R() * Math.PI * 2, k = 0.3 + R() * 0.6, x = 50 + Math.cos(t) * 10 * k, y = 58 + Math.sin(t) * 14 * k; seeds += circD(x, y, 0.9); }
    for (let i = 0; i < 12; i++) { const an = i * 30, p = pt(50, 58, 5, 7, an), q = pt(50, 58, 14, 19, an); rays += `M${p[0]} ${p[1]}L${q[0]} ${q[1]}`; }
    return sh(36, 91) + G(tf('translate(66 44) rotate(14) scale(.72) translate(-50 -50)'),
      a.in(P(fig, a.b('#6a3068', { cx: 0.35, cy: 0.45, h: '#b880b0', d: 0.4 })), E(50, 26, 8, 12, '#7a9a3a', N + op(0.55)) + line('M40 40Q34 60 40 78M60 40Q66 60 60 78', '#3a1038', 1.4, 0.4)) +
      tube('M50 15Q51 9 54 6', '#6a7a2a', 3) + gl(38, 58, 3.5, 9, 10, 0.4)) +
      G(tf('translate(38 58) rotate(-10) scale(.8) translate(-50 -50)'),
        P(fig, a.b('#6a3068', { d: 0.3 })) + P(fig, '#fbf0d8', N + tf('translate(50 56) scale(.86) translate(-50 -56)')) +
        E(50, 58, 15, 21, a.b('#e8485e', { cx: 0.5, cy: 0.5, h: '#ff8a8a', s: '#c22848' }), N) + line(rays, '#ffd0c8', 1.2, 0.6) + P(seeds, '#f8e8a8', N) +
        tube('M50 15Q51 9 54 6', '#6a7a2a', 3));
  });

  add('dragonfruit', 'Dragon fruit', (a) => {
    const fl = a.b('#ee4a8e', { cx: 0.3, cy: 0.5, h: '#ff9ac6', d: 0.2 });
    const flap = (x1, y1, x2, y2, w, bend = 0) => P(leafD(x1, y1, x2, y2, w, bend), fl) + P(leafD(x1 + (x2 - x1) * 0.55, y1 + (y2 - y1) * 0.55, x2, y2, w * 0.5, bend * 0.5), '#9ccc3a', N);
    return sh(27) +
      flap(30, 46, 13, 33, 4.5, -2) + flap(70, 46, 87, 33, 4.5, 2) + flap(28, 66, 12, 60, 4.5, -2) + flap(72, 66, 88, 60, 4.5, 2) +
      a.in(E(50, 60, 25, 29, a.b('#e0307a', { cx: 0.35, cy: 0.3, h: '#ff94c4', d: 0.42 })), E(64, 76, 14, 12, '#6a0a3a', N + op(0.2))) +
      flap(50, 34, 50, 12, 4.5) + flap(46, 34, 34, 17, 4, 1.5) + flap(54, 34, 66, 17, 4, -1.5) +
      flap(40, 56, 32, 41, 4, -1) + flap(60, 56, 68, 41, 4, 1) + flap(50, 70, 50, 54, 4) + flap(40, 82, 32, 71, 4, -1) + flap(60, 82, 68, 71, 4, 1) +
      gl(34, 64, 3, 8, 10, 0.4);
  });

  add('papaya', 'Papaya', (a, R) => {
    const d = 'M50 10C65 10 73 30 73 52C73 76 63 91 50 91C37 91 27 76 27 52C27 30 35 10 50 10Z';
    let seeds = '';
    for (let i = 0; i < 16; i++) { const t = R() * Math.PI * 2, k = Math.sqrt(R()) * 0.85, x = 50 + Math.cos(t) * 7 * k, y = 62 + Math.sin(t) * 15 * k; seeds += C(x, y, 2.4, '#2a1a20', sw(0.8)) + dot(x - 0.8, y - 0.8, 0.7, 0.8); }
    return sh(34, 90) + G(rot(-38, 50, 52),
      P(d, a.b('#a8c43a', { cx: 0.35, cy: 0.3, h: '#e8e070', d: 0.3 })) +
      P(d, a.b('#ff8a4a', { u: [50, 56, 34], h: '#ffb070', s: '#f0703a' }), N + tf('translate(50 52) scale(.86 .9) translate(-50 -52)')) +
      E(50, 62, 10.5, 18.5, '#d8582a', sw(1.4) + sc('#c04818')) + seeds + gl(38, 38, 3.5, 12, 0, 0.45));
  });

  add('starfruit', 'Star fruit', (a) => {
    const slice = (x, y, ro, an, dark) => {
      const sk = dark ? '#d2a818' : '#e8bd22';
      return P(softStar(x, y, ro, ro * 0.5, 5, an), a.b(sk, { cx: 0.4, cy: 0.35, h: '#f8e070', d: 0.3 })) +
        P(softStar(x, y, ro * 0.84, ro * 0.42, 5, an), a.b('#fbe76a', { u: [x, y, ro], h: '#fffbd0', s: '#f2d040' }), N) +
        line(softStar(x, y, ro * 0.32, ro * 0.17, 5, an), '#e8c23a', 1.2, 0.8) +
        (() => { let s = ''; for (let k = 0; k < 5; k++) { const [px, py] = pt(x, y, ro * 0.2, ro * 0.2, an + k * 72); s += E(px, py, 0.9, 1.8, '#8a5a1a', N + rot(an + k * 72 + 90, px, py)); } return s; })();
    };
    return sh(32, 91) + slice(66, 38, 22, -72, true) + slice(44, 60, 31, -90, false) + gl(30, 50, 5, 2.4, -50, 0.55);
  });

  const cup = (cx, cy, rx, ry, depth) => `M${cx - rx} ${cy}A${rx} ${depth} 0 0 0 ${cx + rx} ${cy}A${rx} ${ry} 0 0 0 ${cx - rx} ${cy}Z`;
  add('passionfruit', 'Passion fruit', (a, R) => {
    let pulp = '';
    for (let i = 0; i < 22; i++) {
      const t = R() * Math.PI * 2, k = Math.sqrt(R()) * 0.92, x = 50 + Math.cos(t) * 25 * k, y = 47 + Math.sin(t) * 9.5 * k;
      pulp += E(x, y, 3.4, 2.4, '#ffd34a', N + op(0.9)) + E(x + 0.3, y + 0.3, 1.5, 1.1, '#1a1008', N) + dot(x - 1.2, y - 0.9, 0.6, 0.9);
    }
    return sh(32, 89) + a.in(P(cup(50, 46, 35, 15, 38), a.b('#5a2054', { cx: 0.35, cy: 0.5, h: '#a85898', d: 0.4 })),
      E(34, 62, 6, 4, '#c88ac0', N + op(0.35)) + E(60, 72, 5, 3, '#c88ac0', N + op(0.3)) + E(44, 76, 3, 2, '#c88ac0', N + op(0.3)) + E(70, 58, 4, 2.5, '#c88ac0', N + op(0.3))) +
      E(50, 46, 35, 15, '#f8ecd4') + E(50, 47, 30, 12, a.b('#f6a61a', { cx: 0.5, cy: 0.4, h: '#ffd25a', s: '#d8780a' }), N) + pulp +
      gl(28, 58, 3, 8, 30, 0.4);
  });

  add('lychees', 'Lychees', (a, R) => {
    const g = a.b('#d8304a', { cx: 0.35, cy: 0.3, h: '#ff8a8a', d: 0.4 });
    const ly = (x, y, r) => P(scallopE(x, y, r, r * 1.04, 18, 0.7), g) + dots(R, x, y, r * 0.8, r * 0.8, 16, '#8a1424', 1.1, 0.5) + gl(x - r * 0.4, y - r * 0.35, r * 0.25, r * 0.15, -40, 0.6);
    let jag = 'M33 66';
    for (let i = 1; i <= 10; i++) jag += `L${33 + i * 4.2} ${i % 2 ? 70.5 : 66}`;
    return sh(36, 91) + tube('M30 32Q28 22 22 16', '#7a5a2e', 2.2) + leaf(a, 24, 18, 8, 26, 5, LEAF2, 2) + leaf(a, 25, 17, 30, 2, 5, LEAF, -2) +
      ly(30, 46, 16) + ly(71, 42, 14) +
      P('M33 66A21 9 0 0 1 75 66Z', '#f6d8d0', sw(2)) +
      E(54, 58, 17, 17.5, a.b('#fbf8ee', { cx: 0.35, cy: 0.3, h: '#ffffff', s: '#ddd2bc' })) + E(60, 64, 9, 8, '#d8cdb4', N + op(0.35)) + gl(47, 50, 6, 3.4, -35, 0.9) + dot(61, 52, 1.4, 0.8) +
      P(jag + 'A21 21 0 0 1 33 66Z', g) + dots(R, 54, 77, 16, 7, 14, '#8a1424', 1.1, 0.45) + line('M38 78Q54 86 70 78', '#ffb0b0', 1.4, 0.5);
  });

  add('grapefruit', 'Grapefruit', (a) => {
    let segs = '';
    for (let i = 0; i < 11; i++) {
      const a0 = i * 360 / 11 + 4.5, a1 = (i + 1) * 360 / 11 - 4.5, am = (a0 + a1) / 2;
      const p = pt(50, 46, 3, 3, am), q0 = pt(50, 46, 27, 27, a0), q1 = pt(50, 46, 27, 27, a1);
      segs += `M${p[0]} ${p[1]}L${q0[0]} ${q0[1]}A27 27 0 0 1 ${q1[0]} ${q1[1]}Z`;
    }
    return sh(32, 89) + a.in(P(cup(50, 46, 35, 15, 38), a.b('#f8b23a', { cx: 0.35, cy: 0.45, h: '#ffe08a', d: 0.3 })), E(66, 72, 20, 14, '#e0602a', N + op(0.3))) +
      E(50, 46, 35, 15, '#ffd060') + E(50, 46, 32, 13.4, '#fff2e2', N) +
      G(tf('translate(50 46) scale(1 .44) translate(-50 -46)'), P(segs, a.b('#f2566a', { u: [50, 46, 28], h: '#ff8a90', s: '#e23a54' }), N)) +
      gl(30, 58, 3, 9, 25, 0.45) + gl(38, 41, 6, 1.6, 0, 0.6);
  });

  add('blackberries', 'Blackberries', (a) => {
    const g = a.b('#3a1f58', { cx: 0.35, cy: 0.3, h: '#8a62c0', d: 0.5 });
    const berry = (cx, cy, s) => {
      let d = '', hi = '';
      const rows = [[-10, 2], [-5, 3], [0, 3], [5, 3], [10, 2]];
      rows.forEach(([dy, n], r) => { for (let c = 0; c < n; c++) { const x = cx + (c - (n - 1) / 2) * 6.6 * s, y = cy + dy * 1.25 * s; d += C(x, y, 4.3 * s, g); hi += dot(x - 1.3 * s, y - 1.5 * s, 1 * s, 0.7); } });
      return uni(d) + hi + P(star(cx, cy - 15 * s, 5 * s, 2 * s, 5, -90, 0.6), '#5a8a2a', sw(1.2));
    };
    return sh(34, 91) + tube('M16 24Q46 14 82 24', '#6a4a2a', 3) + line('M28 20l-2 -4M48 16l1 -4M68 19l2 -4', '#6a4a2a', 1.6) +
      leaf(a, 60, 19, 88, 44, 9, LEAF2, -3) + tube('M31 21Q31 28 31 32', '#6a4a2a', 1.8) + tube('M56 18Q56 34 54 46', '#6a4a2a', 1.8) +
      berry(31, 52, 1.12) + berry(55, 67, 1.12) + berry(78, 66, 0.86);
  });

  add('cantaloupe', 'Cantaloupe slice', (a) => {
    let net = '';
    for (let k = -7; k <= 7; k++) net += `M${50 + k * 7} 36l16 56M${50 + k * 7} 36l-16 56`;
    let seeds = '';
    for (const an of [44, 64, 84, 104, 124, 142]) { const [x, y] = pt(50, 40, 36, 15, an); seeds += E(x, y + 2.6, 1.5, 3.4, '#fdf0d2', rot(an, x, y + 2.6) + sw(1) + sc('#c86a1a')); }
    return sh(36, 90) + G(rot(-9, 50, 60),
      a.in(P('M7 40A43 43 0 0 0 93 40L93 47A43 43 0 0 1 7 47Z', a.b('#a2a85a', { u: [50, 80, 30], h: '#c8c47a', s: '#7a8236' })), line(net, '#f2e8bc', 1.5, 0.9) + P('M7 40A43 43 0 0 0 93 40V43A43 43 0 0 1 7 43Z', '#5a6a2a', op(0.35))) +
      P('M7 40A43 43 0 0 0 93 40A43 15 0 0 1 7 40Z', '#9ccc60') +
      P('M9.5 40A40.5 40.5 0 0 0 90.5 40A40.5 15 0 0 1 9.5 40Z', '#d4ec9a', N) +
      P('M12 40A38 38 0 0 0 88 40A38 15 0 0 1 12 40Z', a.b('#ff9535', { u: [50, 40, 38], h: '#ff7a1a', s: '#ffb45e' }), N) +
      line('M7 40A43 15 0 0 0 93 40', OL, SW) + seeds + line('M24 62Q50 75 76 62', '#fff', 2.2, 0.45));
  });

  // ================= vegetables =================
  add('carrot', 'Carrot', (a) => {
    const body = 'M35 30Q35 21 50 21Q65 21 65 30C65 50 58 72 52 88Q50 93 48 88C42 72 35 50 35 30Z';
    const ridges = 'M38 38Q42 40 46 38M56 46Q60 47 62 45M40 54Q44 56 47 54M54 62Q57 63 59 61M43 70Q46 72 48 70M52 78Q54 79 55 77';
    const lf = a.b(LEAF, { cx: 0.3, cy: 0.3, l: 0.35 });
    return sh(16, 92, 42) + G(rot(28, 50, 55),
      frond(a, 46, 25, 36, 8, 3, 6, lf) + frond(a, 54, 25, 64, 9, 3, 6, lf) + frond(a, 50, 25, 50, 4, 3, 6.5, lf) +
      a.in(P(body, a.l(['#ffae4e', '#f67e14', '#d85808'], 0, 0, 1, 0)), line(ridges, '#b84a04', 1.6, 0.6) + E(43, 48, 2.6, 20, '#fff', N + op(0.3))) +
      P('M38 29Q50 33 62 29', 'none', sw(1.4) + op(0.4)));
  });

  add('tomato', 'Tomato', (a) => {
    const d = 'M50 37C62 33 81 35 86 51C90 65 80 84 62 86C56 87 54 85 50 86C46 85 44 87 38 86C20 84 10 65 14 51C19 35 38 33 50 37Z';
    return sh(34) + a.in(P(d, a.b('#ea3a26', { cx: 0.34, cy: 0.32, h: '#ff9a7a', d: 0.38 })),
      line('M50 40Q34 46 28 64M50 40Q66 46 72 64M50 40Q46 60 46 84', '#a8140a', 1.6, 0.35) + E(66, 78, 22, 10, '#5a0804', N + op(0.2))) +
      gl(27, 56, 4.5, 9, 25, 0.5) + dot(31, 47, 2.2) +
      P(star(50, 39, 17, 4, 6, -100, 0.55), a.b('#4f9e32', { cx: 0.5, cy: 0.3 }), sw(1.8)) + tube('M50 38Q49 30 53 25', '#5a9a2e', 3.2);
  });

  add('eggplant', 'Eggplant', (a) => {
    const d = 'M40 30C29 34 25 47 29 59C33 73 46 90 64 90C80 90 85 75 77 61C71 51 67 41 63 33C59 27 49 26 40 30Z';
    return sh(26, 92, 58) + a.in(P(d, a.b('#5c2a84', { cx: 0.35, cy: 0.35, h: '#b98ae2', d: 0.5 })), E(70, 80, 14, 10, '#1a0428', N + op(0.3))) +
      line('M33 50Q36 68 50 80', '#fff', 3, 0.45) + dot(38, 50, 1.8) +
      P('M33 36Q36 24 50 23Q63 23 66 33L61 44L57 35L52 46L47 35L40 44Z', a.b('#5a9a34', { cx: 0.4, cy: 0.3 })) + tube('M50 25Q46 16 40 10', '#6a8a3a', 4.5);
  });

  add('corn', 'Corn', (a) => {
    const cob = 'M50 10C60 10 64 24 64 40C64 60 60 78 50 80C40 78 36 60 36 40C36 24 40 10 50 10Z';
    const kg = a.b('#f9d23a', { cx: 0.35, cy: 0.3, h: '#fff2a0', d: 0.25 });
    let k = '';
    for (let r = 0; r < 13; r++) for (let c = -3; c <= 3; c++) k += E(50 + c * 5.6 + (r % 2 ? 0 : 0), 14 + r * 5.4, 2.6, 2.5, kg);
    const husk = a.b('#8ec84a', { cx: 0.3, cy: 0.3, h: '#cdea8a', d: 0.3 });
    return sh(26, 92) + G(rot(16, 50, 52),
      P('M50 90C34 84 28 66 30 44C40 56 44 72 50 90Z', husk) +
      a.in(P(cob, '#f2c22a'), k + E(60, 48, 6, 36, '#a86a0a', N + op(0.25)) + E(42, 40, 2.5, 22, '#fff', N + op(0.3))) +
      P('M50 92C30 86 24 66 26 48C36 58 44 74 52 92Z', husk) + P('M48 92C66 88 76 66 72 44C64 58 56 74 48 92Z', husk) +
      line('M40 74Q32 66 30 54M60 74Q68 66 71 54', '#4e8a2a', 1.3, 0.5) + line('M47 12Q44 6 40 4M51 11Q52 5 56 3', '#c8902a', 1.4));
  });

  add('broccoli', 'Broccoli', (a, R) => {
    const fl = [[30, 44, 14], [49, 33, 16], [69, 41, 14.5], [39, 55, 12], [61, 56, 12], [24, 58, 9], [77, 56, 9]];
    const shapes = fl.map(([x, y, r]) => C(x, y, r, '#000')).join('');
    let bumps = '';
    for (const [x, y, r] of fl) for (let i = 0; i < 6; i++) { const t = R() * Math.PI * 2, k = R() * 0.75; bumps += circD(x + Math.cos(t) * r * k, y + Math.sin(t) * r * k, 2.4 + R() * 1.6); }
    const g = a.b('#3f8a2e', { u: [42, 30, 40], h: '#8ed25a', s: '#2a6a22' });
    return sh(18, 92) + P('M42 90C43 80 44 72 40 62L36 54H64L60 62C56 72 57 80 58 90Z', a.l(['#b8dc7a', '#8cc254', '#6aa83c'], 0, 0, 1, 0)) +
      line('M44 62Q38 56 32 52M56 62Q62 56 68 52M50 70V52', '#6aa83c', 3.4) + line('M46 88Q48 74 45 64', '#e2f4b8', 1.4, 0.6) +
      uni(fl.map(([x, y, r]) => C(x, y, r, g)).join('')) + a.cl(shapes, P(bumps, '#2a6a22', op(0.35)) + P(bumps.replace(/M(-?[\d.]+) (-?[\d.]+)/g, (m, x, y) => `M${r1(+x + 0.8)} ${r1(+y - 0.9)}`), '#b4e27a', op(0.35))) +
      gl(42, 26, 6, 3, -25, 0.4);
  });

  const PEPPER = 'M30 36C22 40 20 54 24 66C28 80 36 88 44 86C47 85 48 82 50 82C52 82 53 85 56 86C64 88 72 80 76 66C80 54 78 40 70 36C64 32 58 36 50 34C42 36 36 32 30 36Z';
  const pepper = (a, col, hi) => a.in(P(PEPPER, a.b(col, { cx: 0.35, cy: 0.3, h: hi, d: 0.38 })),
    line('M44 85C38 70 38 50 43 38M56 85C62 70 62 50 57 38', dk(col, 0.45), 1.8, 0.45) + E(66, 74, 14, 14, dk(col, 0.6), N + op(0.2))) +
    line('M31 46Q28 58 33 72', '#fff', 3.4, 0.55) + line('M49 44Q48 56 49 66', '#fff', 2.2, 0.4) + dot(66, 46, 1.8, 0.7) +
    P('M38 36Q50 28 62 36Q56 40 50 38Q44 40 38 36Z', a.b('#4f9e32', { cx: 0.5, cy: 0.3 }), sw(1.8)) + tube('M50 35Q50 22 60 16', '#4f8a2a', 5);
  add('pepper-red', 'Red bell pepper', (a) => sh(26) + pepper(a, '#e2232c', '#ff8a7a'));
  add('pepper-yellow', 'Yellow bell pepper', (a) => sh(26) + G(tf('translate(100 0) scale(-1 1) rotate(-12 50 60)'), pepper(a, '#f7c41e', '#fff3a0')));

  add('chili', 'Chili pepper', (a) => {
    const d = 'M24 30C22 62 52 88 86 82C60 74 40 58 38 30Q31 26 24 30Z';
    return sh(26, 90, 58) + a.in(P(d, a.b('#e0201e', { cx: 0.35, cy: 0.3, h: '#ff8a6a', d: 0.38 })), E(66, 84, 20, 4, '#5a0804', N + op(0.25))) +
      line('M27 38Q30 60 50 74', '#fff', 2.6, 0.5) + dot(28, 34, 1.4, 0.7) +
      P('M21 32Q24 22 31 22Q38 22 41 32Q36 28 31 30Q26 28 21 32Z', a.b('#5a9a34', { cx: 0.4, cy: 0.3 }), sw(1.8)) + tube('M31 23Q30 14 38 9', '#5a8a2a', 4);
  });

  add('mushrooms', 'Mushrooms', (a, R) => {
    const shroom = (s) => G(s,
      P('M38 60Q36 80 34 88Q50 92 66 88Q64 80 62 60Z', a.l(['#fffaf0', '#efe0c4', '#d8c4a0'], 0, 0, 1, 0)) +
      P('M12 56C12 32 31 18 50 18C69 18 88 32 88 56Q88 62 80 62H20Q12 62 12 56Z', a.b('#a8653a', { cx: 0.38, cy: 0.25, h: '#e2ab78', d: 0.38 })) +
      P('M20 62Q50 72 80 62Q72 58 50 58Q28 58 20 62Z', '#e8d6b4', sw(1.8)) + line('M30 62L34 65M40 61L42 66M50 61V67M60 61L58 66M70 62L66 65', '#a8906a', 1.1, 0.8) +
      dots(R, 50, 34, 26, 10, 10, '#f4d6b0', 1.2, 0.55) + gl(34, 32, 8, 4, -30, 0.45) + dot(30, 39, 1.8, 0.7));
    return sh(28, 92, 46) + sh(14, 92, 78) + shroom(tf('translate(-6 0) scale(.86) translate(4 14)')) + shroom(tf('translate(60 48) scale(.44)'));
  });

  add('onion', 'Onion', (a) => {
    const d = 'M50 13Q52 22 55 27C71 34 84 46 84 62C84 78 70 88 50 88C30 88 16 78 16 62C16 46 29 34 45 27Q48 22 50 13Z';
    return sh(30, 92) + line('M44 88l-3 4M48 89l-1 4.5M52 89l1 4.5M56 88l3 4', '#d8c08a', 1.6) +
      a.in(P(d, a.b('#d88a2e', { cx: 0.36, cy: 0.4, h: '#ffd48c', d: 0.36 })),
        line('M47 26Q24 46 34 88M50 27Q40 54 46 88M53 27Q66 54 60 88M56 27Q80 46 70 88', '#8a4a12', 1.4, 0.45) + line('M45 30Q30 46 30 66', '#fff3cc', 1.4, 0.5) + E(66, 78, 18, 10, '#5a2a04', N + op(0.2))) +
      gl(28, 60, 4, 10, 15, 0.45) + dot(32, 50, 1.8) + P('M48 15Q50 10 52 15L53 22Q50 24 47 22Z', '#b87a3a', sw(1.4));
  });

  add('garlic', 'Garlic', (a) => {
    const d = 'M44 14Q46 22 49 27C62 30 70 40 72 52C76 62 72 82 58 87C52 90 36 90 30 87C16 82 12 62 16 52C18 40 27 30 39 27Q42 22 44 14Z';
    const g = a.b('#f7efe0', { cx: 0.36, cy: 0.35, h: '#ffffff', s: '#d6c4a8' });
    return sh(32, 92, 50) + line('M38 88l-2 4M42 89v4.5M46 89l2 4', '#c8b088', 1.5) +
      a.in(P(d, g), line('M42 30Q24 50 32 87M44 30Q38 58 44 88M46 30Q62 54 56 88', '#b89a72', 1.5, 0.6) + line('M30 44Q26 60 30 74M58 44Q64 60 62 76', '#b484b0', 2.4, 0.45) + E(56, 80, 16, 8, '#6a5030', N + op(0.15))) +
      gl(26, 58, 3.5, 9, 15, 0.6) + P('M42 16Q44 11 46 16L47 23Q44 25 41 23Z', '#d8c4a0', sw(1.4)) +
      P('M70 90C66 82 70 66 80 60Q86 70 88 80C88 88 80 92 70 90Z', g) + line('M80 61Q76 74 76 89', '#b89a72', 1.3, 0.6) + line('M84 70Q86 78 84 84', '#b484b0', 1.8, 0.45);
  });

  add('potato', 'Potato', (a, R) => {
    const d = 'M18 54C15 38 32 29 50 31C64 29 84 34 86 52C88 67 74 80 55 79C38 81 21 72 18 54Z';
    const eye = (x, y, an) => line(`M${x - 2.4} ${y}Q${x} ${y + 2} ${x + 2.4} ${y}`, '#7a5228', 1.4, 0.85) + C(x, y + 0.4, 0.8, '#6a4220', N + rot(an, x, y));
    return sh(34, 87) + G(rot(-12, 52, 55), a.in(P(d, a.b('#cc9a5c', { cx: 0.36, cy: 0.32, h: '#f2d29c', d: 0.38 })),
      dots(R, 52, 55, 30, 20, 28, '#8a5a2a', 0.8, 0.55) + E(64, 72, 24, 10, '#4a2a0a', N + op(0.2))) +
      eye(36, 46, 0) + eye(60, 42, 0) + eye(70, 62, 0) + eye(44, 66, 0) + eye(28, 60, 0) + gl(32, 42, 7, 3, -20, 0.5));
  });

  add('pumpkin', 'Pumpkin', (a) => {
    const g = a.b('#f08a22', { cx: 0.36, cy: 0.3, h: '#ffc674', d: 0.36 });
    return sh(38, 91) + tube('M54 36Q62 22 74 22', '#6a8a2a', 1.6) + leaf(a, 60, 30, 84, 20, 7, LEAF, -3) +
      E(22, 64, 13, 22, g) + E(78, 64, 13, 22, g) + E(35, 63, 15, 25, g) + E(65, 63, 15, 25, g) + E(50, 62, 14, 27, g) +
      line('M42 46Q40 62 43 82M58 46Q60 62 57 82', '#fff', 1.8, 0.35) + gl(26, 60, 2.5, 9, 10, 0.4) +
      tube('M50 37Q50 28 46 21', '#7a6a2e', 6.5) + line('M48 34Q47.5 28 45 23', '#b8a060', 1.4, 0.6) + line('M45 36Q32 30 30 22Q30 16 36 18', '#6a8a2a', 1.6);
  });

  add('radishes', 'Radishes', (a) => {
    const g = a.l([[0, '#f2507a'], [0.55, '#d81e52'], [0.82, '#f6c8d6'], [1, '#fff6f8']], 0, 0, 0, 1);
    const bulb = (x, y, r, an) => G(rot(an, x, y), tube(`M${x} ${r1(y + r)}Q${x + 1} ${r1(y + r + 8)} ${x - 2} ${r1(y + r + 15)}`, '#fbeef2', 1.3) +
      P(`M${x} ${r1(y - r)}C${r1(x + r * 1.4)} ${r1(y - r)} ${r1(x + r * 1.1)} ${r1(y + r * 0.8)} ${x} ${r1(y + r * 1.15)}C${r1(x - r * 1.1)} ${r1(y + r * 0.8)} ${r1(x - r * 1.4)} ${r1(y - r)} ${x} ${r1(y - r)}Z`, g) +
      gl(x - r * 0.45, y - r * 0.15, r * 0.18, r * 0.42, 12, 0.5) + dot(x - r * 0.35, y - r * 0.55, 1.6));
    const st = '#c8406a';
    return sh(30, 92) + tube('M36 46Q32 34 24 22', st, 2) + tube('M38 46Q42 32 46 18', st, 2) + tube('M62 52Q60 36 58 22', st, 2) + tube('M64 52Q72 38 80 28', st, 2) +
      leaf(a, 24, 24, 12, 6, 6.5, LEAF, 2, 0, '#f08aa8') + leaf(a, 46, 20, 44, 2, 6.5, LEAF2, -1, 0, '#f08aa8') + leaf(a, 58, 24, 64, 6, 6, LEAF, 1, 0, '#f08aa8') + leaf(a, 80, 30, 94, 16, 6, LEAF2, -2, 0, '#f08aa8') +
      bulb(37, 60, 15, -12) + bulb(64, 66, 14, 14);
  });

  add('cucumber', 'Cucumber', (a, R) => {
    const body = 'M12 52C12 42 20 40 30 40H70C80 40 88 42 88 52C88 62 80 64 70 64H30C20 64 12 62 12 52Z';
    const slice = (x, y, r) => C(x, y + 2, r, '#2f6a22') + C(x, y, r, '#3a8a2a') + C(x, y, r - 2.2, a.b('#d8f0a8', { cx: 0.5, cy: 0.5, h: '#f2fce0', s: '#b4dc80' }), N) +
      P(`M${x} ${r1(y - r * 0.45)}Q${r1(x + r * 0.5)} ${y} ${x} ${r1(y + r * 0.45)}Q${r1(x - r * 0.5)} ${y} ${x} ${r1(y - r * 0.45)}Z`, '#eef8d0', N) +
      [0, 120, 240].map((an) => { const [px, py] = pt(x, y, r * 0.3, r * 0.3, an - 90); return E(px, py, 0.9, 1.8, '#f8fbe8', sc('#a8c878') + sw(0.6) + rot(an, px, py)); }).join('') + gl(x - r * 0.35, y - r * 0.4, r * 0.3, r * 0.14, -35, 0.7);
    return sh(36, 90) + G(rot(-30, 50, 52), a.in(P(body, a.l(['#5aa83a', '#2f7d2a', '#1f5a1e'], 0, 0, 0, 1)),
      line('M14 47H86M14 55H86', '#9ad46a', 2.2, 0.4) + dots(R, 50, 52, 36, 10, 30, '#d8f0a8', 0.8, 0.6)) + line('M24 45H70', '#fff', 2.4, 0.45) + E(89, 52, 2, 5, '#8a9a3a', sw(1.4))) +
      slice(66, 76, 13) + slice(84, 84, 10);
  });

  add('peapod', 'Pea pod', (a) => {
    const pea = a.b('#6cc23a', { cx: 0.35, cy: 0.3, h: '#d8f8a0', d: 0.35 });
    let peas = '';
    for (const [x, y] of [[24, 49], [37, 52], [50, 53], [63, 52], [76, 48]]) peas += C(x, y, 7.2, pea) + dot(x - 2.4, y - 2.6, 1.6, 0.8);
    return sh(36, 84) + P('M8 46C24 30 70 26 90 40C80 56 54 64 34 62C22 60 14 54 8 46Z', a.b('#5a9a2e', { cx: 0.5, cy: 0.3, d: 0.3 })) + peas +
      P('M8 46C26 60 62 62 90 40C84 64 60 76 36 72C22 70 12 58 8 46Z', a.b('#8ed04a', { cx: 0.4, cy: 0.2, h: '#d0f090', d: 0.3 })) + line('M20 60Q46 72 78 58', '#e0f8b0', 1.6, 0.6) +
      P(star(89, 40, 6, 2.4, 5, -90), '#4f8a2a', sw(1.4)) + line('M90 38Q94 28 88 24Q82 22 84 28', '#5a9a2e', 1.8);
  });

  add('lettuce', 'Lettuce', (a) => {
    const g1 = a.b('#4f9e32', { cx: 0.4, cy: 0.3, h: '#9ad85a', d: 0.3 }), g2 = a.b('#86cc4a', { cx: 0.4, cy: 0.3, h: '#d4f29a', d: 0.25 }), g3 = a.b('#c4ea86', { cx: 0.45, cy: 0.35, h: '#f4fcd8', d: 0.2 });
    return sh(38, 91) +
      P(scallopE(28, 62, 20, 22, 10, 1.6), g1, rot(-25, 28, 62)) + P(scallopE(72, 62, 20, 22, 10, 1.6), g1, rot(25, 72, 62)) + P(scallopE(50, 46, 28, 20, 12, 1.6), g1) +
      P(scallopE(50, 62, 30, 25, 14, 1.8), g2) + line('M50 86Q34 70 26 54M50 86Q66 70 74 54M50 86V44', '#e8f8c8', 1.6, 0.6) +
      P(scallopE(50, 58, 17, 16, 10, 1.5), g3) + line('M50 72Q44 64 42 54M50 72Q56 64 58 54', '#9acc5a', 1.3, 0.6) + gl(40, 50, 5, 2.4, -30, 0.6);
  });

  add('beet', 'Beetroot', (a) => {
    const d = 'M50 40C66 40 78 50 76 64C74 76 62 82 56 86Q53 88 52 94Q50 88 46 86C38 82 25 76 24 64C22 50 34 40 50 40Z';
    const st = '#c82a5a';
    return sh(26, 93) + tube('M46 42Q36 30 26 20', st, 2.4) + tube('M50 41Q50 26 52 12', st, 2.4) + tube('M54 42Q64 30 76 22', st, 2.4) +
      leaf(a, 28, 23, 10, 6, 8, LEAF2, 2, 0, '#e0507a') + leaf(a, 76, 24, 92, 6, 8, LEAF2, -2, 0, '#e0507a') + leaf(a, 52, 16, 50, 0, 6.5, LEAF, 0, 0, '#e0507a') +
      a.in(P(d, a.b('#8e1a4a', { cx: 0.35, cy: 0.3, h: '#e45a8e', d: 0.45 })), line('M30 54Q50 50 70 56M28 66Q50 62 74 68M34 76Q50 74 66 78', '#5a0628', 1.3, 0.35)) +
      gl(34, 56, 4, 8, 20, 0.45) + dot(38, 48, 1.8);
  });

  add('artichoke', 'Artichoke', (a) => {
    const g = a.b('#86ac5e', { cx: 0.45, cy: 0.25, h: '#d0e6a0', d: 0.35 });
    const bg = a.l([[0, '#c4dc94'], [0.45, '#8cb262'], [1, '#56803c']], 0, 0, 0, 1);
    const br = (x, by, w, h, an) => G(rot(an, x, by),
      P(`M${r1(x - w / 2)} ${r1(by)}C${r1(x - w / 2)} ${r1(by - h * 0.55)} ${r1(x - w * 0.2)} ${r1(by - h * 0.8)} ${r1(x)} ${r1(by - h)}C${r1(x + w * 0.2)} ${r1(by - h * 0.8)} ${r1(x + w / 2)} ${r1(by - h * 0.55)} ${r1(x + w / 2)} ${r1(by)}Q${r1(x)} ${r1(by + 3)} ${r1(x - w / 2)} ${r1(by)}Z`, bg, sw(1.9)) +
      P(`M${r1(x - w * 0.16)} ${r1(by - h * 0.78)}C${r1(x - w * 0.06)} ${r1(by - h * 0.9)} ${r1(x)} ${r1(by - h * 0.96)} ${r1(x)} ${r1(by - h * 0.96)}C${r1(x)} ${r1(by - h * 0.96)} ${r1(x + w * 0.06)} ${r1(by - h * 0.9)} ${r1(x + w * 0.16)} ${r1(by - h * 0.78)}Z`, '#8a4a86', N + op(0.6)) +
      line(`M${r1(x)} ${r1(by - h * 0.7)}V${r1(by - h * 0.15)}`, '#e2f0c4', 1.1, 0.55));
    return sh(26, 93) + tube('M50 84Q51 89 55 93', '#7a9a4e', 6) + E(50, 58, 26, 29, '#4e7a36') +
      br(50, 34, 13, 16, 0) +
      br(41, 43, 15, 17, -14) + br(59, 43, 15, 17, 14) +
      br(31, 54, 16, 18, -30) + br(50, 52, 16, 18, 0) + br(69, 54, 16, 18, 30) +
      br(26, 66, 16, 18, -40) + br(40, 64, 16, 19, -12) + br(60, 64, 16, 19, 12) + br(74, 66, 16, 18, 40) +
      br(32, 77, 17, 18, -28) + br(50, 75, 17, 19, 0) + br(68, 77, 17, 18, 28) +
      br(41, 87, 16, 15, -12) + br(59, 87, 16, 15, 12) + gl(40, 36, 4, 2, -30, 0.5);
  });

  add('asparagus', 'Asparagus', (a) => {
    const sp = [[22, 10, 40, 90], [34, 6, 44, 90], [46, 4, 48, 90], [58, 6, 52, 90], [70, 10, 56, 90], [80, 16, 60, 90], [28, 18, 42, 90]];
    const tip = a.b('#5a8a2e', { cx: 0.4, cy: 0.3, h: '#a8d070', d: 0.3 });
    let s = '';
    for (const [tx, ty, bx, by] of sp) {
      const dx = tx - bx, dy = ty - by, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      s += tube(`M${bx} ${by}L${tx} ${ty}`, '#8cc456', 6) + line(`M${bx - 1.4} ${by}L${r1(tx - 1.4)} ${r1(ty + 6)}`, '#d4f0a0', 1.3, 0.6);
      for (const t of [0.35, 0.55, 0.72]) { const x = bx + dx * t, y = by + dy * t; s += line(`M${r1(x - 3)} ${r1(y + 3)}L${r1(x)} ${r1(y)}L${r1(x + 3)} ${r1(y + 3)}`, '#5a8a2e', 1.2, 0.7); }
      s += P(leafD(tx - ux * 9, ty - uy * 9, tx + ux * 2, ty + uy * 2, 2.4), tip) + line(`M${r1(tx - ux * 6 - 2)} ${r1(ty - uy * 6)}l2 -2l2 2`, '#8a5aa0', 1.1, 0.7);
    }
    return sh(18, 92) + s + P('M36 58Q50 63 64 58V66Q50 71 36 66Z', a.l(['#e8504a', '#b02a3a'], 0, 0, 0, 1), sw(2)) + line('M38 61Q50 65 62 61', '#ffb0a0', 1.2, 0.6);
  });

  add('sweetpotato', 'Sweet potato', (a, R) => {
    const d = 'M8 60C12 50 30 36 52 36C66 36 76 40 80 46L80 70C72 74 60 76 46 74C30 72 16 66 8 60Z';
    return sh(36, 84) + G(rot(-14, 50, 58),
      line('M8 60Q4 62 2 60M30 72l-2 4M54 75l1 4', '#8a3a4a', 1.4) +
      a.in(P(d, a.b('#a8485a', { cx: 0.4, cy: 0.3, h: '#e48c90', d: 0.38 })), line('M30 44Q26 56 30 70M50 38Q46 56 52 74M66 40Q62 56 66 74', '#6a1a2a', 1.3, 0.35) + dots(R, 44, 56, 30, 14, 16, '#5a1424', 0.8, 0.5)) +
      E(80, 58, 7, 12.5, a.b('#ff9a3a', { cx: 0.4, cy: 0.4, h: '#ffcf80', d: 0.2 })) + E(80, 58, 4, 8, '#ffc070', N + op(0.6)) +
      gl(34, 46, 8, 2.6, -14, 0.45));
  });

  add('cauliflower', 'Cauliflower', (a, R) => {
    const lf = a.b('#5aa040', { cx: 0.4, cy: 0.2, h: '#a8d878', d: 0.3 });
    const fl = [[34, 46, 13], [50, 38, 15], [66, 46, 13], [42, 55, 12], [58, 55, 12], [26, 56, 9], [74, 56, 9]];
    const head = a.b('#fbf3dc', { u: [44, 34, 36], h: '#ffffff', s: '#e0cfa4' });
    let crev = '', bumps = '';
    for (const [x, y, r] of fl) { const p = pt(x, y, r * 0.78, r * 0.78, 20), q = pt(x, y, r * 0.78, r * 0.78, 130); crev += `M${p[0]} ${p[1]}A${r1(r * 0.78)} ${r1(r * 0.78)} 0 0 1 ${q[0]} ${q[1]}`; for (let i = 0; i < 3; i++) { const t = R() * Math.PI * 2, k = 0.25 + R() * 0.4; bumps += circD(x + Math.cos(t) * r * k, y + Math.sin(t) * r * k, 2.6 + R() * 1.2); } }
    return sh(38, 91) + leaf(a, 46, 76, 12, 44, 10, LEAF2, 4, lf, '#e0f0c0') + leaf(a, 54, 76, 88, 44, 10, LEAF2, -4, lf, '#e0f0c0') +
      uni(fl.map(([x, y, r]) => C(x, y, r, head)).join('')) + a.cl(fl.map(([x, y, r]) => C(x, y, r, '#000')).join(''), line(crev, '#d8c494', 1.6, 0.7) + P(bumps, '#ead9b2', op(0.55))) + fl.map(([x, y, r]) => dot(x - r * 0.35, y - r * 0.4, r * 0.16, 0.8)).join('') +
      leaf(a, 48, 86, 14, 62, 10, LEAF, 2, lf, '#e8f4d0') + leaf(a, 52, 86, 86, 62, 10, LEAF, -2, lf, '#e8f4d0') + leaf(a, 50, 90, 50, 62, 8, LEAF, 0, lf, '#e8f4d0') +
      gl(42, 32, 6, 3, -25, 0.6);
  });

  add('leek', 'Leek', (a) => {
    const stalk = a.l(['#f6f8ea', '#f2f6dc', '#c8e08a', '#8ac04e'], 0, 1, 0, 0);
    return sh(24, 92, 40) + G(rot(18, 50, 50),
      leaf(a, 46, 50, 26, 12, 8, LEAF2, 5) + leaf(a, 54, 50, 74, 13, 8, LEAF2, -5) + leaf(a, 50, 52, 50, 6, 8.5, '#3e8a3a') +
      line('M42 87l-4 5M47 88l-1.5 6M53 88l1.5 6M58 87l4 5', '#c8b890', 1.6) +
      P('M39 40L50 48L61 40V82Q61 89 50 89Q39 89 39 82Z', stalk) + line('M44 50V82', '#fff', 2.6, 0.65) + line('M56 50V82', '#c8d8a0', 1.4, 0.6) + line('M41 72Q50 75 59 72', '#d8e4b8', 1.2, 0.6));
  });

  add('ginger', 'Ginger root', (a) => {
    const g = a.b('#d8a35a', { u: [40, 44, 46], h: '#f4d39a', s: '#a87038' });
    const parts = E(48, 60, 28, 13, g, rot(-8, 48, 60)) + E(26, 48, 10, 8, g, rot(-40, 26, 48)) + E(58, 42, 9, 14, g, rot(18, 58, 42)) +
      E(76, 52, 12, 9, g, rot(-20, 76, 52)) + E(36, 74, 9, 7, g, rot(30, 36, 74)) + E(68, 70, 9, 7, g, rot(-30, 68, 70));
    return sh(36, 88) + uni(parts) +
      line('M32 54Q34 60 32 66M46 50Q48 58 46 68M62 54Q64 60 62 66M54 36Q58 38 62 36M70 48Q72 52 70 56M22 44Q26 46 28 42', '#8a5a24', 1.3, 0.55) +
      E(58, 29.5, 5, 3, '#f8dc7a', rot(18, 58, 29.5) + sw(1.6)) + E(86.5, 48.5, 3.2, 4.6, '#f8dc7a', rot(-20, 86.5, 48.5) + sw(1.6)) +
      gl(40, 53, 8, 2.4, -10, 0.5);
  });

  add('olives', 'Olives', (a) => {
    const lf = a.b('#7a9a62', { cx: 0.35, cy: 0.3, h: '#c8d8b0', d: 0.3 });
    const gr = a.b('#8aa83a', { cx: 0.35, cy: 0.3, h: '#dcec90', d: 0.4 }), bk = a.b('#3e2a48', { cx: 0.35, cy: 0.3, h: '#9a7aa8', d: 0.5 });
    const olive = (x, y, g, an) => G(rot(an, x, y), E(x, y, 10, 13.5, g) + gl(x - 4, y - 4, 2.4, 4.5, 15, 0.6) + dot(x - 3.5, y - 7, 1.2, 0.8));
    return sh(34, 91) + tube('M8 30Q46 20 92 26', '#6a5a3a', 2.6) +
      leaf(a, 20, 28, 6, 46, 3.6, '#7a9a62', 0, lf, '#e8f0dc') + leaf(a, 30, 25, 44, 6, 3.6, '#7a9a62', 0, lf, '#e8f0dc') + leaf(a, 64, 23, 80, 6, 3.6, '#7a9a62', 0, lf, '#e8f0dc') + leaf(a, 84, 25, 96, 42, 3.6, '#7a9a62', 0, lf, '#e8f0dc') +
      line('M32 25Q32 34 30 42M54 22Q56 38 56 52M74 24Q76 34 74 40', '#6a5a3a', 1.6) +
      olive(30, 54, gr, 10) + olive(74, 52, gr, -12) + olive(55, 66, bk, 0) + leaf(a, 46, 22, 40, 44, 3.6, '#7a9a62', 0, lf, '#e8f0dc');
  });

  add('peanuts', 'Peanuts', (a) => {
    const d = 'M0 -21C8 -21 10.5 -14 9.5 -8.5C8.8 -4 6.5 -2 6.5 0C6.5 2 8.8 4 9.5 8.5C10.5 14 8 21 0 21C-8 21 -10.5 14 -9.5 8.5C-8.8 4 -6.5 2 -6.5 0C-6.5 -2 -8.8 -4 -9.5 -8.5C-10.5 -14 -8 -21 0 -21Z';
    const g = a.b('#e2b878', { cx: 0.35, cy: 0.3, h: '#fae4b4', d: 0.32 });
    let net = '';
    for (let k = -5; k <= 5; k++) net += `M${k * 4 - 12} -22l24 44M${k * 4 + 12} -22l-24 44`;
    const nut = (x, y, an, s) => G(tf(`translate(${x} ${y}) rotate(${an}) scale(${s})`), a.in(P(d, g), line(net, '#b08648', 0.9, 0.5) + line('M-4 -20Q-6 0 -4 20M4 -20Q6 0 4 20', '#a87a3a', 1, 0.6)) + E(-4, -10, 1.6, 6, '#fff', N + op(0.45)));
    return sh(34, 90) + nut(36, 54, -30, 1.4) + nut(64, 56, 32, 1.4);
  });

  FM.decks.register({
    id: 'fruit',
    name: 'Fruit Market',
    blurb: 'Fresh, juicy fruit and veg from the market stall.',
    accent: '#e5483a',
    faceBg: 'linear-gradient(165deg,#fffaf1 0%,#fcf0da 52%,#f2ddb9 100%)',
    fullBleed: false,
    build() {
      return L.map(([key, label, fn]) => {
        const a = Art(), body = fn(a, rng(seedOf(key))), defs = a.defs();
        return {
          key, label,
          svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${defs ? '<defs>' + defs + '</defs>' : ''}<g stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round" fill="none">${body}</g></svg>`,
        };
      });
    },
  });
})();
