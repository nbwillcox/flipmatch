/* FlipMatch - "Sweet Shop" deck: desserts and candy, every face drawn in code (100% original). See DESIGN.md "Deck API". */
window.FM = window.FM || {};
(function () {
  'use strict';
  if (!FM.decks) return;

  // ---------- tiny SVG kit ----------
  const OL = '#4a2a2c', SW = 2.5;
  const r1 = (n) => Math.round(n * 10) / 10;
  const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const lt = (c, t) => mix(c, '#ffffff', t), dk = (c, t) => mix(c, '#3a1426', t);
  const N = ' stroke="none"', SO = ` stroke="${OL}"`;
  const sw = (w) => ` stroke-width="${w}"`, op = (o) => ` opacity="${o}"`, sc = (c) => ` stroke="${c}"`;
  const rot = (a, x, y) => ` transform="rotate(${a} ${x} ${y})"`;
  const E = (cx, cy, rx, ry, f, x = '') => `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${f}"${x}/>`;
  const C = (cx, cy, r, f, x = '') => `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="${f}"${x}/>`;
  const P = (d, f, x = '') => `<path d="${d}" fill="${f}"${x}/>`;
  const G = (attr, s) => `<g${attr}>${s}</g>`;
  const mir = (s) => `<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`;
  const uni = (s) => G(sw(SW * 2), s) + G(N, s);
  const tube = (d, col, w) => P(d, 'none', sw(w + SW * 2)) + P(d, 'none', sc(col) + sw(w));
  const sh = (rx, cy = 93) => E(50, cy, rx, 3.6, '#7a3550', N + op(0.13));
  const gl = (x, y, rx, ry, a = -30, o = 0.55) => E(x, y, rx, ry, '#fff', N + op(o) + rot(a, r1(x), r1(y)));
  const line = (d, col, w, o = 1) => P(d, 'none', sc(col) + sw(w) + (o < 1 ? op(o) : ''));
  const SPR = ['#ff5f8f', '#ffd23f', '#4fc3f7', '#7ddc6b', '#b18cf2', '#ffffff', '#ff9f43'];

  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const seedOf = (k) => { let h = 2166136261; for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619); return h >>> 0; };
  // sprinkles scattered inside an ellipse (deterministic)
  function sprinkles(R, cx, cy, rx, ry, n, cols = SPR, len = 4.2, w = 1.9) {
    const by = {};
    for (let i = 0; i < n; i++) {
      const t = R() * Math.PI * 2, d = Math.sqrt(R()), x = cx + Math.cos(t) * rx * d, y = cy + Math.sin(t) * ry * d, a = R() * Math.PI, c = cols[i % cols.length];
      by[c] = (by[c] || '') + `M${r1(x - Math.cos(a) * len / 2)} ${r1(y - Math.sin(a) * len / 2)}l${r1(Math.cos(a) * len)} ${r1(Math.sin(a) * len)}`;
    }
    return Object.keys(by).map((c) => line(by[c], c, w)).join('');
  }
  function dots(R, cx, cy, rx, ry, n, col, r = 1) {
    let d = '';
    for (let i = 0; i < n; i++) { const t = R() * Math.PI * 2, k = Math.sqrt(R()); d += C(cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k, r * (0.7 + R() * 0.6), col, N); }
    return d;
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
  function spiralE(cx, cy, r0, r9, turns, a0 = 0, ky = 1) {
    const n = Math.round(turns * 18); let d = '';
    for (let i = 0; i <= n; i++) {
      const t = a0 + i / n * turns * Math.PI * 2, r = r0 + (r9 - r0) * i / n;
      d += (i ? 'L' : 'M') + r1(cx + r * Math.cos(t)) + ' ' + r1(cy + r * Math.sin(t) * ky);
    }
    return d;
  }
  function star(cx, cy, ro, ri, n = 5, a0 = -90) {
    let d = '';
    for (let i = 0; i < n * 2; i++) { const t = (a0 + i * 180 / n) * Math.PI / 180, r = i % 2 ? ri : ro; d += (i ? 'L' : 'M') + r1(cx + r * Math.cos(t)) + ' ' + r1(cy + r * Math.sin(t)); }
    return d + 'Z';
  }
  function leaf(x1, y1, x2, y2, w) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w * 2, ny = dx / L * w * 2;
    return `M${r1(x1)} ${r1(y1)}Q${r1(mx + nx)} ${r1(my + ny)} ${r1(x2)} ${r1(y2)}Q${r1(mx - nx)} ${r1(my - ny)} ${r1(x1)} ${r1(y1)}Z`;
  }
  // vertical pleat lines for paper liners (trapezoid top x0..x1 at y0, bottom x2..x3 at y1)
  function pleats(x0, x1, y0, x2, x3, y1, n) {
    let d = '';
    for (let i = 1; i < n; i++) { const t = i / n; d += `M${r1(x0 + (x1 - x0) * t)} ${y0}L${r1(x2 + (x3 - x2) * t)} ${y1}`; }
    return d;
  }
  const berry = (x, y, r, c = '#4b57b5') => C(x, y, r, c, sw(1.4)) + C(x - r * 0.35, y - r * 0.35, r * 0.3, '#fff', N + op(0.6));
  const cherry = (a, x, y, r = 6) => P(`M${x} ${r1(y - r + 1)}Q${r1(x + 2)} ${r1(y - r - 6)} ${r1(x + 7)} ${r1(y - r - 9)}`, 'none', sw(1.8)) + C(x, y, r, a.b('#e8344a', { l: 0.5 })) + gl(x - r * 0.35, y - r * 0.35, r * 0.32, r * 0.2, -40, 0.75);

  function Art() {
    let defs = '', n = 0;
    const id = () => 's' + n++;
    const a = {
      defs: () => defs,
      b(c, o = {}) {
        const i = id(), h = o.h || lt(c, o.l === undefined ? 0.42 : o.l), s = o.s || dk(c, o.d === undefined ? 0.2 : o.d);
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
      in(el, inner) {
        const bare = el.replace(/ fill="[^"]*"/, '');
        return el.replace('/>', N + '/>') + a.cl(bare, inner) + el.replace(/ fill="[^"]*"/, ' fill="none"');
      },
    };
    return a;
  }

  const L = [];
  const add = (key, label, fn) => L.push([key, label, fn]);

  // ================= sweets =================
  add('cupcake', 'Cupcake', (a, R) => {
    const fd = 'M21 59Q18 50 29 48Q25 40 35 37Q33 28 45 27Q49 19 56 25Q67 27 65 37Q75 39 71 48Q82 50 79 59Q66 65 50 64Q34 65 21 59Z';
    return sh(24) + a.in(P('M25 58L32 90H68L75 58Z', a.l(['#86dcd4', '#3cb0a6'])), line(pleats(25, 75, 58, 32, 68, 90, 7), '#2f968d', 1.6) + P('M25 58H75V64H25Z', '#2f968d', op(0.35))) +
      P(fd, a.b('#f9a8c9', { u: [40, 30, 40] })) + line('M29 48Q50 55 71 48M35 37Q50 43 65 37M45 27Q50 31 56 26', '#e57aa6', 1.8) +
      sprinkles(R, 50, 52, 23, 5, 9) + sprinkles(R, 50, 41, 15, 3.5, 6) + gl(32, 52, 4, 2, -15, 0.6) + gl(40, 33, 3.5, 1.8, -25, 0.6) + cherry(a, 55, 20, 6.5);
  });

  add('muffin', 'Blueberry muffin', (a) => {
    const dome = 'M18 60Q13 46 27 38Q32 22 50 22Q68 22 73 38Q87 46 82 60Q74 66 50 65Q26 66 18 60Z';
    return sh(24) + a.in(P('M27 58L33 90H67L73 58Z', a.l(['#cdb9f0', '#9a80d6'])), line(pleats(27, 73, 58, 33, 67, 90, 7), '#8169c0', 1.6)) +
      a.in(P(dome, a.b('#ebb562', { cx: 0.4, cy: 0.25 })), P('M10 58Q50 70 90 58V70H10Z', '#c98a3e', op(0.5)) + C(30, 34, 1.4, '#fff3d6') + C(44, 28, 1.2, '#fff3d6') + C(62, 30, 1.4, '#fff3d6') + C(70, 42, 1.2, '#fff3d6') + C(52, 44, 1.3, '#fff3d6')) +
      berry(36, 45, 4.6) + berry(55, 35, 4.4) + berry(66, 51, 4.6) + berry(46, 56, 4.2) + berry(26, 55, 3.8) + berry(76, 57, 3.6) + gl(38, 30, 6, 3, -25, 0.4);
  });

  add('donut', 'Frosted donut', (a, R) => {
    const hole = 'M35 52a15 15 0 1 0 30 0a15 15 0 1 0 -30 0Z';
    return sh(32) + P('M12 52a38 38 0 1 0 76 0a38 38 0 1 0 -76 0Z M38 52a12 12 0 1 0 24 0a12 12 0 1 0 -24 0Z', a.b('#e6a662', { cx: 0.5, cy: 0.5, r: 0.55, h: '#c47c3a', s: '#d8914a' }), ' fill-rule="evenodd"') +
      P(scallopE(50, 52, 32, 31, 13, 2.4) + hole, a.b('#f78fb9', { cx: 0.35, cy: 0.3 }), ' fill-rule="evenodd"' + sw(2)) +
      sprinkles(R, 50, 52, 28, 27, 26, SPR, 4.4, 2) + gl(30, 36, 7, 3, -40, 0.55) + gl(62, 44, 3, 1.4, 40, 0.5);
  });

  add('macarons', 'Macarons', (a) => {
    const mac = (cx, cy, w, col) => {
      const h = w * 0.3, x0 = cx - w / 2, x1 = cx + w / 2, g = a.b(col, { cx: 0.35, cy: 0.2 });
      return P(`M${x0 + 1} ${cy + 5}Q${x0 + 1} ${r1(cy + 5 + h * 0.8)} ${cx} ${r1(cy + 5 + h * 0.8)}Q${x1 - 1} ${r1(cy + 5 + h * 0.8)} ${x1 - 1} ${cy + 5}Z`, g) +
        P(`M${x0 + 2} ${cy - 0.5}H${x1 - 2}V${cy + 5.5}H${x0 + 2}Z`, '#fff6e9', sw(1.8)) +
        P(`M${x0} ${cy}Q${x0} ${r1(cy - h)} ${cx} ${r1(cy - h)}Q${x1} ${r1(cy - h)} ${x1} ${cy}Z`, g) +
        line(`M${x0 + 2} ${cy - 1.5}h${r1(w - 4)}`, dk(col, 0.15), 2.2, 0.6) + gl(cx - w * 0.22, cy - h * 0.6, w * 0.12, h * 0.16, -12, 0.6);
    };
    return sh(32) + mac(50, 76, 62, '#c7a7ee') + mac(50, 53, 56, '#8fdcc0') + mac(50, 31, 50, '#f8a2bf');
  });

  add('ice-cream', 'Ice-cream cone', (a) => {
    let hatch = '';
    for (let k = -40; k <= 60; k += 7) hatch += `M${k} 44L${k + 50} 94M${k + 50} 44L${k} 94`;
    return sh(16) + a.in(P('M33 54L50 94L67 54Z', a.b('#eab66b', { cx: 0.5, cy: 0.1 })), line(hatch, '#c98a3e', 1.6)) +
      P('M29 54Q29 35 50 35Q71 35 71 54Q67 58 63 55Q60 62 56 57Q52 60 48 57Q43 62 40 56Q34 59 29 54Z', a.b('#94dfc2', { cx: 0.35, cy: 0.25 })) +
      P('M34 35Q34 16 50 16Q66 16 66 35Q61 39 57 36Q53 42 49 36Q43 39 40 36Q36 38 34 35Z', a.b('#f9a5c0', { cx: 0.35, cy: 0.25 })) +
      gl(39, 43, 4, 2, -20, 0.55) + gl(42, 23, 4, 2, -25, 0.6) + C(36, 47, 1.3, '#3f8a6a', N) + C(57, 44, 1.3, '#3f8a6a', N) + C(64, 49, 1.2, '#3f8a6a', N) + C(47, 49, 1.2, '#3f8a6a', N) + cherry(a, 51, 13, 5.2);
  });

  add('popsicle', 'Popsicle', (a) => {
    const body = 'M32 22Q32 10 44 10H48Q50 15 55 14Q57 19 62 18Q68 19 68 24V64Q68 70 62 70H38Q32 70 32 64Z';
    return sh(14) + tube('M50 68V92', '#ecc994', 7) + a.in(P(body, a.l(['#8fd9f7', '#3fb2ea'], 0, 0, 1, 0)), P('M30 40Q50 34 70 40V46Q50 40 30 46Z', '#b7e9fb', op(0.8)) + P('M30 58Q50 52 70 58V64Q50 58 30 64Z', '#b7e9fb', op(0.8)) + E(38, 40, 3, 22, '#fff', op(0.35))) +
      P('M38 70Q38 76 41 76Q44 76 44 70Z', '#5cc2f0', sw(1.6)) + gl(38, 22, 2.4, 6, 0, 0.7);
  });

  add('lollipop', 'Swirl lollipop', (a) => {
    const cols = ['#ff6f91', '#ffc94a', '#5fc9f3', '#9b7cf0'];
    let sp = '';
    cols.forEach((c, k) => { sp += line(spiralE(50, 40, 0, 30, 1.7, k * Math.PI / 2), c, 6.5); });
    return sh(14) + tube('M50 66V94', '#fbf4ea', 4.6) + P('M50 72Q40 64 38 72Q40 80 50 72Q60 64 62 72Q60 80 50 72Z', '#ff8fb1', sw(1.8)) +
      a.in(C(50, 40, 28, '#fff8f0'), sp) + gl(38, 27, 7, 3.5, -40, 0.55) + C(50, 72, 2.4, '#ff8fb1', sw(1.4));
  });

  add('candy-cane', 'Candy cane', (a) => {
    const d = 'M58 93L45 38Q41 21 55 17Q70 14 72 30';
    return sh(14) + P(d, 'none', sw(13 + SW * 2)) + P(d, 'none', sc('#fffaf6') + sw(13)) +
      P(d, 'none', sc('#e8323f') + sw(13) + ' stroke-dasharray="5.5 5.5" stroke-linecap="butt"') + line('M55.5 90L43.5 39Q40.8 26 50 21', '#fff', 2.2, 0.6);
  });

  add('wrapped-candy', 'Wrapped candy', (a) => {
    const wrap = a.l(['#b9f0e8', '#62d2c4'], 0, 0, 0, 1);
    return sh(30) + P('M32 50L9 33Q14 52 9 71L32 56Z', wrap) + P('M68 50L91 33Q86 52 91 71L68 56Z', wrap) +
      line('M14 40L28 50M13 52H28M14 64L28 55M86 40L72 50M87 52H72M86 64L72 55', '#3fb6a7', 1.4) +
      a.in(E(50, 53, 21, 17, a.b('#2fbfae')), line('M26 46L48 74M38 38L64 72M52 34L76 64', '#fff', 4.4, 0.85) + gl(41, 45, 6, 3, -30, 0.6)) +
      P('M28 47Q31 53 28 59M72 47Q69 53 72 59', 'none', sw(1.8));
  });

  add('gummy-bear', 'Gummy bear', (a) => {
    const g = a.b('#f2434f', { u: [40, 34, 56], h: '#ff9b8f' });
    return sh(24) + uni(C(38, 19, 6, g) + C(62, 19, 6, g) + C(50, 31, 15, g) + E(50, 63, 19, 23, g) + E(31, 52, 6.5, 9, g, rot(30, 31, 52)) + E(69, 52, 6.5, 9, g, rot(-30, 69, 52)) + E(38, 84, 8.5, 7, g) + E(62, 84, 8.5, 7, g)) +
      E(50, 66, 11, 14, '#ff9a92', N + op(0.45)) + gl(43, 24, 4, 2.4, -30, 0.7) + gl(40, 52, 3, 8, 15, 0.45) + gl(62, 79, 3, 1.5, -20, 0.5) +
      C(44.5, 29, 1.8, '#a3172a', N) + C(55.5, 29, 1.8, '#a3172a', N) + E(50, 35, 2.6, 1.8, '#a3172a', N) + line('M47 38.5Q50 41 53 38.5', '#a3172a', 1.4);
  });

  const slice = (a, top, layers, extra, flip) => {
    const face = 'M10 56L90 46V78L10 88Z', topD = 'M10 56L60 32Q82 34 90 46Z';
    let bands = '', y = 0;
    layers.forEach(([h, c]) => { bands += P(`M8 ${r1(56 + y)}L92 ${r1(46 + y - 0.25)}V${r1(46 + y + h)}L8 ${r1(56 + y + h + 0.25)}Z`, c); y += h; });
    const s = sh(36) + a.in(P(face, '#000'), bands) + P(topD, top) + extra;
    return flip ? mir(s) : s;
  };
  add('cake-slice', 'Chocolate cake', (a, R) => slice(a, a.b('#f6a3c2', { cx: 0.6 }),
    [[5, '#f6a3c2'], [8, '#7a4732'], [3.5, '#fff1e2'], [8, '#8b553c'], [3.5, '#fff1e2'], [9, '#7a4732']],
    P('M10 56L90 46L91 52Q86 56 84 51Q80 58 77 50Q72 55 68 51Q62 59 58 52Q52 57 48 53Q42 61 38 55Q32 59 28 56Q22 62 18 57Q13 61 10 58Z', '#f6a3c2', N) + line('M10 56L90 46', OL, 2.2) +
    P('M61 37Q58 25 66 22Q74 24 71 37Q66 41 61 37Z', a.b('#ef3b52'), sw(1.8)) + P('M62 24L66 19L70 24L66 22Z', '#66b84a', sw(1.4)) + C(64, 30, 0.8, '#ffe27a', N) + C(68, 32, 0.8, '#ffe27a', N) + C(65, 34, 0.8, '#ffe27a', N) +
    sprinkles(R, 52, 42, 16, 3.5, 6, ['#fff', '#ffd23f', '#7a4732'], 3.4, 1.6), false));

  add('cherry-pie', 'Cherry pie', (a) => {
    const fill = E(50, 54, 33, 17, '#d42b45');
    let lat = '';
    [-22, -8, 6, 20].forEach((x) => { lat += P(`M${50 + x - 3.4} 34L${50 + x + 3.4} 34L${50 + x + 3.4} 76L${50 + x - 3.4} 76Z`, '#f0c172', SO + sw(1.3)); });
    [44, 56].forEach((y) => { lat += P(`M14 ${y - 3.2}H86V${y + 3.2}H14Z`, '#efbd6c', SO + sw(1.3)); });
    return sh(40) + P('M6 56Q8 80 50 86Q92 80 94 56Z', a.l(['#b9e1f6', '#7cc2e6']), sw(2.2)) + line('M12 64Q50 80 88 64', '#fff', 1.6, 0.6) +
      P(scallopE(50, 55, 41, 22, 22, 1.8), a.b('#ecb86a', { cx: 0.4, cy: 0.3 })) +
      a.in(fill, C(36, 50, 4, '#ef4a5f') + C(48, 62, 4, '#b81e36') + C(62, 47, 4, '#ef4a5f') + C(66, 60, 3.6, '#b81e36') + lat) + gl(30, 42, 8, 2.6, -15, 0.35);
  });

  add('cookie', 'Choc-chip cookie', (a, R) => {
    const d = 'M68.5 22A37 37 0 1 0 85.7 44.4A10 10 0 0 1 77.5 33A10 10 0 0 1 68.5 22Z';
    let chips = '';
    [[34, 36, 5], [52, 50, 5.6], [30, 62, 4.6], [48, 74, 5.2], [66, 66, 5], [72, 52, 3.8], [40, 50, 3.4], [58, 34, 3.4], [22, 48, 3]].forEach(([x, y, r]) => {
      chips += P(`M${x - r} ${y + r * 0.4}Q${x - r * 0.6} ${y - r} ${x} ${y - r * 0.9}Q${x + r} ${y - r * 0.6} ${x + r * 0.9} ${y + r * 0.5}Q${x} ${y + r} ${x - r} ${y + r * 0.4}Z`, '#5a3222', N) + C(x - r * 0.3, y - r * 0.3, r * 0.25, '#8a5a40', N);
    });
    return sh(32) + a.in(P(d, a.b('#e7ae66', { cx: 0.45, cy: 0.4, r: 0.65, s: '#c4823e' })), chips + dots(R, 50, 54, 30, 30, 18, '#c98d47', 1.1)) +
      C(88, 24, 2, '#e7ae66', sw(1.4)) + C(93, 32, 1.4, '#e7ae66', sw(1.2)) + C(84, 16, 1.2, '#e7ae66', sw(1.2));
  });

  add('chocolate-bar', 'Chocolate bar', (a) => {
    const choc = a.b('#6f3d2b', { cx: 0.3, cy: 0.2 });
    let sq = '';
    for (const [x, y] of [[30, 14], [51, 14], [30, 32], [51, 32]]) sq += P(`M${x + 2} ${y + 2}h15v12h-15Z`, '#7d4732', sc('#5a2f20') + sw(1.2)) + line(`M${x + 3} ${y + 3}h13`, '#a2694c', 1.4);
    return sh(26) + a.in(P('M28 16Q28 12 32 12H62Q64 16 68 16Q72 18 72 22V50H28Z', choc), sq) +
      P('M26 44L31 48L36 43L41 48L46 43L51 48L56 43L61 48L66 43L71 48L74 44V58H26Z', a.l(['#fff1b0', '#f0c445', '#fff1b0', '#e0ad2e'], 0, 0, 1, 0), sw(2)) +
      a.in(P('M25 54H75V88Q75 92 71 92H29Q25 92 25 88Z', a.b('#3a5fd0', { cx: 0.3, cy: 0.2 })), P('M24 64H76V80H24Z', '#dbe6ff') + P('M42 72l8-5 8 5-8 5Z', '#e2414f') + line('M24 62H76M24 82H76', '#ffd166', 2)) +
      gl(33, 70, 2.2, 10, 0, 0.35);
  });

  add('croissant', 'Croissant', (a) => {
    const g = (c) => a.b(c, { cx: 0.4, cy: 0.25 });
    return sh(38) + E(14, 70, 8.5, 13, g('#dc8f3a'), rot(-62, 14, 70)) + E(86, 70, 8.5, 13, g('#dc8f3a'), rot(62, 86, 70)) +
      E(29, 58, 13.5, 19, g('#e69a44'), rot(-45, 29, 58)) + E(71, 58, 13.5, 19, g('#e69a44'), rot(45, 71, 58)) + E(50, 50, 17.5, 25, g('#efab52')) +
      line('M41 32Q50 28 59 32M38 44Q50 39 62 44M38 57Q50 53 62 57M41 68Q50 65 59 68', '#c27a32', 1.7) + line('M22 52Q28 58 30 68M78 52Q72 58 70 68', '#c27a32', 1.5, 0.8) +
      gl(43, 36, 4.5, 2.2, -20, 0.6) + gl(24, 52, 3, 1.6, -40, 0.5) + gl(72, 50, 3, 1.6, 40, 0.5);
  });

  add('pretzel', 'Pretzel', (a, R) => {
    const d = 'M34 76C38 62 44 50 50 42C58 30 64 18 76 18C88 18 92 34 90 50C88 68 72 86 50 86C28 86 12 68 10 50C8 34 12 18 24 18C36 18 42 30 50 42C56 50 62 62 66 76';
    const cross = 'M45 49C47 46.5 48.5 44.5 50 42C51.5 39.5 53 37 55 34.5';
    let salt = '';
    [[22, 24], [80, 24], [90, 44], [14, 46], [30, 80], [70, 80], [50, 87], [62, 24], [38, 25]].forEach(([x, y], i) => { salt += P(`M${x - 1.6} ${y - 1.2}l3 -0.6l0.6 2.6l-3 0.6Z`, '#ffffff', SO + sw(0.8) + rot(i * 37, x, y)); });
    return sh(38) + tube(d, '#b06a30', 10) + line(d, '#d08a45', 3.2, 0.6) + tube(cross, '#b06a30', 10) + line(cross, '#d08a45', 3.2, 0.6) + salt;
  });

  add('waffle', 'Waffle', (a) => {
    let grid = '';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) grid += P(`M${23 + i * 14.5} ${29 + j * 14.5}h10v10h-10Z`, '#cf8a36', sc('#b8752a') + sw(1));
    return sh(36) + G(rot(-6, 50, 56), a.in(P('M16 30Q16 22 24 22H76Q84 22 84 30V80Q84 88 76 88H24Q16 88 16 80Z', a.b('#eab25a', { cx: 0.4, cy: 0.3 })), grid) +
      P('M32 44Q30 32 46 31Q64 29 68 40Q71 50 64 54Q66 70 62 78Q58 81 57 74Q56 64 53 58Q48 70 45 66Q43 62 44 56Q34 54 32 44Z', a.l(['#e9962e', '#b8621c']), sw(1.8) + op(0.93)) +
      gl(40, 38, 5, 2, -10, 0.55) + gl(62.4, 64, 1.2, 5, 4, 0.55) + P('M41 32L57 29.5L59 42L43 44.5Z', a.b('#fff3b0', { s: '#f0d36a' }), sw(1.8)) + gl(47, 34, 3.6, 1.4, -10, 0.7));
  });

  add('pancakes', 'Pancake stack', (a) => {
    let s = '';
    [78, 67, 56, 45].forEach((y) => { s += P(`M14 ${y}Q14 ${y + 10} 50 ${y + 10}Q86 ${y + 10} 86 ${y}Q86 ${y - 7} 50 ${y - 7}Q14 ${y - 7} 14 ${y}Z`, a.b('#e7a653', { cx: 0.5, cy: 0.2 })) + line(`M18 ${y + 2}Q50 ${y + 9} 82 ${y + 2}`, '#c47c36', 1.4, 0.7); });
    return sh(42) + E(50, 86, 44, 7, a.b('#ffffff', { s: '#cfe3ef', l: 0 })) + s +
      P('M18 44Q20 36 50 35Q80 36 82 44Q80 50 76 48Q74 60 70 56Q68 50 62 51Q58 52 50 52Q40 52 34 51Q30 62 27 58Q26 50 22 50Q17 49 18 44Z', a.l(['#e08b2c', '#b8611f']), sw(2)) +
      gl(36, 40, 7, 1.8, -5, 0.5) + P('M42 30L56 28L58 38L44 40Z', a.b('#fff3b0', { s: '#f0d36a' }), sw(1.8)) + berry(66, 40, 3.6) + berry(31, 41, 3.4) + berry(72, 45, 3);
  });

  add('flan', 'Caramel flan', (a) => {
    return sh(40) + E(50, 84, 42, 8, a.b('#ffffff', { s: '#e8cfe0', l: 0 })) +
      P('M24 82Q22 60 30 43Q50 37 70 43Q78 60 76 82Q50 89 24 82Z', a.b('#ffd96e', { cx: 0.35, cy: 0.3 })) +
      P('M30 43Q50 35 70 43Q73 49 68 49Q67 59 62 55Q59 52 56 53Q55 63 50 60Q47 52 44 53Q42 58 38 54Q35 50 32 50Q28 49 30 43Z', a.l(['#c8701f', '#8d4512']), sw(2)) +
      gl(42, 41, 8, 1.8, -4, 0.55) + gl(32, 66, 2.6, 9, 4, 0.4) + P(leaf(48, 38, 40, 31, 2.6), '#73c45a', sw(1.4)) + P(leaf(52, 38, 60, 31, 2.6), '#73c45a', sw(1.4));
  });

  add('jelly', 'Jelly', (a) => {
    return sh(38) + E(50, 86, 42, 7, a.b('#ffffff', { s: '#e8cfe0', l: 0 })) +
      a.in(P('M20 84Q18 62 24 50Q28 40 50 40Q72 40 76 50Q82 62 80 84Q50 90 20 84Z', a.l(['#b5f08a', '#5fc23f'], 0, 0, 1, 0.4)), line('M34 42Q30 62 33 88M50 40V90M66 42Q70 62 67 88', '#4aa12e', 2, 0.6) + gl(27, 64, 3, 14, 4, 0.45) + gl(44, 50, 2, 7, 0, 0.4)) +
      P('M34 42Q34 30 50 30Q66 30 66 42Q58 46 50 45Q42 46 34 42Z', a.b('#a6ea7c'), sw(2)) +
      P('M38 32Q38 22 50 22Q62 22 62 32Q50 36 38 32Z', a.b('#ffffff', { s: '#efe2ea', l: 0 })) + cherry(a, 50, 18, 5.6);
  });

  add('cotton-candy', 'Cotton candy', (a) => {
    const g = a.b('#ff9cc8', { u: [40, 26, 58], h: '#ffe2ef', s: '#e77fb4' });
    return sh(16) + tube('M50 70L50 94', '#f2e7d8', 4.6) +
      uni(C(30, 40, 16, g) + C(50, 26, 19, g) + C(70, 40, 16, g) + C(50, 50, 19, g) + C(31, 58, 12, g) + C(69, 58, 12, g) + C(50, 66, 10, g) + C(20, 50, 8, g) + C(80, 50, 8, g)) +
      line('M24 38q4-6 10-3M44 22q6-6 12-1M63 44q5-5 10-1M40 56q5-4 10 0M60 62q4-3 8 0', '#fff', 2.2, 0.8) + gl(40, 26, 7, 3.4, -30, 0.55) +
      C(28, 62, 2.2, '#c9b5ff', N + op(0.7)) + C(66, 30, 2, '#c9b5ff', N + op(0.7)) + C(56, 54, 1.8, '#c9b5ff', N + op(0.7));
  });

  add('candy-apple', 'Candy apple', (a) => {
    return sh(34) + E(50, 87, 31, 5.5, a.b('#c81f33'), sw(2)) + tube('M50 36L54 7', '#ecc994', 4) +
      P('M50 34Q60 25 72 29Q87 37 85 58Q81 82 62 87Q56 89 50 86Q44 89 38 87Q19 82 15 58Q13 37 28 29Q40 25 50 34Z', a.b('#e0283a', { cx: 0.35, cy: 0.28, l: 0.5 })) +
      P(leaf(52, 34, 66, 24, 3.4), '#62b84a', sw(1.6)) + gl(30, 46, 5, 9, 20, 0.6) + gl(40, 37, 2.4, 1.6, -20, 0.7) + gl(70, 72, 3, 1.4, -40, 0.4);
  });

  add('sundae', 'Sundae', (a) => {
    const glass = 'M20 46Q22 74 44 78H56Q78 74 80 46Z';
    return sh(20) + E(50, 91, 17, 3.8, a.b('#e6f6ff', { s: '#a9d6ee' })) + tube('M50 78V90', '#d8f0fb', 5) +
      C(34, 41, 12, a.b('#fff1d1')) + C(66, 41, 12, a.b('#8c5538')) + C(50, 36, 13, a.b('#f9a3bb')) +
      a.in(P(glass, '#e8f7ff'), P('M18 56Q50 50 82 56V82H18Z', '#f7a8c0') + P('M18 66Q50 60 82 66V82H18Z', '#fff1d1') + E(30, 60, 3, 12, '#fff', op(0.5))) + P(glass, '#ffffff', N + op(0.15)) +
      P('M40 29Q40 19 50 19Q60 19 60 29Q50 33 40 29Z', '#fffdf8') + line('M38 40Q44 46 48 40Q52 46 58 40Q62 46 64 42', '#6b3a26', 2.4) +
      P('M64 28L78 10L81 12L68 30Z', '#f0c172', sw(1.6)) + cherry(a, 50, 16, 5.4) + gl(42, 32, 3, 1.6, -20, 0.6);
  });

  add('churros', 'Churros', (a, R) => {
    const st = (d) => tube(d, '#d98d43', 8.5) + line(d, '#b56a2c', 1.4) + line(d, '#f4b56c', 2, 0.55);
    return sh(22) + st('M40 66L24 14') + st('M50 64L56 9') + st('M58 66L78 18') + dots(R, 50, 30, 26, 16, 22, '#fff7ea', 0.9) +
      a.in(P('M27 56L35 92H65L73 56Z', a.l(['#9fd6f5', '#64b8e6'])), C(34, 64, 2.6, '#fff') + C(46, 70, 2.6, '#fff') + C(58, 63, 2.6, '#fff') + C(66, 74, 2.6, '#fff') + C(40, 80, 2.6, '#fff') + C(54, 84, 2.6, '#fff') + C(62, 88, 2, '#fff')) +
      P('M24 55H76Q77 60 72 60H28Q23 60 24 55Z', '#4fa8dc', sw(2));
  });

  add('dango', 'Dango', (a) => {
    return sh(26) + tube('M22 10L80 92', '#e7c38c', 3.2) +
      C(65, 69, 14, a.b('#9fd67a')) + C(51, 50, 14, a.b('#fffaf0', { s: '#e8dccb' })) + C(37, 31, 14, a.b('#f8a5c2')) +
      gl(32, 25, 4, 2.2, -35, 0.7) + gl(46, 44, 4, 2.2, -35, 0.7) + gl(60, 63, 4, 2.2, -35, 0.7);
  });

  add('eclair', 'Eclair', (a) => {
    return sh(38) + G(rot(-14, 50, 58),
      P('M10 60Q8 46 22 45H78Q92 46 90 60Q92 74 78 75H22Q8 74 10 60Z', a.b('#e9b05c', { cx: 0.5, cy: 0.7 })) +
      P('M12 54Q12 42 24 42H76Q88 42 88 54Q86 60 80 58Q75 62 70 58Q64 62 58 58Q52 62 47 58Q41 62 36 58Q30 62 25 58Q18 61 12 54Z', a.l(['#7a4430', '#4e2a1e']), sw(2)) +
      line('M24 49l6-4 6 4 6-4 6 4 6-4 6 4 6-4 6 4', '#fff3e6', 1.8, 0.95) + gl(30, 45, 10, 1.6, 0, 0.35) + line('M18 68Q50 74 82 68', '#c98a3e', 1.4, 0.6));
  });

  add('brownie', 'Brownies', (a, R) => {
    const block = (x, y) => P(`M${x} ${y}L${x + 12} ${y - 10}H${x + 66}L${x + 54} ${y}Z`, a.b('#7b4a33', { cx: 0.5 })) + P(`M${x} ${y}H${x + 54}V${y + 22}H${x}Z`, a.l(['#5b3324', '#4a281b'])) + P(`M${x + 54} ${y}L${x + 66} ${y - 10}V${y + 12}L${x + 54} ${y + 22}Z`, '#3f2117') +
      line(`M${x + 14} ${y - 6}l8 3 7-4 9 3M${x + 34} ${y - 3}l9-3 8 2`, '#a06a4c', 1.4) + dots(R, x + 27, y + 11, 22, 8, 8, '#6e412e', 1.2);
    return sh(40) + block(14, 68) + block(22, 44) + line('M33 42l6-7 6 7 6-7 6 7 6-7 6 7 6-7', '#fff3e6', 2.2, 0.95) + dots(R, 55, 39, 18, 2.5, 10, '#fffaf2', 0.8);
  });

  add('swiss-roll', 'Swiss roll', (a, R) => {
    return sh(40) + P('M30 34H76Q90 34 90 60Q90 86 76 86H30Z', a.b('#e8b066', { cx: 0.6, cy: 0.25 })) + dots(R, 62, 48, 22, 10, 16, '#fff8ee', 0.9) + line('M38 36Q66 34 84 40', '#f4c98a', 2, 0.7) +
      a.in(E(30, 60, 19, 26, '#f3c27a'), line(spiralE(30, 60, 1, 17, 2.5, 0, 1.36), '#fff6e6', 4.6) + line(spiralE(30, 60, 1, 17, 2.5, 0, 1.36), '#f06d8f', 1.6, 0.85)) +
      P('M62 30Q60 20 66 18Q72 20 71 30Q67 33 62 30Z', a.b('#ef3b52'), sw(1.6)) + P('M63 20L66.5 16L70 20Z', '#66b84a', sw(1.2)) + P('M50 34Q48 26 56 28Q60 24 64 30', '#fffaf2', sw(1.8));
  });

  add('choco-bunny', 'Chocolate bunny', (a) => {
    const ch = a.b('#7d4a33', { u: [40, 34, 60], h: '#b27a58' });
    return sh(28) + uni(E(41, 22, 6.5, 16, ch, rot(-10, 41, 22)) + E(59, 22, 6.5, 16, ch, rot(10, 59, 22)) + C(50, 41, 15.5, ch) + E(50, 70, 22, 20, ch) + E(37, 88, 10, 5, ch) + E(63, 88, 10, 5, ch)) +
      E(41, 21, 2.8, 10, '#9a6248', N + rot(-10, 41, 21)) + E(59, 21, 2.8, 10, '#9a6248', N + rot(10, 59, 21)) +
      line('M42 39q2.5-2.5 5 0M53 39q2.5-2.5 5 0', '#4a2619', 1.8) + E(50, 45, 2.4, 1.7, '#4a2619', N) + line('M47 48.5q1.5 1.6 3 0q1.5 1.6 3 0', '#4a2619', 1.4) +
      E(40, 70, 5, 6, '#6a3c28', sc('#4a2619') + sw(1.2)) + E(60, 70, 5, 6, '#6a3c28', sc('#4a2619') + sw(1.2)) +
      P('M50 57Q40 50 38 57Q40 64 50 57Q60 50 62 57Q60 64 50 57Z', a.b('#ff8fb1'), sw(1.8)) + C(50, 57, 2.6, '#ff6f9a', sw(1.4)) +
      gl(43, 33, 3.5, 2, -30, 0.45) + gl(36, 64, 2.4, 7, 10, 0.35) + gl(39, 14, 1.4, 4, -10, 0.4);
  });

  add('gingerbread-man', 'Gingerbread man', (a) => {
    const g = '#c07a3e', lim = 'M23 50L37 44M77 50L63 44M43 66L33 87M57 66L67 87';
    return sh(30) + G(SO, P(lim, 'none', sw(15 + SW * 2)) + C(50, 25, 15.5, OL) + E(50, 55, 16.5, 19.5, OL)) +
      P(lim, 'none', sc(g) + sw(15)) + C(50, 25, 13, g, N) + E(50, 55, 14, 17, g, N) + E(50, 40, 10, 6, g, N) +
      line('M18 46l3 3 3-3 3 3M73 46l3 3 3-3 3 3M28 83l3 3 3-3 3 3M63 83l3 3 3-3 3 3', '#fffaf2', 1.8) +
      C(45, 23, 2.2, '#3a2418', N) + C(55, 23, 2.2, '#3a2418', N) + line('M44 29Q50 34 56 29', '#fffaf2', 2) +
      C(50, 46, 3.2, '#e8344a', sw(1.2)) + C(50, 56, 3.2, '#3fbf6a', sw(1.2)) + C(50, 66, 3.2, '#4fa3f0', sw(1.2)) + gl(43, 17, 4, 2, -30, 0.35);
  });

  add('bubble-tea', 'Bubble tea', (a) => {
    const cup = 'M27 36L33 87Q34 92 39 92H61Q66 92 67 87L73 36Z';
    let pearls = '';
    [[38, 86], [46, 87], [54, 87], [62, 86], [41, 79], [49, 80], [57, 80], [65, 78], [36, 72], [45, 73], [53, 73], [61, 71]].forEach(([x, y]) => { pearls += C(x, y, 3.7, '#3b2130', N) + C(x - 1.2, y - 1.3, 1, '#fff', N + op(0.7)); });
    const straw = 'M57 40L64 3';
    return sh(22) + P(straw, 'none', sw(8 + SW * 2)) + P(straw, 'none', sc('#ff7fae') + sw(8)) + line('M57.6 33L63 5', '#ffc2d8', 2.2, 0.9) +
      a.in(P(cup, '#eefaf2'), P('M20 44Q50 49 80 44V100H20Z', a.l(['#b7e58c', '#7cc45a'])) + P('M20 44Q50 49 80 44', 'none', sc('#d8f5bd') + sw(2.4)) + pearls + E(35, 62, 2.4, 18, '#fff', op(0.45))) +
      P('M25 36Q25 18 50 17Q75 18 75 36Z', '#f4fbff', op(0.92)) + P('M33 24Q40 20 48 20', 'none', sc('#fff') + sw(2.6)) +
      P('M22 33H78Q80 33 80 35V38Q80 40 78 40H22Q20 40 20 38V35Q20 33 22 33Z', '#ffffff', sw(2.2)) + P('M30 34.5H52', 'none', sc('#dff1ff') + sw(1.8)) +
      P('M38 58l3-3 3 3-3 3Z', '#fff', N + op(0.6));
  });
  add('bonbon-box', 'Bonbon box', (a) => {
    const heart = 'M50 90C20 72 6 54 10 37C14 19 36 15 50 30C64 15 86 19 90 37C94 54 80 72 50 90Z';
    const bon = (x, y, c, top) => C(x, y, 8.6, '#d9b3c2', sw(1.2)) + C(x, y, 6.6, a.b(c), sw(1.6)) + top;
    return sh(32) + P(heart, a.b('#e2405a', { cx: 0.4, cy: 0.3 })) + P('M50 82C27 67 16 53 19 39C22 26 38 24 50 36C62 24 78 26 81 39C84 53 73 67 50 82Z', '#ffd6e0', sw(1.8)) +
      bon(32, 42, '#6b3a28', line('M28 42q2-2 4 0t4 0', '#f6e2d0', 1.4)) + bon(50, 50, '#f2d9b8', C(50, 50, 2, '#e2405a', N)) + bon(68, 42, '#4a2a1e', line('M64 40l8 4M64 44l8-4', '#e8b0c0', 1.2)) +
      bon(40, 64, '#c88a5a', C(40, 64, 1.6, '#fff', N)) + bon(60, 64, '#6b3a28', line('M56 64q2-2 4 0t4 0', '#ffd166', 1.4)) +
      P('M74 18Q66 10 70 22Q60 22 72 26Q66 34 76 28Q80 34 80 24Q90 22 80 18Q82 8 74 18Z', '#ffc2d1', sw(1.6)) + C(76, 22, 2.6, '#ff8fb1', sw(1.2)) + gl(24, 32, 5, 2.4, -40, 0.5);
  });

  add('honey-pot', 'Honey pot', (a) => {
    const pot = 'M25 44Q12 58 20 76Q28 90 50 90Q72 90 80 76Q88 58 75 44Z';
    return sh(32) + tube('M60 40L80 10', '#d9a066', 3.4) + P('M56 46L62 37L71 43L65 52Z', a.b('#d9a066'), sw(1.8)) + line('M57.5 43.5L66 49M60 40L68.5 45.6', '#9a6a3a', 1.2) +
      P(pot, a.b('#f3a63c', { cx: 0.35, cy: 0.35 })) + E(50, 44, 27, 7, a.b('#c97a22'), sw(2)) + E(50, 44, 21, 4.5, '#ffcf4a', N) +
      P('M24 46Q36 52 50 51Q64 52 76 46Q77 54 73 54Q71 62 68 56Q66 52 62 53Q61 66 57 62Q56 54 52 54Q46 54 43 55Q42 64 38 60Q37 54 33 54Q30 58 28 55Q26 52 24 46Z', a.l(['#ffd85a', '#f6b21f']), sw(2)) +
      gl(30, 62, 3, 9, 8, 0.4) + gl(40, 51, 4, 1.2, -5, 0.6) + P('M30 72Q50 80 70 72', 'none', sc('#d98a2a') + sw(2));
  });

  add('smore', "S'more", (a, R) => {
    const holes = (x, y) => C(x, y, 1, '#b8772e', N) + C(x + 8, y, 1, '#b8772e', N) + C(x + 16, y, 1, '#b8772e', N);
    return sh(38) + P('M14 72Q14 68 18 68H82Q86 68 86 72V84Q86 88 82 88H18Q14 88 14 84Z', a.b('#e3ad69', { cx: 0.4, cy: 0.2 })) + holes(34, 79) +
      P('M17 57H83V67Q83 69 80 69Q78 74 76 69H24Q22 72 20 69Q17 69 17 67Z', a.l(['#7a4430', '#4e2a1e']), sw(2)) + gl(30, 60, 8, 1.2, 0, 0.35) +
      P('M16 53Q12 45 22 42H78Q88 45 84 53Q86 59 79 57Q76 62 71 57Q66 61 62 56Q56 61 52 56Q46 62 42 56Q37 61 33 56Q28 61 24 56Q16 58 16 53Z', a.b('#fffaf2', { s: '#f0caa0', l: 0 })) +
      G(rot(-6, 50, 36), P('M14 32Q14 28 18 28H82Q86 28 86 32V42Q86 46 82 46H18Q14 46 14 42Z', a.b('#e8b472', { cx: 0.4, cy: 0.2 })) + holes(34, 37) + line('M20 31H80', '#f6d29a', 1.6, 0.8));
  });

  add('milkshake', 'Milkshake', (a) => {
    const glass = 'M29 38L35 90H65L71 38Z';
    const straw = 'M56 34L70 6';
    return sh(22) + P(straw, 'none', sw(6 + SW * 2)) + P(straw, 'none', sc('#fffaf6') + sw(6)) + P(straw, 'none', sc('#4fb7e8') + sw(6) + ' stroke-dasharray="4 4" stroke-linecap="butt"') +
      a.in(P(glass, '#eef9ff'), P('M24 44H76V96H24Z', a.l(['#ffb8cf', '#f48aae'])) + E(36, 64, 2.4, 20, '#fff', op(0.45))) +
      P('M26 40Q22 32 32 30Q30 22 40 22Q44 14 52 18Q60 14 64 22Q74 22 70 30Q80 32 74 40Q50 46 26 40Z', a.b('#ffffff', { s: '#f2dce6', l: 0 })) + line('M32 30Q50 36 68 30M40 22Q50 26 62 22', '#f0d0dc', 1.6) +
      cherry(a, 46, 14, 5.6) + P('M28 38H72', 'none', sc('#fff') + sw(1.4) + op(0.7));
  });

  add('birthday-cake', 'Birthday cake', (a, R) => {
    const candle = (x, c) => P(`M${x - 2.4} 26h4.8v15h-4.8Z`, c, sw(1.6)) + line(`M${x - 2.4} 30l4.8 -2M${x - 2.4} 36l4.8 -2`, '#fff', 1.4) + P(`M${x} 15Q${x + 3.6} 20 ${x + 2.4} 23Q${x} 25 ${x - 2.4} 23Q${x - 3.6} 20 ${x} 15Z`, a.b('#ffd23f', { cy: 0.7 }), sw(1.2));
    return sh(42) + E(50, 89, 42, 6, a.b('#ffffff', { s: '#e5cde0', l: 0 })) +
      P('M12 62V82Q12 89 50 89Q88 89 88 82V62Z', a.l(['#c9a6f0', '#a47fdc'])) + E(50, 62, 38, 8, '#fff6fb') +
      P('M12 62Q12 70 18 68Q20 74 24 69Q30 72 34 68Q40 72 46 68Q52 72 58 68Q64 72 68 68Q74 73 78 68Q82 72 86 67Q88 64 88 62', '#fff6fb', sw(2)) + sprinkles(R, 50, 80, 32, 5, 10) +
      P('M26 42V58Q26 64 50 64Q74 64 74 58V42Z', a.l(['#ffb3cf', '#f48aae'])) + E(50, 42, 24, 6, '#fff6fb') +
      P('M26 42Q26 49 31 47Q33 52 37 47Q42 51 47 47Q52 51 56 47Q61 52 65 47Q70 51 74 45', 'none', sc('#fff6fb') + sw(3)) +
      candle(38, '#5fc9f3') + candle(50, '#ffd23f') + candle(62, '#7ddc6b') + gl(18, 72, 2, 7, 0, 0.4);
  });

  add('cannoli', 'Cannoli', (a, R) => {
    const end = (x, y) => E(x, y, 9, 12, a.b('#fffaf0', { s: '#f0dfc8', l: 0 }), rot(-30, x, y)) + C(x - 2, y - 3, 1.4, '#5a3222', N) + C(x + 2, y + 2, 1.4, '#5a3222', N) + C(x + 3, y - 4, 1.1, '#7fcf6a', N) + C(x - 3, y + 3, 1.1, '#7fcf6a', N);
    return sh(36) + end(78, 32) + G(rot(-30, 50, 54), P('M20 42H80Q84 54 80 66H20Q16 54 20 42Z', a.b('#d99550', { cx: 0.5, cy: 0.2 })) + line('M28 44Q26 54 28 64M40 44Q38 54 40 64M52 44Q50 54 52 64M64 44Q62 54 64 64M74 44Q72 54 74 64', '#b06a30', 1.4, 0.8) + dots(R, 50, 50, 26, 5, 14, '#fff7ea', 1)) + end(22, 76);
  });

  add('jelly-beans', 'Jelly beans', (a) => {
    const bean = (x, y, ang, c) => P('M-9 -1Q-9 -7 -2 -6Q1 -4.6 4 -6Q10 -6.6 10 0Q9.4 7 0 6.6Q-9 6.6 -9 -1Z', a.b(c, { cx: 0.35, cy: 0.25 }), ` transform="translate(${x} ${y}) rotate(${ang})"` + sw(2)) + gl(x - 3, y - 2.4, 3, 1.2, ang - 10, 0.7);
    return sh(40) + bean(24, 80, 10, '#ffd23f') + bean(44, 82, -8, '#7ddc6b') + bean(64, 81, 12, '#b18cf2') + bean(80, 76, -20, '#ff9f43') +
      bean(32, 66, -25, '#ff5f8f') + bean(52, 67, 15, '#4fc3f7') + bean(70, 63, -10, '#fffaf2') + bean(42, 52, 20, '#ef3b52') + bean(60, 49, -15, '#ff8fc8') + bean(51, 36, 5, '#8fe06a');
  });

  add('rock-candy', 'Rock candy', (a) => {
    const g = a.l(['#e9c6ff', '#b57cf0', '#8d5be0'], 0, 0, 1, 1);
    const xt = (pts) => P('M' + pts.map((p) => p.join(' ')).join('L') + 'Z', g, sw(2)) + P(`M${pts[1].join(' ')}L${pts[2].join(' ')}L${pts[3].join(' ')}Z`, '#7a45c8', N + op(0.45)) + P(`M${pts[0].join(' ')}L${pts[1].join(' ')}L${pts[3].join(' ')}Z`, '#ffffff', N + op(0.22));
    return sh(16) + tube('M50 64V94', '#ecc994', 4) +
      xt([[38, 20], [46, 10], [52, 20], [46, 30]]) + xt([[50, 16], [60, 8], [64, 20], [56, 28]]) + xt([[34, 34], [44, 26], [50, 38], [40, 46]]) + xt([[52, 30], [64, 24], [68, 38], [56, 44]]) +
      xt([[36, 50], [46, 42], [52, 54], [42, 62]]) + xt([[50, 46], [62, 40], [66, 54], [54, 60]]) + xt([[42, 60], [52, 56], [58, 68], [46, 70]]) + xt([[26, 40], [34, 34], [38, 46], [30, 50]]) + xt([[64, 52], [74, 46], [76, 58], [66, 62]]) + xt([[30, 22], [38, 16], [40, 28], [33, 30]]) + xt([[64, 14], [72, 10], [74, 22], [66, 26]]) +
      line('M41 20L46 13M53 18L59 11M37 34L43 29M55 30L63 26M39 50L45 45M53 46L61 42M45 60L51 57', '#fff', 1.6, 0.8);
  });

  add('gummy-worm', 'Gummy worm', (a) => {
    const d1 = 'M18 28Q34 12 46 30Q56 46 66 40', d2 = 'M66 40Q86 28 86 56Q86 82 58 82';
    return sh(30) + P(d1 + d2.slice(d2.indexOf('Q') - 0), 'none', sw(14 + SW * 2)) + line(d2, '#ffa53d', 14) + line(d1, '#7ed957', 14) +
      line('M22 25Q34 15 44 29', '#c9f7a8', 3, 0.8) + line('M70 37Q84 30 82 52', '#ffd39a', 3, 0.8) + C(17, 27, 1.6, '#2d5a1c', N) + C(22, 22, 1.6, '#2d5a1c', N) +
      line('M40 24l2-1M50 38l1.6 1M74 46l2 0M80 66l1.6 1M66 78l1-1.6M30 20l1.6 1', '#fff', 1.6);
  });

  add('gummy-shark', 'Gummy shark', (a) => {
    const body = 'M7 40Q14 47 22 51Q40 34 62 35Q85 36 95 55Q86 71 62 74Q42 76 24 65Q16 73 5 80Q11 62 7 40Z';
    const blue = a.b('#3f8fe8', { u: [46, 40, 52], h: '#a6d4ff', s: '#2a5fc2' });
    return sh(42) + G(rot(-7, 50, 56),
      P('M47 39Q55 18 67 13Q63 28 68 39Z', blue) + P('M50 70Q46 82 37 87Q53 85 61 71Z', a.b('#3f8fe8', { s: '#2a5fc2' })) +
      a.in(P(body, blue), P('M0 58Q30 65 56 60Q80 56 100 58V100H0Z', a.l(['#eef8ff', '#c4e2fb'])) + E(52, 46, 17, 4.4, '#fff', op(0.35)) + E(30, 66, 7, 2.2, '#fff', op(0.45))) +
      line('M65 48q-2.4 5 0 10M70.5 48q-2.4 5 0 10M76 49q-2.2 4.5 0 9', '#2a5fc2', 1.8, 0.8) +
      C(84, 49, 3, '#1f2a4a', N) + C(85.2, 47.8, 1.1, '#fff', N) + P('M84 59q3.4 1.8 7-0.8', 'none', sw(1.7)) + E(80, 55, 3.4, 1.8, '#ff8fb1', N + op(0.5)) +
      gl(40, 44, 8, 2.4, -8, 0.6) + gl(61, 27, 1.8, 4.6, 30, 0.55)) +
      C(20, 26, 1.7, '#fff', N + op(0.85)) + C(88, 26, 1.4, '#fff', N + op(0.75)) + C(12, 88, 1.3, '#fff', N + op(0.6));
  });

  add('choc-coins', 'Chocolate coins', (a) => {
    const gold = () => a.b('#f6c443', { cx: 0.35, cy: 0.3, h: '#fff3b0', s: '#c98a1c' });
    const flat = (x, y) => P(`M${x - 19} ${y}V${y + 5}A19 6 0 0 0 ${x + 19} ${y + 5}V${y}Z`, a.l(['#f0b83a', '#b87a14'], 0, 0, 1, 0)) +
      E(x, y, 19, 6, gold()) + E(x, y, 13, 3.6, 'none', sc('#d39a26') + sw(1.4)) + line(`M${x - 15} ${y + 6}v3M${x - 7} ${y + 7}v3M${x + 1} ${y + 7.4}v3M${x + 9} ${y + 7}v3`, '#a96a10', 1.2, 0.7);
    const tear = 'M46 76L51 68L56 69L61 58L66 59L71 48L76 49L81 38L86 39L91 28L96 26';
    return sh(40) + flat(28, 83) + flat(30, 74) + flat(27, 65) +
      a.in(C(62, 46, 27, gold()),
        C(62, 46, 20, 'none', sc('#c98a1c') + sw(1.8)) + P(star(62, 45, 11, 4.8), '#ffe58a', sc('#c98a1c') + sw(1.6)) +
        P(tear + 'V100H46Z', a.b('#7a4430', { u: [74, 60, 26] })) + C(68, 62, 9, 'none', sc('#5e3222') + sw(2)) + line('M64 70Q74 70 78 58', '#a8694c', 2.2, 0.8)) +
      P(tear, 'none', sc('#fff3b0') + sw(1.8)) + P('M86 37Q99 33 97 47Q95 56 88 55Q93 46 86 37Z', a.l(['#fff3b0', '#e0a12a'], 0, 0, 1, 1), sw(2)) +
      gl(50, 30, 7, 3, -35, 0.6) + gl(20, 62, 4, 1.4, -5, 0.5);
  });

  add('ice-cream-bar', 'Ice-cream bar', (a, R) => {
    const bar = 'M30 30Q37 30 37 23Q43 23 43 17Q43 12 48 12H60Q70 12 70 22V66Q70 72 64 72H36Q30 72 30 66Z';
    return sh(14) + tube('M50 70V93', '#ecc994', 7) +
      a.in(P(bar, a.l(['#7a4430', '#4e2a1e'], 0, 0, 1, 0)), line('M29 31Q37 31 37 24Q43 24 43 18Q43 12.5 48 12', '#fff3dc', 7) + line('M34 42l6 5 6-5 6 5 6-5 6 5M34 56l6 5 6-5 6 5 6-5 6 5', '#9a6248', 2, 0.9) + dots(R, 54, 46, 14, 22, 16, '#e8c48e', 1.1) + E(36, 46, 2.2, 16, '#fff', op(0.25))) +
      line('M42 74Q44 80 47 74', '#5b3324', 3);
  });

  add('gumball-machine', 'Gumball machine', (a) => {
    const balls = [[34, 30, '#ff5f8f'], [46, 22, '#ffd23f'], [58, 28, '#4fc3f7'], [68, 38, '#7ddc6b'], [30, 44, '#b18cf2'], [42, 38, '#ff9f43'], [54, 42, '#ef3b52'], [66, 52, '#ffd23f'], [36, 56, '#4fc3f7'], [48, 54, '#7ddc6b'], [58, 58, '#ff5f8f'], [26, 34, '#7ddc6b'], [72, 26, '#b18cf2'], [50, 32, '#ffffff']];
    return sh(26) + a.in(C(50, 40, 27, '#eaf8ff'), balls.map(([x, y, c]) => C(x, y, 6.2, a.b(c), SO + sw(1.4))).join('') + E(38, 28, 4, 10, '#fff', op(0.55) + rot(30, 38, 28))) +
      P('M40 13Q40 8 50 8Q60 8 60 13Z', '#e23b4a', sw(2)) + C(50, 7, 3, '#e23b4a', sw(1.6)) +
      P('M28 62Q28 58 32 58H68Q72 58 72 62L76 90H24Z', a.b('#e23b4a', { cx: 0.35, cy: 0.2 })) + P('M41 68h18v12h-18Z', a.b('#e6e9f0', { s: '#a9b0c0' }), sw(1.8)) +
      C(50, 74, 3.4, '#c8ced9', sw(1.4)) + line('M47 74h6', OL, 1.4) + P('M44 82h12v6h-12Z', '#4a2a2c', N) + gl(32, 70, 2, 8, 6, 0.35);
  });

  add('licorice', 'Licorice twists', (a) => {
    const rr = 'M-6 -34Q-6 -38 -2 -38H2Q6 -38 6 -34V34Q6 38 2 38H-2Q-6 38 -6 34Z';
    let st = '';
    for (let y = -46; y < 46; y += 5) st += `M-9 ${y}L9 ${y + 7}`;
    const tw = (x, y, ang, col) => G(` transform="translate(${x} ${y}) rotate(${ang})"`, a.in(P(rr, a.l([lt(col, 0.25), col, dk(col, 0.2)], 0, 0, 1, 0)), line(st, dk(col, 0.28), 2.2) + line('M-2.5 -34V34', '#fff', 1.6, 0.35)));
    return sh(30) + tw(35, 54, -16, '#e5324a') + tw(65, 54, 16, '#e5324a') + tw(50, 50, 0, '#cf2140') +
      P('M30 66Q50 72 70 66L70 73Q50 79 30 73Z', '#ffd166', sw(1.8)) + P('M44 70Q38 80 34 84M56 70Q62 80 66 84', 'none', sc('#ffd166') + sw(2.6));
  });

  add('meringue', 'Meringue kisses', (a) => {
    const kiss = (x, y, s, col) => {
      const k = (v) => r1(v * s);
      return P(`M${r1(x - 15 * s)} ${y}Q${r1(x - 16 * s)} ${r1(y - 10 * s)} ${r1(x - 7 * s)} ${r1(y - 16 * s)}Q${r1(x - 1.5 * s)} ${r1(y - 21 * s)} ${x} ${r1(y - 30 * s)}Q${r1(x + 1.5 * s)} ${r1(y - 21 * s)} ${r1(x + 7 * s)} ${r1(y - 16 * s)}Q${r1(x + 16 * s)} ${r1(y - 10 * s)} ${r1(x + 15 * s)} ${y}Q${x} ${r1(y + 4 * s)} ${r1(x - 15 * s)} ${y}Z`, a.b(col, { cx: 0.35, cy: 0.35 })) +
        line(`M${x} ${r1(y - 28 * s)}Q${r1(x - 5 * s)} ${r1(y - 14 * s)} ${r1(x - 10 * s)} ${r1(y + 1 * s)}M${x} ${r1(y - 28 * s)}Q${r1(x - 1 * s)} ${r1(y - 12 * s)} ${r1(x - 3 * s)} ${r1(y + 2 * s)}M${x} ${r1(y - 28 * s)}Q${r1(x + 4 * s)} ${r1(y - 12 * s)} ${r1(x + 5 * s)} ${r1(y + 2 * s)}M${x} ${r1(y - 28 * s)}Q${r1(x + 7 * s)} ${r1(y - 14 * s)} ${r1(x + 11 * s)} ${r1(y + 1 * s)}`, lt(col, 0.55), 1.6 * s, 0.9) +
        gl(x - 6 * s, y - 10 * s, 2 * s, 4.5 * s, 25, 0.5) + line(`M${r1(x - 14 * s)} ${r1(y - 1)}Q${x} ${r1(y + 3 * s)} ${r1(x + 14 * s)} ${r1(y - 1)}`, dk(col, 0.12), 1.2, 0.5);
    };
    return sh(40) + kiss(50, 56, 1.45, '#c9aef3') + kiss(29, 88, 1.15, '#f9a8c6') + kiss(71, 88, 1.15, '#97e0c6');
  });

  add('hot-cocoa', 'Hot cocoa', (a) => {
    return sh(32) + line('M38 30Q32 22 38 16Q44 10 38 4M52 30Q46 22 52 16Q58 10 52 4', '#e0b8c6', 2.6, 0.9) +
      P('M72 52Q88 52 87 65Q86 78 70 77', 'none', sw(8 + SW * 2)) + P('M72 52Q88 52 87 65Q86 78 70 77', 'none', sc('#7aa7e8') + sw(8)) +
      a.in(P('M18 40H74V80Q74 90 64 90H28Q18 90 18 80Z', a.b('#7aa7e8', { cx: 0.3, cy: 0.3 })), P('M38 62q-3-4 0-6q3-1 3 2q0-3 3-2q3 2 0 6l-3 3Z', '#fff', op(0.9)) + P('M56 72q-3-4 0-6q3-1 3 2q0-3 3-2q3 2 0 6l-3 3Z', '#fff', op(0.9)) + E(25, 62, 2.4, 14, '#fff', op(0.35))) +
      E(46, 40, 28, 6, '#ffffff', sw(2)) + E(46, 41, 24, 4.4, a.b('#8a5236'), N) +
      P('M30 37l7-2 2 6-7 2Z', '#fffaf2', sw(1.4)) + P('M42 34l7 1-1 6-7-1Z', '#ffc8da', sw(1.4)) + P('M55 36l7-1 1 6-7 1Z', '#fffaf2', sw(1.4));
  });

  add('choco-strawberry', 'Choc strawberry', (a, R) => {
    const body = 'M50 92Q28 82 24 58Q22 40 36 33Q50 28 64 33Q78 40 76 58Q72 82 50 92Z';
    let seeds = '';
    [[34, 42], [44, 38], [56, 38], [66, 42], [40, 50], [52, 47], [62, 51], [30, 52], [70, 53]].forEach(([x, y]) => { seeds += E(x, y, 1, 1.6, '#ffe07a', N); });
    return sh(18) + a.in(P(body, a.b('#ec3349', { cx: 0.35, cy: 0.25 })), seeds + P('M10 60Q20 54 30 60Q40 54 50 60Q60 54 70 60Q80 54 92 60V100H10Z', a.l(['#6e3d2a', '#4a2619'])) +
      line('M30 70Q40 64 50 72Q60 64 72 70M34 80Q44 74 52 82Q60 76 66 80', '#fff6ea', 1.8) + gl(34, 44, 3, 6, 25, 0.5)) +
      P('M50 33L40 22L47 26L50 16L53 26L60 22Z', '#5fb84a', sw(1.8)) + P('M50 18V10', 'none', sc('#4a8f36') + sw(2.4));
  });

  add('taiyaki', 'Taiyaki', (a) => {
    const body = 'M12 54Q18 34 44 32Q64 32 72 44L90 30Q87 50 91 70L72 62Q64 76 44 76Q18 74 12 54Z';
    return sh(40) + a.in(P(body, a.b('#e09a4c', { cx: 0.4, cy: 0.3 })), line('M40 46q4 4 8 0q4 4 8 0q4 4 8 0M36 56q4 4 8 0q4 4 8 0q4 4 8 0M42 66q4 4 8 0q4 4 8 0', '#b8692c', 1.6) + line('M74 40L86 34M74 52L88 52M74 62L86 66', '#c57a36', 1.6) + P('M12 60Q30 72 50 76V90H0Z', '#c9782e', op(0.5))) +
      P('M40 33Q48 22 60 34', '#e8a45a', sw(2)) + C(25, 48, 4, '#fff3dc', sw(1.6)) + C(25.5, 48.5, 2, '#3a2418', N) + line('M14 58Q18 61 22 59', '#7a4422', 1.6) + gl(30, 40, 5, 2, -25, 0.45);
  });

  add('star-cookie', 'Star cookie', (a, R) => {
    return sh(32) + P(star(50, 52, 44, 21), a.b('#d9984f'), ' stroke-linejoin="round"' + sw(7 + SW)) + P(star(50, 52, 44, 21), '#d9984f', N) +
      P(star(50, 52, 37, 17.5), a.b('#ffd85c', { cx: 0.4, cy: 0.35 }), sw(1.6) + ' stroke-linejoin="round"') + sprinkles(R, 50, 54, 16, 14, 12, ['#ff5f8f', '#4fc3f7', '#7ddc6b', '#ffffff', '#b18cf2']) + gl(40, 40, 4, 2, -30, 0.6);
  });

  add('banana-split', 'Banana split', (a) => {
    const ban = (d) => P(d, a.l(['#fff2a8', '#f3cf4a']), sw(2));
    return sh(44) + ban('M6 60Q10 46 22 50Q40 58 52 70Q30 74 14 70Q6 68 6 60Z') + ban('M94 60Q90 46 78 50Q60 58 48 70Q70 74 86 70Q94 68 94 60Z') +
      C(30, 52, 12, a.b('#f9a3bb')) + C(70, 52, 12, a.b('#8c5538')) + C(50, 47, 13, a.b('#fff1d1')) +
      P('M8 64Q12 84 50 86Q88 84 92 64Z', a.l(['#e2f5ff', '#b6dff5']), sw(2.2)) + P('M18 70Q50 82 82 70', 'none', sc('#fff') + sw(1.6) + op(0.7)) +
      P('M40 40Q40 31 50 31Q60 31 60 40Q50 43 40 40Z', '#fffdf8') + P('M22 44Q22 37 30 37Q38 37 38 44Q30 46 22 44Z', '#fffdf8') + P('M62 44Q62 37 70 37Q78 37 78 44Q70 46 62 44Z', '#fffdf8') +
      line('M22 52q4 4 8 0t8 0M42 50q4 4 8 0t8 0M62 52q4 4 8 0t8 0', '#6b3a26', 2) + cherry(a, 50, 28, 5) + cherry(a, 30, 34, 4) + cherry(a, 70, 34, 4);
  });

  add('popcorn', 'Caramel popcorn', (a) => {
    const pops = [[30, 42, '#fff6d8'], [40, 34, '#f4c063'], [50, 30, '#fff6d8'], [60, 34, '#fff6d8'], [70, 42, '#f4c063'], [36, 46, '#fff6d8'], [48, 42, '#f4c063'], [62, 44, '#fff6d8'], [44, 22, '#fff6d8'], [56, 21, '#f4c063'], [26, 48, '#f4c063'], [74, 49, '#fff6d8']];
    const pop = (x, y, c) => uni(C(x - 3, y, 4.4, c) + C(x + 3, y - 1, 4.4, c) + C(x, y - 4, 4.2, c) + C(x, y + 2.5, 4, c));
    return sh(26) + pops.map(([x, y, c]) => pop(x, y, c)).join('') +
      a.in(P('M24 48L32 92H68L76 48Z', '#fffaf2'), P('M24 40h8v60h-8Z M40 40h8v60h-8Z M56 40h8v60h-8Z M72 40h8v60h-8Z', '#e8384a') + E(32, 66, 2, 16, '#fff', op(0.3))) +
      P('M22 48H78L77 54H23Z', '#ffd166', sw(1.8)) + C(50, 72, 7, '#ffd166', sw(1.6)) + P(star(50, 72, 5, 2.2), '#e8384a', N);
  });

  add('jam-jar', 'Strawberry jam', (a) => {
    const jar = 'M28 36H72V84Q72 92 64 92H36Q28 92 28 84Z';
    let check = '';
    for (let i = 0; i < 9; i++) check += `M${14 + i * 8} 16h4v30h-4Z`;
    let check2 = '';
    for (let j = 0; j < 4; j++) check2 += `M10 ${20 + j * 7}h80v3.5h-80Z`;
    return sh(26) + a.in(P(jar, '#f2fbff'), P('M24 44H76V96H24Z', a.b('#d42b45', { cx: 0.35, cy: 0.3 })) + E(34, 62, 2.6, 18, '#fff', op(0.4))) +
      E(50, 66, 13, 10, '#fff7ea', sw(1.8)) + P('M50 73Q43 68 44 63Q46 59 50 62Q54 59 56 63Q57 68 50 73Z', '#e8344a', sw(1.2)) + P('M47 60.5L50 58L53 60.5', '#5fb84a', sw(1.1)) +
      a.in(P('M20 30Q18 22 30 21H70Q82 22 80 30L86 42Q50 48 14 42Z', '#fffaf6'), P(check, '#ff9fb8', op(0.6)) + P(check2, '#ff9fb8', op(0.6))) +
      line('M24 36Q50 41 76 36', '#e8384a', 2.4);
  });

  add('candy-egg', 'Candy egg', (a) => {
    return sh(26) + a.in(P('M50 10Q77 12 79 52Q79 86 50 90Q21 86 21 52Q23 12 50 10Z', a.b('#a9b9f7', { cx: 0.38, cy: 0.3 })),
      P('M10 44L18 38L26 44L34 38L42 44L50 38L58 44L66 38L74 44L82 38L90 44V52L82 46L74 52L66 46L58 52L50 46L42 52L34 46L26 52L18 46L10 52Z', '#ff8fb8') +
      line('M10 62H90', '#fffaf2', 3.6) + C(30, 72, 2.6, '#ffd85c') + C(42, 76, 2.6, '#7ddc6b') + C(54, 76, 2.6, '#ffd85c') + C(66, 72, 2.6, '#7ddc6b') + C(36, 26, 2.2, '#fffaf2') + C(50, 22, 2.2, '#ff8fb8') + C(64, 26, 2.2, '#fffaf2') + C(44, 32, 1.8, '#ffd85c') + C(56, 32, 1.8, '#ffd85c') +
      gl(36, 30, 4, 9, 25, 0.45));
  });

  add('gingerbread-house', 'Gingerbread house', (a) => {
    const g = a.b('#c07a3e', { cx: 0.35, cy: 0.3 });
    return sh(38) + P('M66 30h9v18h-9Z', '#a8652e', sw(2)) + P('M64.5 28q5-4 12 0v3h-12Z', '#fffaf2', sw(1.6)) +
      P('M20 50H80V88H20Z', g) + P('M12 54L50 18L88 54Z', a.b('#8d4f27', { cx: 0.5, cy: 0.2 })) +
      P('M12 54Q16 60 20 54Q24 60 28 54Q32 60 36 54Q40 60 44 54Q48 60 52 54Q56 60 60 54Q64 60 68 54Q72 60 76 54Q80 60 84 54Q88 58 88 54L50 19Z', 'none', sc('#fffaf2') + sw(3)) +
      C(32, 44, 2.6, '#ef3b52', sw(1.2)) + C(44, 36, 2.6, '#7ddc6b', sw(1.2)) + C(56, 36, 2.6, '#4fc3f7', sw(1.2)) + C(68, 44, 2.6, '#ffd23f', sw(1.2)) + C(50, 46, 2.6, '#ff8fc8', sw(1.2)) +
      P('M42 88V72Q42 64 50 64Q58 64 58 72V88Z', '#7a4422', sw(2)) + C(54, 77, 1.4, '#ffd23f', N) +
      P('M26 64h10v10h-10Z', '#ffe9a8', sw(1.8)) + P('M64 64h10v10h-10Z', '#ffe9a8', sw(1.8)) + line('M31 64v10M26 69h10M69 64v10M64 69h10', '#fffaf2', 1.6) +
      P('M18 86Q30 82 42 86H58Q70 82 82 86V90H18Z', '#fffaf2', sw(1.8));
  });

  add('candy-corn', 'Candy corn', (a) => {
    const d = 'M50 11Q56 11 61 26L80 78Q82 89 70 89H30Q18 89 20 78L39 26Q44 11 50 11Z';
    return sh(26) + a.in(P(d, '#fff'), P('M0 62H100V100H0Z', a.l(['#ffd84a', '#f6b81f'])) + P('M0 36H100V62H0Z', a.l(['#ffa24a', '#f57f22'])) + P('M0 0H100V36H0Z', '#fffaf2') + gl(34, 60, 3, 18, 18, 0.45)) +
      line('M36 36H64M27 62H73', OL, 1.2, 0.35);
  });

  FM.decks.register({
    id: 'sweets',
    name: 'Sweet Shop',
    blurb: 'Glossy cakes, candies and treats.',
    accent: '#f0679b',
    faceBg: 'linear-gradient(160deg,#fde2ec,#fff7ec)',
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
