/* FlipMatch - "Critter Club" deck: kawaii chibi animals, every face drawn in code (100% original). See DESIGN.md "Deck API". */
window.FM = window.FM || {};
(function () {
  'use strict';
  if (!FM.decks) return;

  // ---------- tiny SVG kit ----------
  const OL = '#3b2723', SW = 2.5, DARK = '#2a1a20';
  const r1 = (n) => Math.round(n * 10) / 10;
  const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const lt = (c, t) => mix(c, '#ffffff', t), dk = (c, t) => mix(c, '#2a1430', t);
  const N = ' stroke="none"', SO = ` stroke="${OL}"`;
  const sw = (w) => ` stroke-width="${w}"`, op = (o) => ` opacity="${o}"`, sc = (c) => ` stroke="${c}"`;
  const rot = (a, x, y) => ` transform="rotate(${a} ${x} ${y})"`;
  const E = (cx, cy, rx, ry, f, x = '') => `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${f}"${x}/>`;
  const C = (cx, cy, r, f, x = '') => `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="${f}"${x}/>`;
  const P = (d, f, x = '') => `<path d="${d}" fill="${f}"${x}/>`;
  const G = (attr, s) => `<g${attr}>${s}</g>`;
  const mir = (s) => `<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`;
  const both = (s) => s + mir(s);
  // union: thick outline pass, then the same shapes without stroke hide inner seams
  const uni = (s) => G(sw(SW * 2), s) + G(N, s);
  // outlined "tube" (legs, necks, branches, tails)
  const tube = (d, col, w) => P(d, 'none', sw(w + SW * 2)) + P(d, 'none', sc(col) + sw(w));
  const sh = (rx, cy = 93) => E(50, cy, rx, 3.6, '#24473a', N + op(0.14));
  const gl = (x, y, rx, ry, a = -30, o = 0.55) => E(x, y, rx, ry, '#fff', N + op(o) + rot(a, r1(x), r1(y)));
  const eye = (x, y, r = 5) => E(x, y, r, r * 1.12, DARK, N) + C(x + r * 0.34, y - r * 0.42, r * 0.42, '#fff', N) + C(x - r * 0.36, y + r * 0.42, r * 0.18, '#fff', N);
  const eyes = (x1, x2, y, r) => eye(x1, y, r) + eye(x2, y, r);
  const ringEye = (x, y, r, ring = '#fff') => C(x, y, r * 1.32, ring, N) + eye(x, y + r * 0.08, r);
  const cheek = (x, y, s = 1) => E(x, y, 5.6 * s, 3.4 * s, '#ff7d96', N + op(0.5));
  const cheeks = (x1, x2, y, s = 1) => cheek(x1, y, s) + cheek(x2, y, s);
  const nose = (x, y, w = 4.5, c = DARK) => P(`M${r1(x - w)} ${r1(y - 1)}Q${x} ${r1(y - 3.6)} ${r1(x + w)} ${r1(y - 1)}Q${r1(x + w * 0.6)} ${r1(y + 3)} ${x} ${r1(y + 3.2)}Q${r1(x - w * 0.6)} ${r1(y + 3)} ${r1(x - w)} ${r1(y - 1)}Z`, c, sw(1.2)) + gl(x - w * 0.3, y - 1.4, w * 0.32, 0.9, -10, 0.6);
  const mouth = (x, y, w = 3) => P(`M${x} ${r1(y - 2.2)}V${y}M${r1(x - w)} ${y}q${r1(w / 2)} ${r1(w * 0.8)} ${w} 0q${r1(w / 2)} ${r1(w * 0.8)} ${w} 0`, 'none', sw(1.7));
  const smile = (x, y, w = 4) => P(`M${r1(x - w)} ${y}q${w} ${r1(w * 0.85)} ${r1(w * 2)} 0`, 'none', sw(1.8));
  const happy = (x, y, w = 3.6) => P(`M${r1(x - w)} ${y}q${w} ${r1(-w * 1.1)} ${r1(w * 2)} 0`, 'none', sw(2.1));

  function scallop(cx, cy, r, n, amp, start = -90, a1) { // bumpy circle (mane, wool, fan)
    const span = a1 === undefined ? 360 : a1 - start;
    let d = '';
    for (let i = 0; i <= n; i++) {
      const t = (start + i * span / n) * Math.PI / 180;
      const x = cx + r * Math.cos(t), y = cy + r * Math.sin(t);
      if (!i) { d += `M${r1(x)} ${r1(y)}`; continue; }
      const m = (start + (i - 0.5) * span / n) * Math.PI / 180;
      d += `Q${r1(cx + (r + amp * 2) * Math.cos(m))} ${r1(cy + (r + amp * 2) * Math.sin(m))} ${r1(x)} ${r1(y)}`;
    }
    return d + (a1 === undefined ? 'Z' : '');
  }
  function spikes(cx, cy, ro, ri, a0, a1, n) {
    let d = '';
    for (let i = 0; i <= n * 2; i++) {
      const t = (a0 + (a1 - a0) * i / (n * 2)) * Math.PI / 180, r = i % 2 ? ro : ri;
      d += (i ? 'L' : 'M') + r1(cx + r * Math.cos(t)) + ' ' + r1(cy + r * Math.sin(t));
    }
    return d;
  }
  function leaf(x1, y1, x2, y2, w) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w * 2, ny = dx / L * w * 2;
    return `M${r1(x1)} ${r1(y1)}Q${r1(mx + nx)} ${r1(my + ny)} ${r1(x2)} ${r1(y2)}Q${r1(mx - nx)} ${r1(my - ny)} ${r1(x1)} ${r1(y1)}Z`;
  }
  function spiral(cx, cy, r0, r9, turns, a0 = 0) {
    const n = Math.round(turns * 16); let d = '';
    for (let i = 0; i <= n; i++) {
      const t = a0 + i / n * turns * Math.PI * 2, r = r0 + (r9 - r0) * i / n;
      d += (i ? 'L' : 'M') + r1(cx + r * Math.cos(t)) + ' ' + r1(cy + r * Math.sin(t));
    }
    return d;
  }
  const hex = (cx, cy, r) => 'M' + [0, 1, 2, 3, 4, 5].map((i) => { const t = (i * 60 + 30) * Math.PI / 180; return r1(cx + r * Math.cos(t)) + ' ' + r1(cy + r * Math.sin(t)); }).join('L') + 'Z';

  function Art() {
    let defs = '', n = 0;
    const id = () => 'k' + n++;
    const a = {
      defs: () => defs,
      // soft "ball" shading: highlight top-left, plum-tinted shadow
      b(c, o = {}) {
        const i = id(), h = o.h || lt(c, o.l === undefined ? 0.42 : o.l), s = o.s || dk(c, o.d === undefined ? 0.22 : o.d);
        const g = o.u ? ` gradientUnits="userSpaceOnUse" cx="${o.u[0]}" cy="${o.u[1]}" r="${o.u[2]}"` : ` cx="${o.cx === undefined ? 0.36 : o.cx}" cy="${o.cy === undefined ? 0.3 : o.cy}" r="${o.r === undefined ? 0.8 : o.r}"`;
        defs += `<radialGradient id="${i}"${g}><stop offset="0" stop-color="${h}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${s}"/></radialGradient>`;
        return `url(#${i})`;
      },
      l(stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) {
        const i = id();
        defs += `<linearGradient id="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">` + stops.map((s, k) => `<stop offset="${Array.isArray(s) ? s[0] : r1(k / (stops.length - 1) * 100) / 100}" stop-color="${Array.isArray(s) ? s[1] : s}"/>`).join('') + '</linearGradient>';
        return `url(#${i})`;
      },
      cl(shapes, inner) { const i = id(); defs += `<clipPath id="${i}">${shapes}</clipPath>`; return `<g clip-path="url(#${i})" stroke="none">${inner}</g>`; },
      // el: one element (no stroke attr) -> fill, clipped markings, outline on top
      in(el, inner) {
        const bare = el.replace(/ fill="[^"]*"/, '');
        return el.replace('/>', N + '/>') + a.cl(bare, inner) + el.replace(/ fill="[^"]*"/, ' fill="none"');
      },
    };
    return a;
  }

  const L = [];
  const add = (key, label, fn) => L.push([key, label, fn]);

  // ================= faces =================
  add('fox', 'Fox', (a) => {
    const fur = a.b('#ef7434');
    const ear = a.in(P('M14 52Q10 21 22 7Q37 14 45 31Z', fur), E(22, 6, 12, 10.5, '#43261f') + P('M20 43Q19 27 24.5 19Q31 24 36 32Z', '#ffdcc2'));
    return sh(27) + both(ear) +
      a.in(P('M50 27C69 27 83 38 85 53L94 63L84 66Q77 87 50 88Q23 87 16 66L6 63L15 53C17 38 31 27 50 27Z', fur),
        P('M0 63Q20 55 34 62Q44 67 46 58Q50 50 54 58Q56 67 66 62Q80 55 100 63V100H0Z', '#fff4e6')) +
      eyes(36, 64, 56, 5.2) + cheeks(26, 74, 69) + nose(50, 66.5) + mouth(50, 72);
  });

  add('wolf', 'Wolf', (a) => {
    const fur = a.b('#6f80a2');
    const ear = a.in(P('M16 52Q13 20 24 5Q36 16 44 31Z', fur), P('M21 44Q20 27 25 17Q31 25 36 33Z', '#f4cdd6'));
    return sh(27) + both(ear) +
      a.in(P('M50 27C69 27 82 37 84 50L92 55L86 61L94 67L83 70Q76 88 50 88Q24 88 17 70L6 67L14 61L8 55L16 50C18 37 31 27 50 27Z', fur),
        P('M35 25Q50 21 65 25Q60 42 50 50Q40 42 35 25Z', '#52618a') + P('M0 64Q20 56 34 62Q44 67 46 58Q50 51 54 58Q56 67 66 62Q80 56 100 64V100H0Z', '#eef1f8')) +
      eyes(36, 64, 56, 5) + cheeks(26, 74, 69) + nose(50, 66.5, 5) + mouth(50, 72);
  });

  add('bear', 'Bear', (a) => {
    const fur = a.b('#a0683d');
    return sh(27) + both(C(23, 31, 11, fur) + C(23, 31, 5.5, '#ecc59b', N)) + E(50, 59, 35, 30, fur) +
      E(50, 70, 13.5, 10, a.b('#f2d3a8'), sw(2)) + nose(50, 66, 5.2) + mouth(50, 72, 3.2) +
      eyes(35, 65, 56, 5) + cheeks(25, 75, 67);
  });

  add('polar-bear', 'Polar bear', (a) => {
    const fur = a.b('#ffffff', { s: '#bfd0e2', l: 0 });
    return sh(28) + both(C(24, 35, 9.5, fur) + C(24, 35, 4.8, '#ecd5de', N)) + E(50, 61, 37, 29, fur) +
      E(50, 71, 12.5, 9.5, '#fdfaf2', sw(1.8)) + nose(50, 67, 6, '#28232c') + mouth(50, 73, 3) +
      eyes(34, 66, 58, 4.6) + cheeks(24, 76, 69);
  });

  add('raccoon', 'Raccoon', (a) => {
    const fur = a.b('#a3978d'), wh = '#f8f3ee', mask = '#3f3539';
    const ear = a.in(P('M15 47Q12 22 24 13Q35 18 41 33Z', fur), P('M20 40Q19 25 25 19Q31 24 35 33Z', mask) + E(24, 12, 8, 4, wh));
    return sh(27) + both(ear) +
      a.in(P('M50 28C70 28 83 40 85 54L94 62L85 65Q78 86 50 87Q22 86 15 65L6 62L15 54C17 40 30 28 50 28Z', fur),
        P('M46 27H54L52.5 46H47.5Z', '#7d7068') + both(E(35, 44.5, 9, 3.4, wh, rot(-10, 35, 44.5))) +
        P('M3 60Q18 45 34 48Q45 50 50 57Q55 50 66 48Q82 45 97 60Q84 68 68 65Q57 63 50 68Q43 63 32 65Q16 68 3 60Z', mask) +
        E(50, 78, 18, 13, wh) + E(20, 70, 9, 6, wh) + E(80, 70, 9, 6, wh)) +
      ringEye(35, 56, 4.6) + ringEye(65, 56, 4.6) + nose(50, 70, 4.6) + mouth(50, 76, 3) + cheeks(26, 74, 72, 0.9);
  });

  add('koala', 'Koala', (a) => {
    const fur = a.b('#b4bcc9');
    const ear = C(19, 41, 17, fur) + C(20.5, 42.5, 10.5, '#f8f2f4', N) + P('M10 36l4 3M9 44l5 0M12 51l4-3', 'none', sc('#d8d0d8') + sw(1.6));
    return sh(28) + both(ear) + E(50, 60, 32, 29, fur) +
      P('M42.5 59Q42.5 51 50 51Q57.5 51 57.5 59Q57.5 74 50 74Q42.5 74 42.5 59Z', a.b('#4d4756'), sw(2)) + gl(47, 56, 2, 3.4, 10, 0.5) +
      eyes(34, 66, 58, 4.6) + cheeks(26, 74, 69) + smile(50, 78, 3.4);
  });

  add('monkey', 'Monkey', (a) => {
    const fur = a.b('#85543a', { u: [40, 38, 48] }), face = '#f7d4ae';
    const faceS = C(40, 51, 12.5, face) + C(60, 51, 12.5, face) + E(50, 67, 20, 14, face);
    return sh(26) + both(C(17, 57, 11, a.b('#85543a')) + C(17, 57, 6.3, '#f7c9a5', N)) +
      uni(C(50, 54, 31, fur) + P('M41 26Q42 12 54 13Q48 17 51 22Q57 16 62 21Q55 22 55 28Z', fur)) +
      G(sw(1.8), faceS) + G(N, faceS) +
      eyes(40, 60, 51, 4.6) + C(46.5, 62, 1.4, DARK, N) + C(53.5, 62, 1.4, DARK, N) + P('M40 68Q50 77 60 68', 'none', sw(1.8)) + cheeks(30, 70, 64);
  });

  add('elephant', 'Elephant', (a) => {
    const sk = a.b('#8fb5df', { u: [40, 38, 50] });
    const ear = P('M32 34Q6 22 5 50Q5 76 31 69Z', a.b('#8fb5df', { cx: 0.2 })) + P('M28 39Q12 32 11 50Q11 66 28 63Z', '#f6bccc', N);
    return sh(24) + both(ear) +
      P('M58 73.7A25 25 0 1 0 42 73.7Q40 84 49 89Q60 94 64 86Q58 87 56.5 82Q55.5 78 58 73.7Z', sk) +
      P('M44.5 79q4 1.6 8 0M45.5 84.5q3 1.4 6 0', 'none', sw(1.5)) + P('M44 31q6-4 12 0', 'none', sc('#6f93bd') + sw(1.6)) +
      eyes(40, 60, 49, 4.6) + cheeks(32, 68, 60);
  });

  add('hippo', 'Hippo', (a) => {
    const sk = a.b('#b49bda');
    return sh(30) + both(E(28, 27, 6.5, 7.5, sk) + E(28, 28, 3.2, 4.2, '#f0a8c8', N)) + E(50, 46, 27, 22, sk) +
      E(50, 70, 36, 19, a.b('#cdb9ec')) + E(39, 64, 3.4, 2.3, '#6b4e92', N) + E(61, 64, 3.4, 2.3, '#6b4e92', N) +
      P('M41 79.5L42 84.5H47L47.5 81.5Z', '#fff', sw(1.3)) + P('M59 79.5L58 84.5H53L52.5 81.5Z', '#fff', sw(1.3)) +
      P('M31 76Q50 86 69 76', 'none', sw(1.9)) + eyes(38, 62, 40, 4.6) + cheeks(24, 76, 72);
  });

  add('zebra', 'Zebra', (a) => {
    const wh = a.b('#ffffff', { s: '#cdd1dc', l: 0 }), bk = '#2e2a33';
    const ear = a.in(P('M30 31Q19 13 25 4Q38 9 41 22Z', wh), P('M28 24Q24 14 27 9Q34 13 36 22Z', bk));
    const half = 'M43 15Q47 24 46 34M36 20Q40 26 39 31M24 36Q28 38 31 36M21 46Q25 48 29 46M22 57Q26 59 29 57M30 67Q37 68 42 63';
    const st = P('M50 14V32', 'none', sc(bk) + sw(4.4)) + P(half, 'none', sc(bk) + sw(4.2)) + mir(P(half, 'none', sc(bk) + sw(4.2)));
    return sh(22) + P('M38 22Q39 4 46 11Q50 0 54 11Q61 4 62 22Z', bk) + both(ear) +
      a.in(P('M50 16C69 16 76 31 74 47C73 57 69 63 68 71Q67 91 50 91Q33 91 32 71C31 63 27 57 26 47C24 31 31 16 50 16Z', wh), st + E(50, 82, 21, 13, '#4b4552')) +
      E(43.5, 80, 2.2, 3, '#1f1a22', N) + E(56.5, 80, 2.2, 3, '#1f1a22', N) +
      ringEye(38, 52, 4.6) + ringEye(62, 52, 4.6) + cheeks(33, 67, 63, 0.9);
  });

  add('pig', 'Pig', (a) => {
    const sk = a.b('#f7a7b6');
    return sh(27) + both(P('M18 45L14 15Q31 18 43 31Z', sk) + P('M21 37L19 22Q29 24 35 31Z', '#ee8399', N)) + E(50, 58, 36, 30, sk) +
      E(50, 67, 13, 9.5, a.b('#f2899f'), sw(2)) + E(45.3, 67, 2, 3.2, '#b54f69', N) + E(54.7, 67, 2, 3.2, '#b54f69', N) +
      eyes(34, 66, 54, 4.8) + cheeks(23, 77, 66) + P('M45.5 80q4.5 3 9 0', 'none', sw(1.7));
  });

  add('cow', 'Cow', (a) => {
    const wh = a.b('#ffffff', { s: '#d9d2cc', l: 0 }), bk = '#302b33';
    const horn = P('M29 31Q17 27 17 12Q24 20 35 23Z', a.b('#f5e2b2'));
    const ear = P('M25 42Q7 35 4 45Q8 52 26 49Z', wh) + P('M21 43.5Q11 40.5 8.5 45Q12 48.5 21 47Z', '#f4b5c2', N);
    return sh(26) + both(horn + ear) +
      a.in(P('M50 22C68 22 76 32 76 48L77 62Q78 89 50 89Q22 89 23 62L24 48C24 32 32 22 50 22Z', wh),
        P('M47 18Q36 22 38 33Q46 42 40 50Q32 57 19 51V16Z', bk) + E(67, 30, 7.5, 5.5, bk, rot(25, 67, 30)) + E(50, 76, 27, 15.5, a.b('#f7b9c4'), SO + sw(1.8))) +
      E(41.5, 76, 2.6, 3.6, '#b9576c', N) + E(58.5, 76, 2.6, 3.6, '#b9576c', N) + P('M44 84q6 3 12 0', 'none', sw(1.6)) +
      ringEye(37, 51, 4.6) + ringEye(63, 51, 4.6) + cheeks(29, 71, 61, 0.85);
  });

  add('lion', 'Lion', (a) => {
    const mane = a.b('#d97a2e', { r: 0.7, cx: 0.4, cy: 0.35 }), face = a.b('#fac862');
    return sh(30) + P(scallop(50, 52, 37, 13, 4.5), mane) + P(scallop(50, 54, 29, 11, 3, -70), '#ec9a42', N) +
      both(C(31, 34, 7.5, face) + C(31, 34, 3.6, '#f5a571', N)) + C(50, 56, 25, face) +
      both(E(45, 67, 6.5, 5, '#fff3dc', N)) + P('M45 61.5Q50 59 55 61.5Q52.6 66 50 66.4Q47.4 66 45 61.5Z', '#7a4232', sw(1.2)) +
      mouth(50, 71, 3) + eyes(40, 60, 54, 4.4) + cheeks(32, 68, 64);
  });

  add('tiger', 'Tiger', (a) => {
    const fur = a.b('#f7a440'), bk = '#3b2a2a', wh = '#fff6ea';
    return sh(27) + both(C(24, 31, 10, fur) + C(24, 31, 5.2, wh, N)) +
      a.in(P('M50 28C70 28 84 40 85 54L92 59L86 63L90 69L82 71Q74 88 50 88Q26 88 18 71L10 69L14 63L8 59L15 54C16 40 30 28 50 28Z', fur),
        P('M46.5 27H53.5L50 37Z', bk) + both(P('M38 28Q44 33 42 42Q40 35 35 30Z', bk) + P('M4 50Q18 50 25 56Q16 55 4 54Z', bk) + P('M6 62Q19 61 25 65Q17 66 6 66Z', bk) + E(36, 46, 5, 2.8, wh)) +
        P('M29 72Q30 61 41 62Q50 65 59 62Q70 61 71 72Q67 89 50 89Q33 89 29 72Z', wh)) +
      nose(50, 66, 4.6, '#f28a9a') + mouth(50, 72, 3) + eyes(36, 64, 55, 5) + cheeks(26, 74, 69);
  });

  add('bunny', 'Bunny', (a) => {
    const fur = a.b('#fffdfa', { s: '#e1d3d6', l: 0 });
    const ear = E(36, 27, 9.5, 21, fur, rot(-12, 36, 27)) + E(36, 29, 4.6, 15, '#f7b2c3', N + rot(-12, 36, 29));
    return sh(26) + both(ear) + E(50, 65, 32, 25, fur) +
      eyes(39, 61, 63, 4.6) + P('M47.4 70Q50 68.4 52.6 70Q51.4 72.6 50 72.6Q48.6 72.6 47.4 70Z', '#f48aa6', sw(1.1)) +
      P('M50 72.6V74.5M47 74.5q1.5 1.9 3 0q1.5 1.9 3 0', 'none', sw(1.5)) + cheeks(30, 70, 72, 1.15);
  });

  add('frog', 'Frog', (a) => {
    const sk = a.b('#72c14c', { u: [38, 34, 62] });
    const head = E(50, 64, 40, 25, sk);
    return sh(32) + uni(C(30, 37, 15, sk) + C(70, 37, 15, sk) + head) + a.cl(head, E(50, 90, 33, 15, '#cdeea0')) +
      C(30, 36, 10, '#fff', sw(1.8)) + C(70, 36, 10, '#fff', sw(1.8)) + eye(30.5, 37, 5.8) + eye(70.5, 37, 5.8) +
      C(45, 55, 1.3, '#2f5a22', N) + C(55, 55, 1.3, '#2f5a22', N) + P('M31 65Q50 81 69 65', 'none', sw(2.2)) + cheeks(21, 79, 64);
  });

  add('deer', 'Deer', (a) => {
    const fur = a.b('#d48f4f'), cr = '#fcebd3';
    const antler = tube('M37 30Q33 18 36 7M35 19Q28 17 25 9', '#e6c58e', 3.4);
    const ear = P('M29 47Q11 33 4 41Q7 56 28 55Z', fur) + P('M26 48Q14 39 9 43Q12 52 26 52Z', '#f8c8b4', N);
    return sh(24) + both(antler + ear) +
      a.in(P('M50 26C68 26 78 38 76 54Q74 66 66 74Q61 88 50 88Q39 88 34 74Q26 66 24 54C22 38 32 26 50 26Z', fur),
        E(50, 79, 15, 12, cr) + C(43, 37, 2.7, cr) + C(51, 32.5, 2.1, cr) + C(57, 38.5, 2.4, cr)) +
      nose(50, 73.5, 4.6) + mouth(50, 79, 2.5) + eyes(38, 62, 55, 5) + cheeks(30, 70, 66);
  });

  add('moose', 'Moose', (a) => {
    const fur = a.b('#6e4834'), ant = a.b('#dcb87b');
    const antler = P('M34 34Q15 36 8 24Q5 15 9 9Q12 16 16 16Q14 8 19 4Q21 11 24 12Q24 4 30 3Q31 11 33 14Q37 22 38 31Z', ant);
    const ear = P('M31 46Q18 39 12 46Q18 54 32 52Z', fur) + P('M28 47Q20 43 16 46.5Q20 50 28 50Z', '#c48f78', N);
    return sh(26) + both(antler + ear) +
      a.in(P('M50 28C64 28 70 38 69 50Q68 58 71 66Q75 89 50 90Q25 89 29 66Q32 58 31 50C30 38 36 28 50 28Z', fur), E(50, 78, 23, 17, '#9a7053')) +
      E(43.5, 78, 2.6, 3.6, '#3a2420', N) + E(56.5, 78, 2.6, 3.6, '#3a2420', N) + P('M44 86q6 2.6 12 0', 'none', sw(1.6)) +
      ringEye(40, 51, 4.3, '#f6e7d6') + ringEye(60, 51, 4.3, '#f6e7d6') + cheeks(33, 67, 62, 0.85);
  });

  add('puppy', 'Puppy', (a) => {
    const fur = a.b('#fbe7c9'), br = a.b('#a96a3e', { cx: 0.3, cy: 0.2 });
    return sh(27) + a.in(E(50, 56, 32, 30, fur), E(65, 49, 12, 11, '#c98a55')) +
      both(P('M27 33Q9 32 8 56Q8 72 19 74Q28 71 29 58Z', br)) +
      E(50, 68, 14.5, 10.5, '#fff8ec', sw(1.8)) + P('M46.5 73Q46.5 81 50.5 81Q54.5 81 54.5 73Z', '#f2738b', sw(1.6)) +
      nose(50, 63.5, 6) + mouth(50, 72, 4) + eyes(37, 63, 53, 5) + cheeks(29, 71, 65);
  });

  add('alpaca', 'Alpaca', (a) => {
    const wool = a.b('#f6e8d0'), fl = a.b('#fffaf1', { s: '#e8dcc8', u: [44, 24, 22] });
    const neck = P('M33 92Q31 74 36 61H64Q69 74 67 92Q50 96 33 92Z', a.b('#f6e8d0'));
    return a.in(neck, P('M20 76H80V82H20Z', '#f585ad') + P('M20 82H80V87H20Z', '#5cc8c2') + P('M20 87H80V100H20Z', '#ffd166')) +
      P('M33 37Q21 22 27 12Q37 20 39 33Z', wool) + P('M67 37Q79 22 73 12Q63 20 61 33Z', wool) + C(26.5, 13, 4.2, '#f585ad', sw(1.8)) + C(73.5, 13, 4.2, '#5cc8c2', sw(1.8)) +
      E(50, 50, 21, 23, wool) + uni(C(37, 31, 9.5, fl) + C(50, 26, 11, fl) + C(63, 31, 9.5, fl) + C(43, 37, 8, fl) + C(57, 37, 8, fl)) +
      E(50, 62, 10.5, 8, '#fff5e6', sw(1.6)) + nose(50, 60.5, 3.2) + mouth(50, 65.5, 2.4) + eyes(41, 59, 49, 4.2) + cheeks(33, 67, 57, 0.9);
  });

  add('axolotl', 'Axolotl', (a) => {
    const sk = a.b('#f9b6cb'), gl2 = a.b('#ec5c93', { cx: 0.6 });
    const gills = P(leaf(27, 50, 7, 27, 4.6), gl2) + P(leaf(24, 57, 2, 51, 4.6), gl2) + P(leaf(25, 64, 6, 78, 4.6), gl2);
    return sh(28) + both(gills) + a.in(E(50, 60, 32, 24, sk), C(40, 40, 2, '#f08db0') + C(47, 38, 1.5, '#f08db0') + C(58, 39, 2.2, '#f08db0') + E(50, 82, 22, 10, '#fcd3e0')) +
      eyes(33, 67, 57, 4.2) + P('M40 66Q50 74 60 66', 'none', sw(1.9)) + cheeks(25, 75, 66);
  });

  // ================= full-body critters =================
  add('owl', 'Owl', (a) => {
    const fe = a.b('#a3724c', { u: [38, 34, 62] }), wing = a.b('#7f5439'), or = '#f59f2d';
    const bodyD = 'M50 17C72 17 82 34 82 56C82 78 68 90 50 90C32 90 18 78 18 56C18 34 28 17 50 17Z';
    return tube('M8 91H92', '#8a5a36', 4) + uni(P(bodyD, fe) + P('M23 36L17 11L39 22Z', fe) + P('M77 36L83 11L61 22Z', fe)) +
      a.cl(P(bodyD, ''), E(50, 74, 21, 19, '#f3e0c3') + P('M41 66l3 2.6 3-2.6M53 66l3 2.6 3-2.6M47 73l3 2.6 3-2.6M41 80l3 2.6 3-2.6M53 80l3 2.6 3-2.6', 'none', sc('#c99c6c') + sw(1.6))) +
      both(P('M21 50Q8 66 21 83Q29 72 27 55Z', wing)) +
      C(37, 46, 13.5, '#fcf0dc', sw(2)) + C(63, 46, 13.5, '#fcf0dc', sw(2)) + C(37, 46, 9, '#f7b538', N) + C(63, 46, 9, '#f7b538', N) + eyes(37, 63, 46, 5.6) +
      P('M45.5 56H54.5L50 64Z', or, sw(1.6)) + E(41, 89, 5.5, 3, or, sw(1.6)) + E(59, 89, 5.5, 3, or, sw(1.6));
  });

  add('penguin', 'Penguin', (a) => {
    const nv = a.b('#37445f'), or = '#f7a23a';
    return sh(26) + both(P('M25 45Q9 57 13 73Q22 67 27 58Z', a.b('#37445f'))) + E(40, 91, 8, 3.6, or) + E(60, 91, 8, 3.6, or) +
      a.in(P('M50 12C70 12 78 30 78 52C78 76 70 90 50 90C30 90 22 76 22 52C22 30 30 12 50 12Z', nv),
        P('M50 30Q41 21 34 28Q27 37 32 49Q26 65 32 79Q39 93 50 93Q61 93 68 79Q74 65 68 49Q73 37 66 28Q59 21 50 30Z', '#fbfbfb')) +
      eyes(41, 59, 40, 4.4) + P('M44 46.5Q50 43.5 56 46.5Q50 53.5 44 46.5Z', or, sw(1.5)) + cheeks(34, 66, 50);
  });

  add('chick', 'Chick', (a) => {
    const y = a.b('#ffd640'), shl = a.b('#fffaf0', { s: '#e1d2ba', l: 0 });
    return sh(29) + both(E(25, 56, 6, 9, y, rot(30, 25, 56))) + C(50, 47, 26, y) +
      P('M33 26Q36 11 51 10Q64 11 67 22L61 20L56 25L50 19L44 25L38 21Z', shl) +
      P('M20 62L28 55L35 63L43 54L50 63L57 54L65 63L72 55L80 62Q83 92 50 92Q17 92 20 62Z', shl) + gl(31, 72, 3, 7, 20, 0.6) +
      eyes(41, 59, 44, 4.2) + P('M45.5 51L50 48L54.5 51L50 55Z', '#f59a2c', sw(1.4)) + cheeks(33, 67, 52);
  });

  add('robin', 'Robin', (a) => {
    const br = a.b('#8d6b55', { u: [38, 36, 55] });
    const bodyE = E(50, 56, 30, 27, br);
    return tube('M6 91H94', '#8a5a36', 4) + P('M43 82V91M56 82V91', 'none', sc('#d58a3c') + sw(2.4)) +
      uni(bodyE + P('M70 62L93 76L86 84L64 74Z', br)) + a.cl(bodyE, E(33, 67, 21, 20, '#f2703d') + gl(28, 64, 4, 7, 30, 0.35)) +
      P('M50 50Q72 44 80 60Q72 74 56 71Q48 61 50 50Z', a.b('#6d5141'), sw(2)) + P('M54 56Q64 54 70 60M56 63Q64 62 68 66', 'none', sc('#8d6b55') + sw(1.4)) +
      P('M21.5 46L8 50L21.5 54.5Z', '#f2b33d', sw(1.5)) + eye(32, 44, 4.2) + cheek(32, 53, 0.75);
  });

  add('hummingbird', 'Hummingbird', (a) => {
    const gr = a.b('#2fb37b', { u: [34, 34, 52] });
    const head = C(37, 42, 13, gr);
    return sh(18, 92) + P('M52 40Q48 11 71 4Q77 24 60 44Z', '#c3e9f8', sw(2) + op(0.95)) +
      uni(head + P('M30 46Q40 34 58 40Q72 46 78 58L95 75L85 80L70 66Q54 68 42 60Z', gr)) +
      a.cl(head + P('M30 46Q40 34 58 40Q72 46 78 58L70 66Q54 68 42 60Z', ''), P('M22 44Q27 58 43 59Q52 59 57 54Q48 50 42 51Q32 51 22 44Z', '#ee3f82') + P('M40 62Q56 66 72 60L80 70H40Z', '#9fe0c0')) + P('M60 56Q70 58 74 64', 'none', sc('#1f8a5c') + sw(1.5)) +
      P('M57 43Q67 20 89 21Q85 39 63 49Z', '#dff4fc', sw(2) + op(0.95)) + P('M62 42Q72 30 82 28', 'none', sc('#9fd8ef') + sw(1.4)) +
      P('M25 40.5L3 45.5L25 44.5Z', '#3b2b2b', sw(1.3)) + eye(35, 39, 3.8) + cheek(41, 46, 0.55);
  });

  add('parrot', 'Parrot', (a) => {
    const red = a.b('#e8393c', { u: [44, 26, 56] });
    const wing = a.in(P('M57 40Q78 50 69 82L52 73Q50 54 57 40Z', '#2f74d8'), P('M50 36H82V50H50Z', '#ffcb3d') + P('M50 50H82V58H50Z', '#43c06a'));
    return P('M43 68L39 96L47 93L50 68Z', '#2e6fd6') + P('M48 68L53 96L59 92L55 66Z', '#e8393c') + tube('M12 75H88', '#8a5a36', 4) +
      uni(C(50, 27, 16, red) + P('M36 32Q32 56 42 73L54 73Q67 56 64 32Z', red)) + wing +
      E(57, 26, 7.5, 6.8, '#fff7ee', N) + P('M63 32Q68 30 71 33Q70 38 65 38Q62 36 63 32Z', '#3a3036', sw(1.5)) + P('M62 19Q74 16 78 25Q81 33 76 39Q75 33 70 31Q66 30 62 32Z', a.b('#f6efe4', { s: '#cfc2b0' }), sw(1.8)) +
      P('M54 30.5q2 1 4 0M54.5 33q1.6 .8 3.2 0', 'none', sc('#d9c9c2') + sw(0.9)) + eye(56, 25, 3.3) + E(42, 76, 3.4, 2.4, '#6b5a5a') + E(52, 76, 3.4, 2.4, '#6b5a5a');
  });

  add('flamingo', 'Flamingo', (a) => {
    const pk = a.b('#f78db0', { u: [52, 40, 40] });
    return sh(14, 93) + tube('M58 62V91', '#f2809f', 2.6) + tube('M66 61L75 73L63 78', '#f2809f', 2.6) +
      tube('M42 48Q24 42 28 27Q32 14 23 12', '#f78db0', 7.5) + P('M35 46Q43 31 64 33Q87 36 87 50Q83 63 62 64Q43 64 35 46Z', pk) +
      P('M50 42Q66 36 77 46Q66 55 50 50Z', '#ee6f99', sw(1.8)) + P('M86 46L94 42L91 52Z', '#ee6f99', sw(1.8)) +
      C(23, 12, 7.5, pk) + a.in(P('M18 9Q8 9 7.5 17Q7.5 23 11 27Q12 19 19 16Z', '#fde8ee'), E(8, 26, 6, 6.5, DARK)) +
      eye(24.5, 10.5, 2.4) + cheek(27, 15, 0.45);
  });

  add('peacock', 'Peacock', (a) => {
    const fan = a.b('#3aa56b', { cx: 0.5, cy: 0.95, r: 0.95, l: 0.25 }), bl = a.b('#2c63d4', { u: [48, 44, 32] });
    let spots = '', shafts = '';
    for (let i = 0; i < 9; i++) {
      const t = (166 + i * 26) * Math.PI / 180, x = 50 + 35 * Math.cos(t), y = 66 + 35 * Math.sin(t);
      shafts += `M50 66L${r1(50 + 31 * Math.cos(t))} ${r1(66 + 31 * Math.sin(t))}`;
      spots += E(x, y, 6.6, 7.4, '#f4c84a', N) + E(x, y + 0.6, 4.4, 5.1, '#27b1a5', N) + C(x, y + 1.2, 2.5, '#22408f', N);
    }
    for (let i = 0; i < 8; i++) { const t = (180 + i * 25.7) * Math.PI / 180; spots += E(50 + 21 * Math.cos(t), 66 + 21 * Math.sin(t), 3.8, 4.2, '#f4c84a', N) + C(50 + 21 * Math.cos(t), 66.6 + 21 * Math.sin(t), 2.1, '#22408f', N); }
    return sh(32) + P(scallop(50, 66, 42, 11, 3, 158, 382) + 'Z', fan) + P(shafts, 'none', sc('#6cc58f') + sw(1)) + spots +
      tube('M46 89V93M55 89V93', '#d9a066', 1.6) +
      uni(P('M42 90Q37 70 44 54Q43 40 51 36Q60 36 58 49Q57 70 62 90Z', bl) + C(51, 40, 8.5, bl)) +
      P('M48 33L45 25M51 32V23M54 33L57 25', 'none', sw(1.4)) + C(45, 25, 2.4, '#2c63d4', sw(1.2)) + C(51, 23, 2.4, '#2c63d4', sw(1.2)) + C(57, 25, 2.4, '#2c63d4', sw(1.2)) +
      P('M45 39L38 41.5L45 43Z', '#e9c27c', sw(1.3)) + P('M50 44Q54 46 57 44', 'none', sc('#fff') + sw(1.6)) + eye(50, 39, 3) + cheek(53, 46, 0.5) +
      a.cl(P('M42 90Q37 70 44 54Q50 52 58 54Q57 70 62 90Z', ''), P('M38 72Q50 67 64 72V92H38Z', '#2453b4'));
  });

  add('toucan', 'Toucan', (a) => {
    const bk = a.b('#34313d', { u: [36, 28, 62] });
    const beak = a.l([[0, '#ffe04a'], [0.6, '#ff9a2e'], [1, '#ef4b3c']], 0, 0, 1, 0);
    return tube('M8 78H92', '#8a5a36', 4) +
      a.in(P('M30 31Q30 15 43 15Q56 15 57 30Q63 52 55 74L49 93L41 93L41 75Q28 56 30 31Z', bk), E(46, 36, 11, 12, '#fff0b8') + E(51, 85, 7, 4.6, '#ef4b3c') + gl(36, 26, 3, 6, 20, 0.18)) +
      P('M52 21Q79 13 94 30Q82 41 54 38Z', beak) + P('M55 29.5Q76 27 92 30', 'none', sw(1.3)) + gl(66, 22, 9, 2.2, -8, 0.5) + C(43, 25, 5.2, '#56c6ef', N) + eye(43, 25, 3.1) +
      E(44, 78, 3.4, 2.4, '#6b5a5a') + E(51, 78, 3.4, 2.4, '#6b5a5a');
  });

  add('duck', 'Duck', (a) => {
    const gr = a.b('#2e9160', { u: [26, 30, 26] });
    return a.in(P('M17 62Q19 50 33 52H60Q78 42 91 47Q85 56 87 62Q81 83 52 83Q23 83 17 62Z', a.b('#d3ccc3')),
      E(29, 66, 16, 19, '#93603f') + P('M48 57Q70 50 84 60Q74 73 55 71Z', '#a39a90') + E(68, 63, 6.5, 3.4, '#3f6fd6')) +
      P('M48 57Q70 50 84 60Q74 73 55 71Q48 64 48 57Z', 'none', sw(1.8)) +
      uni(C(31, 35, 13, gr) + P('M23 43Q22 54 28 57H41Q41 48 39 42Z', gr)) + P('M22.5 50Q31 53.5 40.5 50', 'none', sc('#fff') + sw(3)) +
      P('M20.5 34Q8 33 5 39.5Q10 45 21.5 41Z', '#f6c445', sw(1.8)) + gl(14, 36, 3.5, 1.2, -5, 0.6) + eye(28, 32, 3.8) + cheek(30, 40, 0.6) +
      P('M7 81Q9 75 17 77Q25 73 33 77Q41 73 49 77Q57 73 65 77Q73 73 81 77Q91 75 93 81Q91 91 50 92Q9 91 7 81Z', a.l(['#a6dff4', '#6cc0e6']), sw(2) + op(0.94)) +
      P('M14 84q5-3 10 0M42 87q6-3 12 0M74 84q5-3 10 0', 'none', sc('#fff') + sw(1.6) + op(0.8));
  });

  add('bat', 'Bat', (a) => {
    const fur = a.b('#7d5ba8', { u: [44, 44, 30] }), wg = a.b('#5f4389', { cx: 0.7 });
    const wing = P('M38 50Q26 30 4 39Q11 45 8 54Q17 51 19 60Q25 55 29 64Q33 57 39 61Z', wg) + P('M30 42L14 48M30 46L20 58M32 50L28 62', 'none', sc('#9a7ec6') + sw(1.2));
    return sh(16, 90) + both(wing) + uni(C(50, 56, 17, fur) + P('M37 47L34 27L47 40Z', fur) + P('M63 47L66 27L53 40Z', fur)) +
      both(P('M38 43L37 33L43 40Z', '#f2a2c4', N)) + a.cl(C(50, 56, 17, ''), E(50, 69, 10, 8, '#a487cf')) +
      eyes(44, 56, 53, 3.8) + P('M46.5 61.5L48 65L49.5 61.6Z', '#fff', sw(1)) + P('M50.5 61.6L52 65L53.5 61.5Z', '#fff', sw(1)) +
      P('M45.5 61Q50 63.5 54.5 61', 'none', sw(1.5)) + cheeks(39, 61, 60, 0.75);
  });

  add('bee', 'Bee', (a) => {
    const y = a.b('#ffcd3a'), bk = '#33282f';
    const body = E(52, 60, 30, 23, y);
    return sh(26, 90) + E(47, 31, 9, 15, '#e3f5ff', sw(2) + rot(-25, 47, 31) + op(0.95)) + E(63, 32, 8, 13, '#e3f5ff', sw(2) + rot(22, 63, 32) + op(0.95)) +
      tube('M35 42Q31 30 24 27M44 39Q44 27 38 21', OL, 0.1) + C(24, 27, 3.4, bk) + C(38, 21, 3.4, bk) +
      P('M81 57L92 60.5L81 64Z', bk, sw(1.6)) + a.in(body, P('M55 30h8v60h-8Z', bk) + P('M70 30h8v60h-8Z', bk) + gl(34, 47, 6, 3, -25, 0.5)) +
      eyes(34, 46, 58, 4) + smile(40, 66, 3) + cheeks(29, 51, 65, 0.75);
  });

  add('ladybug', 'Ladybug', (a) => {
    const red = a.b('#ea3b3f'), bk = '#2f2a33';
    return sh(28) + tube('M44 16Q40 8 34 7M56 16Q60 8 66 7', OL, 0.1) + C(34, 7, 2.8, bk) + C(66, 7, 2.8, bk) +
      C(50, 27, 15.5, a.b('#3d3743')) +
      a.in(C(50, 58, 32, red), C(36, 46, 6.5, bk) + C(64, 46, 6.5, bk) + C(32, 66, 6, bk) + C(68, 66, 6, bk) + C(41, 81, 4.6, bk) + C(59, 81, 4.6, bk) + gl(36, 34, 8, 4, -30, 0.45)) +
      P('M50 26V90', 'none', sw(2.2)) + ringEye(43.5, 25, 3, '#fff') + ringEye(56.5, 25, 3, '#fff') + cheeks(39, 61, 32, 0.5);
  });

  add('butterfly', 'Butterfly', (a) => {
    const up = a.b('#63adf7', { cx: 0.75, cy: 0.75, r: 0.95, l: 0.3, s: '#4a54c9' }), lo = a.b('#bb86f2', { cx: 0.7, cy: 0.2 });
    const wing = a.in(P('M48 48Q32 10 12 17Q1 28 13 43Q25 53 48 51Z', up), P('M4 14Q16 8 24 14Q14 18 10 30Q6 26 4 14Z', '#2f4fa8') + C(15, 22, 3, '#fff') + C(10, 31, 2.2, '#fff') + C(22, 15, 2, '#fff')) +
      a.in(P('M48 54Q23 55 18 71Q17 86 31 85Q44 80 48 58Z', lo), C(27, 77, 4.6, '#ffe27a') + C(27, 77, 2, '#f08ab8'));
    return sh(18, 92) + both(wing) + E(50, 54, 4.6, 19, a.b('#3c2c3e')) + C(50, 32, 7, a.b('#3c2c3e')) +
      tube('M47 26Q42 15 36 13M53 26Q58 15 64 13', OL, 0.1) + C(36, 13, 2.6, '#3c2c3e') + C(64, 13, 2.6, '#3c2c3e') +
      C(47.4, 31.4, 1.2, '#fff', N) + C(52.6, 31.4, 1.2, '#fff', N);
  });

  add('caterpillar', 'Caterpillar', (a) => {
    const segs = [[16, 73, 10], [30, 67, 11.5], [44, 70, 12], [58, 64, 12.5]];
    let s = '';
    segs.forEach(([x, y, r], i) => {
      s += E(x - 3, y + r - 1, 2.6, 3, '#6fae2e') + E(x + 4, y + r - 1.5, 2.6, 3, '#6fae2e') +
        C(x, y, r, a.b(i % 2 ? '#b2dc52' : '#9bd148')) + C(x - r * 0.15, y - r * 0.4, r * 0.24, '#f1fa96', N);
    });
    return sh(36, 89) + s + tube('M68 34Q64 22 60 17M80 34Q84 22 89 18', OL, 0.1) + C(60, 17, 3.6, '#ff8fb1') + C(89, 18, 3.6, '#ff8fb1') +
      C(74, 48, 17, a.b('#8fcd3b')) + eyes(67, 81, 46, 4.3) + smile(74, 55, 4) + cheeks(63, 85, 53, 0.8);
  });

  add('snail', 'Snail', (a) => {
    const bd = a.b('#f7da8c', { u: [30, 60, 50] }), shell = a.b('#f39a62', { cx: 0.38, cy: 0.32 });
    return sh(38) + tube('M17 57Q13 44 10 35M25 56Q26 43 28 33', OL, 0.1) + C(10, 34, 4.2, '#f7da8c') + C(28, 32, 4.2, '#f7da8c') +
      C(10.6, 34.4, 2.3, DARK, N) + C(28.6, 32.4, 2.3, DARK, N) +
      uni(P('M8 86Q9 74 21 73L84 77Q94 79 94 85Q93 91 85 91H16Q8 91 8 86Z', bd) + P('M12 84Q7 58 21 54Q33 53 32 70L34 82Z', bd)) +
      C(59, 52, 27, shell) + P(spiral(59, 53, 1.5, 21, 2.3, 3.4), 'none', sc('#c65b33') + sw(2.6)) + gl(48, 36, 7, 3.6, -35, 0.5) +
      happy(17, 66, 2.6) + smile(20, 72, 2.2) + cheek(26, 69, 0.6);
  });

  add('turtle', 'Turtle', (a) => {
    const sk = a.b('#a9d873', { u: [16, 50, 30] }), shell = a.b('#38a27b', { u: [44, 38, 42] });
    return sh(38) + E(31, 77, 7, 9, sk) + E(71, 77, 7, 9, sk) + P('M84 66L95 71L84 73Z', sk) +
      uni(C(16, 56, 12.5, sk) + P('M16 62Q22 74 36 70V57Z', sk)) +
      a.in(P('M22 68Q23 32 52 31Q81 32 82 68Z', shell), P(hex(52, 49, 9.5) + hex(35, 59, 8) + hex(69, 59, 8) + hex(52, 33, 6), '#5fc79a', SO + sw(1.4)) + gl(36, 40, 9, 3.5, -35, 0.35)) +
      P('M18 66H86Q87 74 80 74H24Q17 74 18 66Z', a.b('#eed27d'), sw(2)) + eye(13, 54, 3.6) + smile(16, 61, 3) + cheek(21, 60, 0.55);
  });

  add('crocodile', 'Crocodile', (a) => {
    const gr = a.b('#6aa23f', { u: [36, 40, 62] });
    const bodyD = 'M6 62Q5 52 16 52L35 50Q37 38 47 38Q56 38 58 46Q72 44 82 52Q88 56 91 49Q95 42 94 38Q99 46 96 56Q92 66 84 66Q72 78 52 77L20 75Q6 73 6 62Z';
    return sh(42, 90) + E(54, 79, 6.5, 6, gr) + E(73, 76, 6.5, 6, gr) +
      a.in(P(bodyD, gr), P('M0 68Q30 70 50 70Q70 70 100 64V100H0Z', '#d7e690') + C(62, 47, 2.6, '#4d8530') + C(70, 48, 2.6, '#4d8530') + C(78, 51, 2.4, '#4d8530') + C(86, 53, 2, '#4d8530')) +
      P('M8 64Q22 67 40 63', 'none', sw(1.6)) + P('M14 65.2L16 68.5L18 65.7M24 65.8L26 69L28 65.6M33 64.8L35 68L37 64.2', '#fff', sw(1)) +
      C(12, 55, 1.3, '#2e4a20', N) + ringEye(47, 45, 4, '#fff') + cheek(32, 60, 0.7);
  });

  add('chameleon', 'Chameleon', (a) => {
    const sk = a.l(['#3fc3b2', '#8fd64c'], 0, 0, 1, 0.3);
    return tube('M4 76H96', '#8a5a36', 4.5) + P(leaf(10, 76, 4, 64, 3), '#6cc04a', sw(1.6)) +
      tube('M66 60Q86 62 87 77Q87 89 77 89Q69 89 69 81Q69 75 75 75Q79 75 79 80', '#8fd64c', 7.5) +
      tube('M33 62L29 75M60 62L64 75', '#5ccf9a', 5) +
      a.in(P('M17 54Q19 33 42 32Q64 32 72 50Q73 62 63 66H31Q17 66 17 54Z', sk), P('M32 34Q44 44 40 66M48 32Q60 42 56 66', 'none', sc('#b6f0d0') + sw(3) + op(0.6)) + P('M0 58Q40 62 100 56V100H0Z', '#d8f6a0')) +
      P('M19 47Q18 28 37 28Q31 34 30 46Z', a.b('#2fa99a'), sw(2)) + P('M44 33.5L47 28.5L50 33M53 33L56 28.8L59 33.5M61.5 35.5L65 32L66.5 38', '#36b3a4', sw(1.8)) +
      C(31, 47, 8.5, a.b('#62cf97')) + C(31, 47, 4.6, '#fff', N) + C(32, 47, 2.7, DARK, N) + C(33, 46, 0.9, '#fff', N) +
      P('M18 56Q26 59 34 56', 'none', sw(1.6)) + cheek(26, 59, 0.6);
  });

  add('snake', 'Snake', (a) => {
    const sk = a.b('#f2716a', { u: [40, 46, 52] }), dot = '#ffe3c4';
    const pat = (cx, cy, rx) => C(cx - rx * 0.55, cy, 2.4, dot, N) + C(cx, cy + 1, 2.4, dot, N) + C(cx + rx * 0.55, cy, 2.4, dot, N);
    return sh(34, 92) + E(50, 80, 35, 11, sk) + pat(50, 81, 35) + E(50, 68, 28, 9.5, sk) + pat(50, 69, 28) + E(53, 57.5, 20, 8, sk) + pat(53, 58, 20) +
      tube('M60 55Q70 42 58 32', '#f2716a', 10) + E(52, 29, 15, 11, sk) + C(58, 21, 1.8, dot, N) + C(46, 21, 1.8, dot, N) +
      P('M37 33L28 35', 'none', sc('#e43458') + sw(1.8)) + P('M28 35L24 32M28 35L25 39', 'none', sc('#e43458') + sw(1.5)) +
      eyes(46, 58, 28, 3.7) + smile(50, 33, 3) + cheeks(42, 62, 33, 0.6);
  });

  add('hedgehog', 'Hedgehog', (a) => {
    const sp = a.b('#7a5236', { u: [40, 36, 50] }), cr = a.b('#f5dbb4', { u: [74, 56, 26] });
    return sh(36) + P(spikes(46, 64, 41, 29, 160, 390, 13) + 'L60 84Z', sp) + P(spikes(46, 64, 31, 24, 170, 380, 11) + 'Z', '#a47149', N) +
      E(36, 87, 6, 4, '#f0caa0') + E(60, 87, 6, 4, '#f0caa0') + E(46, 77, 29, 11, a.b('#f5dbb4')) +
      P('M57 49Q80 43 90 61Q93 67 88 70Q78 77 64 77Q51 75 51 62Z', cr) + C(63, 47, 4.6, '#f5dbb4') + C(63, 47, 2.2, '#e8a89a', N) +
      C(90, 64, 3.3, DARK, N) + C(89, 63, 1, '#fff', N) + eye(73, 57, 3.9) + smile(80, 68, 2.6) + cheek(73, 66, 0.7);
  });

  add('squirrel', 'Squirrel', (a) => {
    const fur = a.b('#d9733a', { u: [40, 36, 55] }), cr = '#fbe3c4';
    return sh(34) + P('M58 88Q88 88 90 62Q91 46 79 40Q90 30 82 17Q72 7 58 15Q67 21 67 32Q65 42 71 51Q75 63 64 71Z', a.b('#e3843f', { cx: 0.6 })) +
      P('M73 21Q81 28 77 39M80 50Q86 60 80 72', 'none', sc('#f5ad6e') + sw(3)) +
      uni(P('M34 50Q50 45 58 60Q64 80 53 89H29Q21 80 25 64Q27 54 34 50Z', fur) + C(36, 40, 14, fur) + P('M37 29L43 13L49 30Z', fur)) +
      a.cl(P('M34 50Q50 45 58 60Q64 80 53 89H29Q21 80 25 64Q27 54 34 50Z', ''), E(38, 73, 10, 15, cr)) + P('M41 27L43 19L46 28Z', '#f2a37a', N) +
      E(30, 67, 5.6, 6.6, a.b('#c98a45')) + P('M23.5 63Q30 56 36.5 63Q30 65 23.5 63Z', '#7a5232', sw(1.6)) + P('M30 59V56', 'none', sw(1.6)) +
      E(25.5, 64, 3.2, 2.4, '#d9733a') + E(35, 64, 3.2, 2.4, '#d9733a') + eye(31, 38, 3.9) + C(22.6, 42, 2, DARK, N) + cheek(32, 46, 0.7);
  });

  add('skunk', 'Skunk', (a) => {
    const bk = a.b('#363140', { u: [44, 36, 58] }), wh = '#fdfdfd';
    const tail = 'M57 82Q91 82 92 52Q93 22 72 11Q57 6 55 21Q67 23 71 37Q76 55 59 66Z';
    return sh(30) + a.in(P(tail, a.b('#363140', { cx: 0.6 })), P('M62 74Q87 66 85 42Q83 22 67 15', 'none', sc(wh) + sw(8))) +
      uni(P('M30 92Q26 70 36 58H64Q74 70 70 92Z', bk) + E(50, 45, 24, 20, bk) + C(31, 29, 6.5, bk) + C(69, 29, 6.5, bk)) +
      C(31, 29, 3, '#f39ab2', N) + C(69, 29, 3, '#f39ab2', N) + P('M47 25Q50 23 53 25L52.4 41Q50 43 47.6 41Z', wh, N) + E(41, 90, 6, 3.4, '#4a4456', sw(1.6)) + E(59, 90, 6, 3.4, '#4a4456', sw(1.6)) +
      ringEye(40, 46, 4.3) + ringEye(60, 46, 4.3) + nose(50, 53, 3.4, '#f28aa6') + mouth(50, 58, 2.6) + cheeks(34, 66, 54, 0.8);
  });

  add('otter', 'Otter', (a) => {
    const br = a.b('#8b5b3b', { u: [40, 34, 56] }), cr = '#f4dcbb', brc = '#8b5b3b';
    return E(50, 74, 42, 6, '#7cc7ea', N + op(0.55)) +
      uni(P('M28 86Q26 66 34 58H66Q74 66 72 86Z', br) + E(50, 41, 25, 21, br) + C(28, 30, 5.6, br) + C(72, 30, 5.6, br)) +
      C(28, 30, 2.6, '#5e3b27', N) + C(72, 30, 2.6, '#5e3b27', N) + a.cl(E(50, 41, 25, 21, ''), E(50, 54, 21, 13, cr)) + E(50, 74, 13, 9, '#a97752', N) +
      P('M39 71Q50 55 61 71Q50 76 39 71Z', a.b('#ffb3c2'), sw(1.8)) + P('M45 72L47 63M50 72.5V61.5M55 72L53 63', 'none', sc('#e0879b') + sw(1.2)) +
      E(39.5, 70, 5, 3.8, brc) + E(60.5, 70, 5, 3.8, brc) +
      eyes(39, 61, 38, 4.4) + nose(50, 46.5, 4.6) + mouth(50, 51.5, 2.8) + C(41, 48, 0.9, '#8a6a52', N) + C(59, 48, 0.9, '#8a6a52', N) + C(40, 51, 0.9, '#8a6a52', N) + C(60, 51, 0.9, '#8a6a52', N) +
      cheeks(31, 69, 47, 0.8) +
      P('M7 81Q9 75 17 77Q25 73 33 77Q41 73 49 77Q57 73 65 77Q73 73 81 77Q91 75 93 81Q91 91 50 92Q9 91 7 81Z', a.l(['#9ad9f2', '#5fb6e0']), sw(2) + op(0.96)) +
      P('M26 79Q50 85 74 79', 'none', sc('#fff') + sw(1.8) + op(0.85)) + P('M14 84q5-3 10 0M76 84q5-3 10 0M44 88q6-3 12 0', 'none', sc('#fff') + sw(1.5) + op(0.7));
  });

  add('seal', 'Seal pup', (a) => {
    const fur = a.b('#ffffff', { s: '#bccbdc', l: 0, u: [34, 40, 62] });
    return P('M5 81L13 73H88L96 81V87Q50 92 5 87Z', a.b('#d3eefa', { s: '#8fc9e6' }), sw(2)) + P('M16 75H84', 'none', sc('#fff') + sw(1.6)) +
      P('M84 60Q96 49 99 55Q97 64 88 65Z', fur) +
      P('M16 56Q16 34 38 33Q56 33 66 49Q79 61 91 58Q93 70 79 74Q61 81 38 80Q16 78 16 56Z', fur) + P('M44 69Q52 70 55 78Q50 81 45 78Q42 74 44 69Z', fur) + P('M48 75.5l3 1.4M47 72.8l3.4 1', 'none', sc('#b7c6d8') + sw(1.1)) +
      eyes(28, 43, 51, 5.4) + P('M33 57.5Q35.5 56 38 57.5Q37 60 35.5 60Q34 60 33 57.5Z', DARK, sw(1)) + smile(35.5, 62, 2.4) +
      C(29, 59, 0.9, '#8a8f9a', N) + C(42, 59, 0.9, '#8a8f9a', N) + C(28, 62, 0.9, '#8a8f9a', N) + C(43, 62, 0.9, '#8a8f9a', N) + cheeks(24, 47, 60, 0.7);
  });

  add('kangaroo', 'Kangaroo', (a) => {
    const fc = '#b88a68', fur = a.b(fc, { u: [40, 30, 64] }), cr = '#f8dfbd', pk = '#f3a9a4';
    const bodyD = 'M33 54Q33 42 45 41H53Q67 43 68 60Q71 79 63 89H37Q29 79 31 66Q31 59 33 54Z';
    return sh(38) + P('M60 78Q82 80 96 91Q82 96 60 90Z', fur) + E(36, 90, 10, 4, fur) + E(60, 90, 9, 4, fur) +
      uni(P(bodyD, fur) + E(50, 30, 18, 15, fur) + P('M38 21L31 2L47 15Z', fur) + P('M53 15L66 1L64 21Z', fur)) +
      P('M38 17L34.5 7L43 14Z', pk, N) + P('M57 14L63.5 6L61.5 17Z', pk, N) +
      a.cl(P(bodyD, ''), E(50, 70, 13, 19, cr)) + C(50, 62, 7, fur) + P('M44.5 57.5L43 51L48.5 56Z', fur) + P('M55.5 57.5L57 51L51.5 56Z', fur) +
      eyes(47, 53, 61.6, 1.9) + C(50, 65, 1, DARK, N) + P('M37 66Q50 75 63 66', cr, sw(2)) +
      tube('M35 49Q30 55 34 60M65 49Q70 55 66 60', fc, 4.4) +
      E(50, 37, 8.5, 6, cr, N) + eyes(41, 59, 28, 4.4) + nose(50, 34.5, 3.4) + mouth(50, 39, 2.6) + cheeks(36, 64, 36, 0.8);
  });

  add('giraffe', 'Giraffe', (a) => {
    const y = a.b('#f6c64f', { u: [44, 34, 62] }), sp = '#c47a3a';
    const neckD = 'M38 94Q42 64 43 48H61Q61 66 66 94Q52 98 38 94Z', headD = 'M33 32Q33 18 50 18Q67 18 67 32Q67 50 50 52Q33 50 33 32Z';
    return tube('M43 21L41 9M57 21L59 9', '#f6c64f', 3.4) + C(41, 8.5, 3.8, sp) + C(59, 8.5, 3.8, sp) +
      P(leaf(36, 28, 18, 22, 4.6), y) + P(leaf(64, 28, 82, 22, 4.6), y) + P('M61 50Q66 70 67 94', 'none', sc(sp) + sw(4)) +
      a.in(P(neckD, y), P('M44 58l6-2 4 5-3 6-7-1Z M53 72l6-1 3 6-4 5-6-3Z M40 80l5 1 1 6-6 3Z M55 87l6-2 4 6H55Z', sp)) +
      a.in(P(headD, y), C(42, 22, 3, sp) + C(59, 23, 2.6, sp) + E(50, 45, 15, 9, '#f8dcae')) +
      C(45.5, 45, 1.5, '#6b3e22', N) + C(54.5, 45, 1.5, '#6b3e22', N) + smile(50, 48.5, 2.6) + eyes(43, 57, 33, 4) + cheeks(37, 63, 40, 0.75);
  });

  add('camel', 'Camel', (a) => {
    const sdc = '#dcab62', sd = a.b('#e8bd78', { u: [46, 34, 64] }), hoof = '#8a6440';
    const body = 'M34 60Q33 48 42 45Q45 28 54 29Q61 30 62 41Q66 29 74 30Q82 32 82 45Q88 50 87 59Q85 71 70 72H46Q35 71 34 60Z';
    const neck = 'M38 62Q27 58 24 44L21 32L33 28L35 42Q38 50 46 54Z';
    return sh(36) + tube('M43 68L42 79L43 89M51 69L52 80L51 89M69 69L68 80L69 89M77 67L79 78L78 89', sdc, 5.6) +
      E(43, 90, 4.4, 2.6, hoof, sw(1.6)) + E(51, 90, 4.4, 2.6, hoof, sw(1.6)) + E(69, 90, 4.4, 2.6, hoof, sw(1.6)) + E(78, 90, 4.4, 2.6, hoof, sw(1.6)) +
      tube('M86 56Q91 62 89 70', sdc, 2.4) + E(89, 72, 2.6, 3.6, '#a87a45', sw(1.4)) +
      uni(P(body, sd) + P(neck, sd) + E(24, 27, 12.5, 9.5, sd) + E(13, 31, 8.5, 7, sd) + P('M28 20Q31 12 35 17Q34 22 30 24Z', sd)) +
      a.cl(P(body, ''), E(54, 31, 6, 3, '#f6dcae') + E(74, 32, 5.5, 2.8, '#f6dcae') + E(60, 71, 24, 5, '#c99550', op(0.45))) +
      E(11, 32, 6.6, 5.4, '#f6dcae', N) + P('M6.5 29.5q1.6-1.2 3.2 0', 'none', sw(1.4)) + smile(10, 35, 2.4) +
      eye(22, 25, 3.6) + P('M18.5 21.5l-1.8-1.8M21 20.5l-.6-2.4M23.6 20.6l.6-2.4', 'none', sw(1.3)) + cheek(26, 31, 0.6) +
      P('M30 19Q31.5 16 33 18', 'none', sc('#f3a9a4') + sw(1.6));
  });

  add('sloth', 'Sloth', (a) => {
    const furC = '#a58a72', fur = a.b(furC, { u: [44, 44, 52] });
    return tube('M3 22Q50 15 97 24', '#8a5a36', 6) + P(leaf(14, 21, 8, 8, 3.4), '#6cc04a', sw(1.6)) + P(leaf(84, 22, 92, 9, 3.4), '#6cc04a', sw(1.6)) + P(leaf(88, 24, 97, 34, 3), '#7fd15a', sw(1.6)) +
      tube('M33 52Q24 36 32 21M67 52Q76 36 68 21', furC, 9) + P('M28 18q1 6 5 7M33 17q1 6 5 7M62 17q-1 6-5 7M67 18q-1 6-5 7', 'none', sc('#f3e3c8') + sw(1.8)) +
      E(37, 84, 7.5, 6.5, fur) + E(63, 84, 7.5, 6.5, fur) + E(50, 61, 26, 25, fur) +
      E(50, 59, 17, 13.5, '#f5e5cb', sw(1.6)) + E(42, 58, 6.2, 3.6, '#5d4639', N + rot(22, 42, 58)) + E(58, 58, 6.2, 3.6, '#5d4639', N + rot(-22, 58, 58)) +
      C(42, 57.6, 2.4, DARK, N) + C(58, 57.6, 2.4, DARK, N) + C(42.8, 56.8, 0.9, '#fff', N) + C(58.8, 56.8, 0.9, '#fff', N) +
      E(50, 63.5, 3.6, 2.6, DARK, N) + smile(50, 67, 3) + cheeks(38, 62, 65, 0.6);
  });

  add('panda', 'Panda', (a) => {
    const wh = a.b('#ffffff', { s: '#d6d9e2', l: 0 }), bk = '#2f2b35';
    return sh(30) + E(32, 84, 11, 8, bk) + E(68, 84, 11, 8, bk) + E(32, 85, 5, 3.6, '#f2a7b9', N) + E(68, 85, 5, 3.6, '#f2a7b9', N) +
      E(50, 68, 25, 22, wh) + tube('M73 93L84 33', '#7cc552', 5.2) + P('M74 80h6M77 62h6M80 46h6', 'none', sc('#5ea63a') + sw(1.8)) +
      P(leaf(83, 38, 96, 28, 3.4), '#86d15c', sw(1.6)) + P(leaf(82, 46, 94, 52, 3), '#86d15c', sw(1.6)) +
      tube('M31 62Q40 72 52 68M69 60Q76 63 80 58', bk, 8) +
      C(31, 22, 8, bk) + C(69, 22, 8, bk) + E(50, 40, 25, 21, wh) +
      E(40, 41, 6.4, 8, bk, N + rot(35, 40, 41)) + E(60, 41, 6.4, 8, bk, N + rot(-35, 60, 41)) + C(41, 40.5, 2.8, '#fff', N) + C(59, 40.5, 2.8, '#fff', N) + C(41.5, 41, 1.6, DARK, N) + C(59.5, 41, 1.6, DARK, N) +
      E(50, 49, 3.4, 2.4, bk, N) + mouth(50, 53, 2.4) + cheeks(36, 64, 50, 0.7);
  });

  add('hamster', 'Teacup hamster', (a) => {
    const fur = a.b('#f2b066', { u: [40, 32, 40] }), wh = '#fff6ea', cupC = '#6fd0c4';
    const cupD = 'M16 58A34 7.5 0 0 0 84 58Q84 82 66 89H34Q16 82 16 58Z';
    return sh(40) + E(50, 89, 40, 6, a.b('#ffffff', { s: '#cde8e4', l: 0 })) + P('M18 88Q50 95 82 88', 'none', sc('#b9dfda') + sw(1.4)) +
      tube('M81 63Q96 62 94 73Q92 83 76 81', cupC, 5.5) + E(50, 58, 34, 7.5, '#2f8a83') +
      both(C(31, 27, 7.5, fur) + C(31, 27, 3.8, '#f7a9b6', N)) +
      a.in(E(50, 43, 25, 21, fur), P('M0 48Q24 42 38 50Q50 56 62 50Q76 42 100 48V100H0Z', wh) + P('M50 22Q47 30 50 36Q53 30 50 22Z', '#e09a52')) +
      eyes(39, 61, 41, 4.6) + nose(50, 48.5, 2.6, '#f28aa6') + mouth(50, 53, 2.6) + cheeks(29, 71, 50, 1.05) +
      a.in(P(cupD, a.b(cupC, { cx: 0.35, cy: 0.25, s: '#3c9f9a' })), C(28, 72, 3.2, '#fff', op(0.85)) + C(46, 79, 3.2, '#fff', op(0.85)) + C(64, 72, 3.2, '#fff', op(0.85)) + C(37, 82, 2, '#fff', op(0.85)) + C(56, 70, 2, '#fff', op(0.85)) + C(74, 80, 2, '#fff', op(0.85)) + E(24, 70, 2.6, 9, '#fff', op(0.35))) +
      E(39, 63.5, 6.2, 4.4, '#ffd9c4', sw(2)) + E(61, 63.5, 6.2, 4.4, '#ffd9c4', sw(2)) + P('M37 61.5v3.4M41 61.5v3.4M59 61.5v3.4M63 61.5v3.4', 'none', sc('#d9a58a') + sw(1.2));
  });

  add('mouse', 'Mouse', (a) => {
    const fur = a.b('#b9aec4', { u: [44, 36, 56] }), pk = '#f6a7bb';
    return sh(30) + tube('M64 84Q89 88 88 72Q88 62 79 64', pk, 2.6) + E(50, 72, 18, 17, fur) +
      both(C(28, 26, 13, a.b('#b9aec4')) + C(28, 26, 8, pk, N)) + E(50, 41, 20, 17.5, fur) +
      P('M31 74L68 65L60 61L31 69Z', '#ffe582', sw(2)) + a.in(P('M31 74L68 65V83L31 88Z', a.b('#ffd34d')), C(42, 80, 2.8, '#eeac2b') + C(56, 75, 2.2, '#eeac2b') + C(61, 81, 2.4, '#eeac2b')) +
      E(36, 69, 4, 3, '#cfc5d8') + E(64, 64, 4, 3, '#cfc5d8') +
      eyes(42, 58, 40, 4) + C(50, 48, 2.3, pk, sw(1.2)) + P('M38 47l-9-2M38 50l-9 1M62 47l9-2M62 50l9 1', 'none', sc('#8d8398') + sw(1)) + smile(50, 52, 2.2) + cheeks(36, 64, 48, 0.7);
  });

  add('sheep', 'Sheep', (a) => {
    const wool = a.b('#ffffff', { s: '#d6d0e2', l: 0 }), face = a.b('#5e5466');
    return sh(30) + tube('M38 80V92M62 80V92', '#4c4552', 4.6) + P(scallop(50, 57, 31, 14, 3.6), wool) +
      both(E(31, 46, 8, 4, face, rot(-20, 31, 46))) + E(50, 54, 14, 16.5, face) + P(scallop(50, 37, 9, 7, 2.2), wool) +
      ringEye(44.5, 53, 3.3) + ringEye(55.5, 53, 3.3) + P('M47.5 62Q50 64 52.5 62', 'none', sc('#efe5ef') + sw(1.6)) + cheeks(41, 59, 60, 0.6);
  });

  add('cat', 'Black cat', (a) => {
    const bk = a.b('#3c3747', { u: [40, 32, 62], s: '#1d1924' }), eyeC = '#d9e652';
    return sh(30) + tube('M66 88Q91 90 89 70Q88 58 80 60', '#3c3747', 7.5) +
      uni(P('M30 92Q26 70 35 58Q41 52 50 52Q59 52 65 58Q74 70 70 92Z', bk) + E(50, 40, 25, 21, bk) + P('M29 33L26 11L45 24Z', bk) + P('M71 33L74 11L55 24Z', bk)) +
      P('M31 28L29.5 16.5L40 24Z', '#f39ab2', N) + P('M69 28L70.5 16.5L60 24Z', '#f39ab2', N) +
      E(40, 41, 5.4, 6.4, eyeC, N) + E(60, 41, 5.4, 6.4, eyeC, N) + E(40, 41.5, 1.8, 4.8, DARK, N) + E(60, 41.5, 1.8, 4.8, DARK, N) + C(42, 38.5, 1.5, '#fff', N) + C(62, 38.5, 1.5, '#fff', N) +
      P('M48 48.5h4l-2 2.4Z', '#f39ab2', sw(0.8)) + P('M50 50.9v1.2M47.5 52q1.25 1.6 2.5 0q1.25 1.6 2.5 0', 'none', sc('#8d8798') + sw(1.3)) +
      P('M33 47l-9-1M33 50l-9 2M67 47l9-1M67 50l9 2', 'none', sc('#9a94a6') + sw(1)) + cheeks(33, 67, 50, 0.7) +
      P('M34 60Q50 68 66 60', 'none', sc('#e8445a') + sw(4)) + C(50, 65, 3.8, a.b('#ffd34d'), sw(1.5));
  });

  add('dino', 'Dino', (a) => {
    const bl = a.b('#79b8f0', { u: [32, 32, 64] }), pl = a.b('#ffd166');
    const bodyD = 'M14 46Q12 28 30 26Q46 25 50 39Q63 38 74 52Q84 62 96 63Q88 72 72 70Q70 84 61 88H36Q28 80 30 67Q15 63 14 46Z';
    return sh(34) + P('M44 34L50 22L55 38Z', pl) + P('M56 40L65 31L66 46Z', pl) + P('M67 48L77 43L75 56Z', pl) + P('M78 57L87 55L84 64Z', pl) +
      E(40, 88, 7.5, 4.6, '#68a6e0') + E(60, 88, 7.5, 4.6, '#68a6e0') +
      a.in(P(bodyD, bl), E(46, 72, 13, 15, '#e1f1ff') + C(60, 50, 2.6, '#a9d4fa') + C(68, 58, 2.2, '#a9d4fa')) +
      tube('M36 60L31 64', '#79b8f0', 3.4) + eye(28, 39, 4.2) + C(17, 43, 1.2, '#2f5a85', N) + smile(24, 50, 4) + cheek(33, 47, 0.75);
  });

  FM.decks.register({
    id: 'critters',
    name: 'Critter Club',
    blurb: 'Cute chibi animals with rosy cheeks.',
    accent: '#3fae84',
    faceBg: 'linear-gradient(160deg,#dff5e8,#fdf8ec)',
    fullBleed: false,
    build() {
      return L.map(([key, label, fn]) => {
        const a = Art(), body = fn(a), defs = a.defs();
        return {
          key, label,
          svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${defs ? '<defs>' + defs + '</defs>' : ''}<g stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round" fill="none">${body}</g></svg>`,
        };
      });
    },
  });
})();
