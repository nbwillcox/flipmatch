/* FlipMatch deck: "Star Voyager" - original sci-fi illustrations, all drawn in code (SVG strings). */
window.FM = window.FM || {};
(function () {
  'use strict';
  if (!FM.decks) return;

  /* ---------- tiny helpers ---------- */
  const n2 = (v) => Math.round(v * 100) / 100;
  const TAU = Math.PI * 2;
  function h2r(h) { h = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); }
  function r2h(r) { return '#' + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
  function mix(a, b, t) { const A = h2r(a), B = h2r(b); return r2h(A.map((v, i) => v + (B[i] - v) * t)); }
  const lt = (c, t) => mix(c, '#ffffff', t), dk = (c, t) => mix(c, '#000000', t);
  function prng(seed) {
    let a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  const at = (o) => (o ? ' ' + o : '');
  const C = (x, y, r, f, o) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" fill="${f}"${at(o)}/>`;
  const E = (x, y, rx, ry, f, o) => `<ellipse cx="${n2(x)}" cy="${n2(y)}" rx="${n2(rx)}" ry="${n2(ry)}" fill="${f}"${at(o)}/>`;
  const R = (x, y, w, h, r, f, o) => `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}"${r ? ` rx="${n2(r)}"` : ''} fill="${f}"${at(o)}/>`;
  const P = (d, f, o) => `<path d="${d}" fill="${f}"${at(o)}/>`;
  const L = (d, c, w, o) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${at(o)}/>`;
  const G = (b, o) => `<g${at(o)}>${b}</g>`;
  const NS = 'stroke="none"';
  const OUT = '#0b0a22', OW = 2.4;
  const ol = (b, w) => `<g stroke="${OUT}" stroke-width="${w || OW}" stroke-linejoin="round" stroke-linecap="round">${b}</g>`;
  const hl = (d, op) => `<path d="${d}" fill="#fff" opacity="${op || 0.5}"/>`;
  const rot = (a, x, y) => `transform="rotate(${a} ${x === undefined ? 50 : x} ${y === undefined ? 50 : y})"`;
  const MX = 'transform="matrix(-1 0 0 1 100 0)"';
  const op = (v) => `opacity="${v}"`;
  /* outlined thick stroke (limbs, struts): dark outline + coloured core */
  const limb = (d, w, c) => L(d, OUT, w + OW * 2) + L(d, c, w);
  /* 4-point sparkle */
  function spark(x, y, r, f, o) {
    const k = r * 0.2;
    return P(`M${n2(x)} ${n2(y - r)}C${n2(x + k)} ${n2(y - k)} ${n2(x + k)} ${n2(y - k)} ${n2(x + r)} ${n2(y)}C${n2(x + k)} ${n2(y + k)} ${n2(x + k)} ${n2(y + k)} ${n2(x)} ${n2(y + r)}C${n2(x - k)} ${n2(y + k)} ${n2(x - k)} ${n2(y + k)} ${n2(x - r)} ${n2(y)}C${n2(x - k)} ${n2(y - k)} ${n2(x - k)} ${n2(y - k)} ${n2(x)} ${n2(y - r)}Z`, f, o);
  }
  const eye = (x, y, r, c) => C(x, y, r, c || '#0d0c26') + C(x - r * 0.32, y - r * 0.34, r * 0.38, '#fff') + C(x + r * 0.32, y + r * 0.3, r * 0.15, '#fff');
  /* ellipse ring (use fill-rule evenodd) */
  const ering = (cx, cy, rx, ry, irx, iry) => `M${n2(cx - rx)} ${cy}a${rx} ${ry} 0 1 0 ${n2(2 * rx)} 0a${rx} ${ry} 0 1 0 ${n2(-2 * rx)} 0ZM${n2(cx - irx)} ${cy}a${irx} ${iry} 0 1 0 ${n2(2 * irx)} 0a${irx} ${iry} 0 1 0 ${n2(-2 * irx)} 0Z`;
  /* smooth closed blob from points */
  function smooth(pts) {
    const m = (a, b) => `${n2((a[0] + b[0]) / 2)} ${n2((a[1] + b[1]) / 2)}`;
    let d = 'M' + m(pts[pts.length - 1], pts[0]);
    for (let i = 0; i < pts.length; i++) d += `Q${n2(pts[i][0])} ${n2(pts[i][1])} ${m(pts[i], pts[(i + 1) % pts.length])}`;
    return d + 'Z';
  }
  function lumpy(cx, cy, r, n, v, seed, sy) {
    const rnd = prng(seed), pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, rr = r * (1 - v / 2 + rnd() * v); pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a) * (sy || 1)]); }
    return smooth(pts);
  }
  function bumpy(cx, cy, r, n, amp) {
    let d = '';
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU - Math.PI / 2, a1 = ((i + 1) / n) * TAU - Math.PI / 2, am = (a0 + a1) / 2;
      if (!i) d += `M${n2(cx + r * Math.cos(a0))} ${n2(cy + r * Math.sin(a0))}`;
      d += `Q${n2(cx + (r + amp) * Math.cos(am))} ${n2(cy + (r + amp) * Math.sin(am))} ${n2(cx + r * Math.cos(a1))} ${n2(cy + r * Math.sin(a1))}`;
    }
    return d + 'Z';
  }
  function poly(pts) { return 'M' + pts.map((p) => n2(p[0]) + ' ' + n2(p[1])).join('L') + 'Z'; }

  /* ---------- SVG builder with per-SVG gradient ids ---------- */
  function build(draw) {
    let n = 0; const defs = [];
    const stops = (a) => a.map((c, i) => {
      let o, col, opa;
      if (Array.isArray(c)) { o = c[0]; col = c[1]; opa = c[2]; } else { o = a.length < 2 ? 0 : i / (a.length - 1); col = c; }
      return `<stop offset="${n2(o)}" stop-color="${col}"${opa !== undefined ? ` stop-opacity="${opa}"` : ''}/>`;
    }).join('');
    const s = {
      lg(a, x1, y1, x2, y2, ex) { const id = 'g' + n++; defs.push(`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${ex || ''}>${stops(a)}</linearGradient>`); return `url(#${id})`; },
      rg(a, cx, cy, r, fx, fy, ex) { const id = 'g' + n++; defs.push(`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${fx !== undefined ? ` fx="${fx}" fy="${fy}"` : ''}${ex || ''}>${stops(a)}</radialGradient>`); return `url(#${id})`; },
      v(a) { return s.lg(a, 0, 0, 0, 1); },
      h(a) { return s.lg(a, 0, 0, 1, 0); },
      d(a) { return s.lg(a, 0, 0, 1, 1); },
      ru(a, cx, cy, r) { return s.rg(a, cx, cy, r, undefined, undefined, ' gradientUnits="userSpaceOnUse"'); },
      lu(a, x1, y1, x2, y2) { return s.lg(a, x1, y1, x2, y2, ' gradientUnits="userSpaceOnUse"'); },
      sh(c, k) { k = k || 1; return s.d([lt(c, 0.38 * k), c, dk(c, 0.32 * k)]); },
      cyl(c) { return s.h([[0, dk(c, 0.3)], [0.32, lt(c, 0.45)], [0.62, c], [1, dk(c, 0.42)]]); },
      ball(c) { return s.rg([[0, lt(c, 0.6)], [0.45, c], [1, dk(c, 0.38)]], 0.4, 0.36, 0.68, 0.34, 0.3); },
      glass(c) { return s.rg([[0, lt(c, 0.8)], [0.38, c], [1, dk(c, 0.55)]], 0.38, 0.32, 0.75, 0.32, 0.26); },
      steel() { return s.v(['#f6f8fc', '#c5cddc', '#7f8aa3']); },
      clip(shape) { const id = 'c' + n++; defs.push(`<clipPath id="${id}">${shape}</clipPath>`); return `clip-path="url(#${id})"`; },
    };
    const body = draw(s);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${defs.length ? '<defs>' + defs.join('') + '</defs>' : ''}${body}</svg>`;
  }
  const glow = (s, x, y, r, c, o) => C(x, y, r, s.rg([[0, c, o === undefined ? 0.7 : o], [1, c, 0]], 0.5, 0.5, 0.5));
  /* flame pointing down from (x,y) */
  function flame(s, x, y, w, h) {
    const o = s.v([[0, '#fff7cf'], [0.22, '#ffd84a'], [0.6, '#ff8a2e'], [1, '#ff3d6e', 0]]);
    const i = s.v([[0, '#ffffff'], [0.5, '#fff3a0'], [1, '#ffe066', 0]]);
    const f = (w, h) => `M${n2(x - w / 2)} ${n2(y)}C${n2(x - w / 2)} ${n2(y + h * 0.45)} ${n2(x - w * 0.18)} ${n2(y + h * 0.72)} ${n2(x)} ${n2(y + h)}C${n2(x + w * 0.18)} ${n2(y + h * 0.72)} ${n2(x + w / 2)} ${n2(y + h * 0.45)} ${n2(x + w / 2)} ${n2(y)}Z`;
    return P(f(w, h), o) + P(f(w * 0.5, h * 0.62), i);
  }
  /* backdrop: soft coloured nebula glow + a few faint stars near the edges */
  function space(s, c, seed) {
    const r = prng(seed * 7919 + 17);
    let st = '', k = 0;
    for (let i = 0; i < 40 && k < 6; i++) {
      const x = 5 + r() * 90, y = 5 + r() * 90;
      if ((x - 50) * (x - 50) + (y - 50) * (y - 50) < 40 * 40) continue;
      k++;
      st += r() < 0.34 ? spark(x, y, 2.4, '#fff', op(0.75)) : C(x, y, 0.55 + r() * 0.6, '#fff', op(n2(0.45 + r() * 0.4)));
    }
    return C(50, 50, 50, s.ru([[0, c, 0.5], [0.55, c, 0.16], [1, c, 0]], 50, 50, 50)) + st;
  }

  /* ---------- palette ---------- */
  const CY = '#38e4ff', MG = '#ff4fd8', LM = '#a4ff4a', OR = '#ff9a3c', YL = '#ffd84a', VI = '#a77bff', RD = '#ff4d5e';

  /* ---------- the faces: [key, label, backdrop glow, draw(s)] ---------- */
  const F = [
    ['rocket', 'Classic rocket', '#ff7a45', (s) => {
      const hull = s.h([[0, '#a99a88'], [0.32, '#fffaf1'], [0.62, '#efe3d2'], [1, '#97866f']]);
      const red = s.h([[0, '#8e1630'], [0.35, '#ff7070'], [0.65, '#e33248'], [1, '#741023']]);
      const bd = 'M50 7C64 18 68 38 66 63H34C32 38 36 18 50 7Z';
      const cl = s.clip(P(bd, '#000'));
      return flame(s, 50, 66, 21, 27)
        + ol(P('M35 43C24 49 19 59 19 73L35 66Z', red) + P('M65 43C76 49 81 59 81 73L65 66Z', red)
          + P('M39 61H61L64 69H36Z', s.h(['#6b7488', '#e6eaf2', '#6b7488']))
          + P(bd, hull)
          + G(R(20, 5, 60, 22, 0, red, NS) + R(20, 50, 60, 5, 0, red, NS) + L('M30 27H70', OUT, 1.6), cl)
          + P(bd, 'none')
          + R(47, 55, 6, 21, 2.4, red)
          + C(50, 38, 10.5, s.steel()) + C(50, 38, 7, s.glass('#3cc8ff')))
        + hl('M41 25C42 17 45.5 12.5 49 9.5C47 16 45.5 22 44.5 31Z', 0.55) + C(47.2, 35.2, 2.3, '#fff', op(0.9));
    }],
    ['starfighter', 'Starfighter', '#3fd2ff', (s) => {
      const hull = s.h(['#7d889f', '#ffffff', '#d5dbe8', '#6f7a92']);
      const wing = s.d(['#ffc184', '#ff7a2e', '#b9420f']);
      const gun = s.h(['#6f7a92', '#eef1f6', '#6f7a92']);
      return glow(s, 44, 89, 9, '#5ff0ff', 0.95) + glow(s, 56, 89, 9, '#5ff0ff', 0.95)
        + ol(P('M43 38L8 70L10 80L41 73Z', wing) + P('M57 38L92 70L90 80L59 73Z', wing)
          + R(6, 52, 5, 30, 2.4, gun) + R(89, 52, 5, 30, 2.4, gun)
          + R(40.5, 80, 7, 8, 1.6, '#4a5470') + R(52.5, 80, 7, 8, 1.6, '#4a5470')
          + P('M50 6L58 33L61 72L56 84H44L39 72L42 33Z', hull)
          + E(50, 41, 5, 11, s.glass('#38e1ff')))
        + P('M40 57L18 75L19.5 78L40 66Z', '#fff', op(0.9)) + P('M60 57L82 75L80.5 78L60 66Z', '#fff', op(0.9))
        + P('M46.5 56H53.5L53 74H47Z', '#ff7a2e') + C(48.4, 36.5, 1.8, '#fff', op(0.9))
        + C(44, 89, 2.6, '#effeff') + C(56, 89, 2.6, '#effeff');
    }],
    ['saucer', 'Flying saucer', '#a4ff4a', (s) => {
      const disc = s.v(['#ffffff', '#cdd5e4', '#7c879f']);
      const dome = s.rg([[0, '#f2fff4'], [0.4, '#8dffb8'], [1, '#14845a']], 0.38, 0.3, 0.75, 0.3, 0.22);
      let lights = '';
      [[19, 58], [33, 62.5], [50, 64], [67, 62.5], [81, 58]].forEach(([x, y], i) => { const c = i % 2 ? YL : MG; lights += glow(s, x, y, 6, c, 0.85) + C(x, y, 2.6, c, `stroke="${OUT}" stroke-width="1.2"`); });
      return glow(s, 50, 76, 18, LM, 0.75)
        + ol(P('M18 56C22 69 36 76 50 76C64 76 78 69 82 56Z', s.v(['#6d7891', '#343b52']))
          + E(50, 55, 43, 12.5, disc)
          + P('M28 53C28 35 38 24 50 24C62 24 72 35 72 53Z', dome))
        + E(50, 53, 22, 3.2, '#000', op(0.18)) + E(40, 49.6, 14, 2.2, '#fff', op(0.6))
        + hl('M36 42C38 34 43 29 49 28C44 32 41 37 40 45Z', 0.65) + lights
        + E(50, 72.5, 11, 3, '#eaffd0', op(0.9));
    }],
    ['shuttle', 'Space shuttle', '#5aa8ff', (s) => {
      const w = s.v(['#ffffff', '#e3e8f1', '#9aa5bb']);
      const bd = 'M14 41H68C81 41 90 46 95 53C90 60 81 65 68 65H14Z';
      const cl = s.clip(P(bd, '#000'));
      return G(
        G(flame(s, 0, 0, 13, 22), 'transform="translate(9 47) rotate(90)"') + G(flame(s, 0, 0, 13, 22), 'transform="translate(9 59) rotate(90)"')
        + ol(P('M30 60H68L44 80H21Z', s.v(['#5a6280', '#2b3047']))
          + P('M15 42L22 16H32L40 42Z', w)
          + R(6, 42, 10, 9, 2, '#5d667e') + R(6, 54, 10, 9, 2, '#5d667e')
          + P(bd, w)
          + G(R(0, 58, 100, 10, 0, '#2c3146', NS) + P('M84 41C89 44 92 48 95 53C92 58 89 62 84 65C87 57 87 49 84 41Z', '#2c3146', NS) + P('M73 44L81 45.5L82.5 49H72Z', '#1b2034', NS), cl)
          + P(bd, 'none'))
        + L('M22 47.5H66', '#9aa5bb', 1.3) + L('M44 41V58', '#9aa5bb', 1) + R(24, 22, 9, 3, 1.5, '#3b6cff')
        + hl('M18 43.5H66C74 43.5 80 45 84 47C78 46.5 72 46 66 46H18Z', 0.8),
        rot(-32, 50, 52));
    }],
    ['freighter', 'Cargo freighter', '#ffb03a', (s) => {
      const hd = 'M10 46C10 41 13 39 18 39H64L84 46C90 48 92 52 92 56C92 60 90 64 84 66L64 73H18C13 73 10 71 10 66Z';
      const cl = s.clip(P(hd, '#000'));
      let haz = '';
      for (let x = 2; x < 96; x += 8) haz += P(`M${x} 74L${x + 5} 64H${x + 9}L${x + 4} 74Z`, '#2a2540', NS);
      const port = (x) => C(x, 52, 3.4, s.glass(CY), `stroke="${OUT}" stroke-width="1.6"`);
      return G(flame(s, 0, 0, 13, 13), 'transform="translate(5 56) rotate(90)"')
        + ol(R(18, 24, 15, 15, 1.6, s.sh('#ff5a6a')) + R(34, 24, 15, 15, 1.6, s.sh('#2fd0c0')) + R(50, 29, 12, 10, 1.6, s.sh('#7b8cff'))
          + P('M62 39L68 26H80L86 41Z', s.v(['#f4f7fc', '#aab4c8']))
          + R(3, 47, 9, 18, 2, '#5b6478')
          + P(hd, s.v(['#ffe58f', '#f6b52c', '#b8711a']))
          + G(R(0, 64, 100, 10, 0, '#ffd34a', NS) + haz, cl) + P(hd, 'none'))
        + R(69, 29.5, 12, 4.4, 2.2, s.glass(CY)) + port(26) + port(37) + port(48)
        + L('M25 31.5H26M41 31.5H42', '#fff', 1.4, op(0.7)) + hl('M17 41.5H63L68 43.5H14Z', 0.55)
        + L('M60 46V62', '#b8711a', 1.3);
    }],
    ['pod', 'Escape pod', '#2fe0c8', (s) => {
      const bd = 'M38 13H62C66 13 68 15 69 18L81 65C83 74 78 81 70 81H30C22 81 17 74 19 65L31 18C32 15 34 13 38 13Z';
      const cl = s.clip(P(bd, '#000'));
      return flame(s, 36, 84, 10, 12) + flame(s, 64, 84, 10, 12)
        + ol(R(31, 77, 10, 8, 2, '#5d667e') + R(59, 77, 10, 8, 2, '#5d667e')
          + P(bd, s.h(['#a3abbe', '#ffffff', '#e9edf4', '#8e97ab']))
          + G(R(0, 8, 100, 13, 0, '#ff8a2e', NS) + R(0, 60, 100, 8, 0, '#ff8a2e', NS) + R(0, 68, 100, 14, 0, '#3c4560', NS), cl)
          + P(bd, 'none')
          + C(50, 40, 14.5, s.steel()) + C(50, 40, 10.5, s.glass('#3fd9ff')))
        + C(45, 35, 3, '#fff', op(0.9)) + hl('M34 24C36 20 38 18 40 18L37 40C36 34 35 29 34 24Z', 0.5)
        + C(27, 52, 2.2, RD) + C(73, 52, 2.2, LM) + R(42, 72, 16, 3, 1.5, '#ffd84a');
    }],
    ['hoverbike', 'Hover bike', '#ff4fd8', (s) => {
      const bd = 'M9 52C11 41 25 34 42 34H64C80 34 91 41 94 50C95 56 91 59 86 59L62 63H21C13 63 8 59 9 52Z';
      const cl = s.clip(P(bd, '#000'));
      return glow(s, 34, 78, 18, CY, 0.85) + glow(s, 70, 77, 16, CY, 0.85)
        + G(flame(s, 0, 0, 12, 13), 'transform="translate(8 50) rotate(90)"')
        + ol(P('M63 36L73 21C75 19 79 20 78 23L74 37Z', s.glass(CY))
          + L('M71 28L61 24', OUT, 3.4)
          + P('M20 60H48C52 60 53 68 49 70H21C16 70 16 60 20 60Z', s.v(['#5a5078', '#2a2440'])) + P('M56 59H84C88 59 89 67 85 69H57C52 69 52 59 56 59Z', s.v(['#5a5078', '#2a2440']))
          + P(bd, s.v(['#ffb5ec', '#ff3fc4', '#8c1270']))
          + G(P('M8 47C30 43 62 43 96 47V51.5C62 47.5 30 47.5 8 51.5Z', '#fff', NS + ' ' + op(0.9)), cl)
          + P(bd, 'none')
          + P('M28 35C31 25 45 23 52 28L51 35Z', s.v(['#4a3f6a', '#1f1a33'])))
        + E(35, 71.5, 12, 2.2, '#bff8ff') + E(70, 70.5, 12, 2.2, '#bff8ff') + E(91, 50, 2.6, 1.8, '#fff') + glow(s, 93, 50, 7, '#fff', 0.85)
        + hl('M18 42C28 38 40 37 52 37C40 39 28 41 18 45Z', 0.6) + C(46, 55, 1.8, YL) + C(52, 55, 1.8, YL);
    }],
    ['rover', 'Planet rover', '#ff8a4a', (s) => {
      const wheel = (x) => C(x, 72, 9.5, '#353a4e') + C(x, 72, 4.5, s.steel()) + C(x, 72, 1.6, '#353a4e', NS);
      return E(50, 84, 45, 7, s.v(['#d86d3a', '#8c3a1e']))
        + ol(limb('M27 72L39 58L51 72', 3, '#9aa3b6') + limb('M73 72L63 58', 3, '#9aa3b6')
          + wheel(27) + wheel(51) + wheel(74)
          + R(66, 22, 4.6, 22, 1.5, '#c7cfdd')
          + R(60, 13, 17, 10, 2.5, s.steel())
          + P('M14 45H86L80 38H20Z', s.v(['#5aa0ff', '#1f3d9c']))
          + R(19, 45, 62, 15, 4, s.v(['#ffffff', '#e1e7f1', '#9aa5bb']))
          + P('M28 38C27 30 33 26 38 28C36 31 34 34 33 38Z', '#e9edf4'))
        + C(64.5, 18, 2.6, s.glass(CY)) + C(72.5, 18, 2.6, s.glass(CY))
        + L('M30 41.5H70', '#9cc6ff', 1, op(0.8)) + L('M38 39V44M50 39V44M62 39V44', '#9cc6ff', 1, op(0.7))
        + R(24, 51, 52, 4, 2, OR) + hl('M22 47H78V48.5H22Z', 0.7);
    }],
    ['lander', 'Lunar lander', '#6f7bff', (s) => {
      const gold = s.d(['#fff3a8', '#f2c230', '#b9801a', '#ffd75e']);
      const leg = (d) => limb(d, 2.6, '#c9d0de');
      return ol(leg('M33 56L14 84') + leg('M67 56L86 84') + leg('M40 62L33 88') + leg('M60 62L67 88')
        + E(14, 85, 7, 2.6, '#c9d0de') + E(86, 85, 7, 2.6, '#c9d0de') + E(33, 89, 6, 2.2, '#c9d0de') + E(67, 89, 6, 2.2, '#c9d0de')
        + P('M42 64H58L62 75H38Z', s.h(['#4b5268', '#aab2c4', '#3b4156']))
        + P('M27 42H73L78 53L73 65H27L22 53Z', gold)
        + P('M33 43L35 25L45 16H59L67 26V43Z', s.v(['#f4f6fa', '#a9b3c6']))
        + P('M40 27L46 21H53V32H40Z', s.glass('#36468f')))
        + L('M59 16L63 7', OUT, 2.2) + C(63.5, 6.5, 2.2, RD)
        + L('M30 47L37 51L44 46L52 52L60 47L70 51', '#fff8c8', 1.2, op(0.8)) + L('M28 58L36 61L46 57L56 61L70 58', '#8a5a10', 1.2, op(0.5))
        + hl('M37 30L38 26L45 19H49L42 26Z', 0.7) + R(41, 23.5, 4, 2, 1, '#9fe8ff');
    }],
    ['station', 'Orbital station', '#9a7bff', (s) => {
      const ring = s.v(['#ffffff', '#d3d9e6', '#8790a8']);
      let win = '';
      for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.2; win += C(50 + 37 * Math.cos(a), 50 + 21 * Math.sin(a), 1.6, CY); }
      return G(
        ol(R(46.5, 8, 7, 84, 2, s.cyl('#c7cfdd'))
          + P(ering(50, 54, 42, 24, 31, 15), '#5b6480', 'fill-rule="evenodd"')
          + P(ering(50, 50, 42, 24, 31, 15), ring, 'fill-rule="evenodd"')
          + limb('M50 35V44M50 56V65M19 50H40M60 50H81', 3.6, '#c7cfdd')
          + C(50, 50, 9, s.ball('#c9d2e2'))
          + R(30, 10, 14, 9, 1.4, s.v(['#ffb066', '#e0621e'])) + R(56, 10, 14, 9, 1.4, s.v(['#ffb066', '#e0621e']))
          + R(30, 81, 14, 9, 1.4, s.v(['#ffb066', '#e0621e'])) + R(56, 81, 14, 9, 1.4, s.v(['#ffb066', '#e0621e'])))
        + win + C(50, 50, 3.6, s.glass(CY)) + E(38, 31, 12, 2, '#fff', op(0.7)) + L('M37 14.5H43M57 14.5H63M37 85.5H43M57 85.5H63', '#fff', 0.8, op(0.6)),
        rot(-20));
    }],
    ['satellite', 'Satellite', '#38d0ff', (s) => {
      const panel = s.v(['#5c8dff', '#2340a8', '#16286e']);
      const grid = (x) => L(`M${x + 7.5} 41V59M${x + 15} 41V59M${x + 22.5} 41V59M${x} 50H${x + 30}`, '#8fd8ff', 1, op(0.75));
      return G(
        ol(L('M10 50H90', '#c7cfdd', 3)
          + R(5, 41, 30, 18, 1.6, panel) + R(65, 41, 30, 18, 1.6, panel)
          + P('M44 66H56L58 72H42Z', '#5d667e')
          + R(38, 35, 24, 32, 3, s.d(['#fff2a0', '#e9b52a', '#a8701a', '#f8d468']))
          + P('M35 30C38 19 62 19 65 30C58 35 42 35 35 30Z', s.v(['#ffffff', '#b9c3d6']))
          + L('M50 30V16', OUT, 2.2))
        + grid(5) + grid(65) + C(50, 15, 2.6, RD, `stroke="${OUT}" stroke-width="1.4"`)
        + L('M41 44L47 40M42 52L54 44M46 60L58 52', '#fff7c0', 1.1, op(0.8)) + E(46, 25.5, 6, 1.4, '#fff', op(0.8)),
        rot(-22));
    }],
    ['astronaut', 'Astronaut', '#5a8cff', (s) => {
      const suit = s.v(['#ffffff', '#e4e9f2', '#a7b1c6']);
      return G(
        ol(R(31, 37, 38, 30, 7, s.v(['#c3cad8', '#7b859c']))
          + limb('M43 66L39 82', 9.5, '#eef1f7') + limb('M57 66L62 81', 9.5, '#eef1f7')
          + R(32, 80, 14, 9, 4, '#ff8a3a') + R(56, 79, 14, 9, 4, '#ff8a3a', rot(-12, 63, 83))
          + limb('M37 50L26 42L22 30', 8.5, '#eef1f7') + limb('M63 50L73 58L77 67', 8.5, '#eef1f7')
          + C(21.5, 27.5, 5.6, '#ff8a3a') + C(78, 69, 5.6, '#ff8a3a')
          + R(34, 44, 32, 26, 9, suit)
          + C(50, 29, 16, suit)
          + P('M37 27C37 20 43 17 50 17C57 17 63 20 63 27C63 34 57 37 50 37C43 37 37 34 37 27Z', s.lg([[0, '#2b2f6e'], [0.55, '#5b3fa8'], [0.75, '#ff7ac8'], [1, '#2b2f6e']], 0, 0, 0.6, 1)))
        + R(43, 51, 14, 9, 2.2, '#3a4560') + C(47, 55.5, 1.6, RD) + C(53, 55.5, 1.6, CY)
        + hl('M40 25C41 21 45 19 49 19C45 21 43 24 42 28Z', 0.75) + C(57, 31, 1.6, '#fff', op(0.6))
        + L('M27 41L31 44M69 57L72 60', OUT, 1.2, op(0.5)),
        rot(-8));
    }],
    ['helmet', 'Space helmet', '#9b6bff', (s) => {
      const visor = s.lg([[0, '#fff1a6'], [0.3, '#ffb63a'], [0.55, '#d0601e'], [0.8, '#7a2a1a'], [1, '#3a1416']], 0, 0, 0.4, 1);
      return ol(R(24, 74, 52, 15, 6, s.v(['#8fa0c8', '#4a5880']))
        + P('M50 9C74 9 88 27 88 49C88 64 81 74 72 79H28C19 74 12 64 12 49C12 27 26 9 50 9Z', s.rg([[0, '#ffffff'], [0.6, '#e6ebf3'], [1, '#98a3bb']], 0.42, 0.32, 0.72))
        + R(7, 40, 8, 18, 3, '#c9d0de') + R(85, 40, 8, 18, 3, '#c9d0de')
        + P('M50 21C68 21 78 33 78 47C78 59 68 66 50 66C32 66 22 59 22 47C22 33 32 21 50 21Z', visor))
        + P('M26 49C34 43 44 44 50 48C58 53 68 52 76 46C76 56 66 63 50 63C36 63 27 57 26 49Z', '#7d3fd0', op(0.45))
        + hl('M29 38C32 29 40 25 47 25C40 28 35 33 33 41Z', 0.85) + C(64, 30, 2.2, '#fff', op(0.8))
        + C(11, 49, 2.4, CY) + glow(s, 11, 49, 7, CY, 0.8) + L('M30 81.5H70', '#c6d2ff', 1.4, op(0.6))
        + hl('M24 22C30 15 38 12 46 11.5C38 14 31 18 27 25Z', 0.9);
    }],
    ['robot', 'Friendly robot', '#38e4ff', (s) => {
      const shell = s.v(['#ffffff', '#e3e9f3', '#9ba6bf']);
      return ol(L('M50 18V9', OUT, 2.4) + C(50, 8, 4.2, s.ball(MG))
        + R(13, 30, 9, 18, 3.5, s.ball('#3fd8ff')) + R(78, 30, 9, 18, 3.5, s.ball('#3fd8ff'))
        + limb('M31 70L22 77', 6, '#d6dce8') + limb('M69 70L78 77', 6, '#d6dce8')
        + C(21, 78, 4.4, '#d6dce8') + C(79, 78, 4.4, '#d6dce8')
        + R(44, 56, 12, 8, 2, '#8d97ad')
        + P('M33 62H67C70 62 72 64 71.5 67L69.5 84C69 88 66 90 62 90H38C34 90 31 88 30.5 84L28.5 67C28 64 30 62 33 62Z', shell)
        + R(20, 16, 60, 44, 20, shell)
        + R(27, 24, 46, 28, 12, s.v(['#25305e', '#0f1430'])))
        + E(40, 37, 5, 6.5, s.ball('#3fe8ff')) + E(60, 37, 5, 6.5, s.ball('#3fe8ff')) + C(38.4, 34.6, 1.7, '#fff') + C(58.4, 34.6, 1.7, '#fff')
        + L('M44 45.5Q50 50 56 45.5', '#3fe8ff', 2.2) + E(32.5, 45, 3, 1.7, MG, op(0.55)) + E(67.5, 45, 3, 1.7, MG, op(0.55))
        + P('M50 80C44 75 44 70 47 69C49 68 50 70 50 70C50 70 51 68 53 69C56 70 56 75 50 80Z', MG) + glow(s, 50, 74, 9, MG, 0.5)
        + hl('M26 28C28 22 33 19 40 18.5C33 21 30 25 29 31Z', 0.9);
    }],
    ['boxbot', 'Retro robot', '#ffd84a', (s) => {
      const body = s.d(['#ffb46b', '#ff7a2e', '#b84a12']);
      const claw = (x, m) => G(P('M0 0C-6 2 -8 8 -6 13L-2 11C-3 8 -2 5 1 4ZM2 0C8 2 10 8 8 13L4 11C5 8 4 5 1 4Z', '#c9d0de'), `transform="translate(${x} 68)${m ? ' scale(-1 1)' : ''}"`);
      return ol(L('M38 14L34 7M62 14L66 7', OUT, 2.4) + C(34, 6.5, 2.8, RD) + C(66, 6.5, 2.8, RD)
        + limb('M25 54L15 63', 6, '#c9d0de') + limb('M75 54L85 63', 6, '#c9d0de')
        + claw(14, 0) + claw(86, 1)
        + R(28, 78, 18, 12, 4, '#3b4157') + R(54, 78, 18, 12, 4, '#3b4157')
        + R(44, 41, 12, 7, 1, '#8d97ad')
        + R(24, 46, 52, 34, 6, body)
        + R(30, 12, 40, 31, 5, s.steel()))
        + C(41, 25, 6.4, s.ball(YL)) + C(59, 25, 6.4, s.ball(YL)) + C(41, 25, 2.6, '#2a1a08') + C(59, 25, 2.6, '#2a1a08')
        + glow(s, 41, 25, 10, YL, 0.45) + glow(s, 59, 25, 10, YL, 0.45)
        + R(38, 34, 24, 5.5, 1.5, '#2a2f45') + L('M43 34.5V39M48 34.5V39M53 34.5V39M58 34.5V39', '#8d97ad', 1)
        + C(50, 60, 7.5, '#fff8e8', `stroke="${OUT}" stroke-width="1.8"`) + L('M50 60L54 56', RD, 1.6) + C(50, 60, 1.4, OUT)
        + C(34, 72, 2.2, CY) + C(42, 72, 2.2, LM) + C(66, 72, 2.2, RD)
        + L('M31 82V88M37 82V88M43 82V88M57 82V88M63 82V88M69 82V88', '#6b7390', 1.2)
        + hl('M33 15H62C60 16.5 45 17 33 18Z', 0.85) + hl('M28 49H55C45 50.5 34 51 28 53Z', 0.45);
    }],
    ['robodog', 'Robot dog', '#a4ff4a', (s) => {
      /* side-on robo-pup: chunky shell body, pointed ear, snout, visor eye, antenna tail, four jointed legs */
      const shell = s.v(['#ffffff', '#e3e8f1', '#9aa5bb']);
      const lime = s.d(['#e6ffb0', LM, '#4f9a1a']);
      const leg = (d, c) => limb(d, 6, c);
      return glow(s, 13, 22, 9, LM, 0.6)
        + ol(limb('M24 47C16 43 12 35 13 25', 2.6, '#9aa5bb') + C(13, 22, 4.4, s.ball(LM))
        + leg('M38 58L35 72L38 83', '#59637e') + leg('M67 58L70 72L67 83', '#59637e')
        + R(31, 81, 13, 6.5, 3.2, '#3b4157') + R(61, 81, 13, 6.5, 3.2, '#3b4157')
        + leg('M28 58L24 72L28 83', '#b7c0d2') + leg('M58 58L55 72L59 83', '#b7c0d2')
        + R(20, 81, 14, 6.5, 3.2, '#eef1f6') + R(51, 81, 14, 6.5, 3.2, '#eef1f6')
        + C(24, 71.5, 3.2, lime) + C(55, 71.5, 3.2, lime)
        + R(16, 37, 57, 27, 13.5, shell)
        + R(58, 35, 11, 13, 3, '#3b4157')
        + P('M62 20L59 4L75 15Z', lime)
        + R(57, 15, 31, 27, 11, shell)
        + R(77, 27, 18, 15, 6.5, shell))
        + R(29, 37.6, 28, 6, 3, lime) + R(25, 48, 32, 9, 4.5, '#cdd4e1') + L('M32 50.5V54.5M38 50.5V54.5M44 50.5V54.5M50 50.5V54.5', '#8a95ab', 1.6)
        + R(65, 20.5, 18, 9, 4.5, '#10162e') + E(76, 25, 4, 2.7, LM) + glow(s, 76, 25, 8, LM, 0.7) + C(74.6, 24, 1, '#fff')
        + C(93.2, 32.5, 2.5, '#10162e') + L('M82 38.5H90', OUT, 1.5)
        + hl('M22 40C30 38.6 44 38.4 56 39.4C44 41 32 41.4 22 43.6Z', 0.8) + hl('M61 18C66 16.6 74 16.4 82 17C74 18.6 66 19.4 61 21.6Z', 0.85);
    }],
    ['mech', 'Mech walker', '#ffd84a', (s) => {
      const steel = s.d(['#a7c4ff', '#5f86c9', '#2f4b80']);
      const pod = s.d(['#fff09a', '#ffc42e', '#c07e0a']);
      const legL = 'M30 58H44V70L47 84H27L30 70Z';
      return ol(R(36, 52, 28, 10, 3, '#3b4157')
        + P(legL, steel) + G(P(legL, steel), MX)
        + R(21, 82, 30, 8, 3.5, '#3b4157') + R(49, 82, 30, 8, 3.5, '#3b4157')
        + L('M72 26L76 12', OUT, 2.4)
        + P('M24 24H76L81 46C81 51 77 55 72 55H28C23 55 19 51 19 46Z', steel)
        + R(6, 26, 17, 22, 3.5, pod) + R(77, 26, 17, 22, 3.5, pod)
        + P('M37 29H63L67 44H33Z', s.glass('#ff6a3a')))
        + C(76.5, 11, 2.4, RD) + glow(s, 76.5, 11, 6, RD, 0.7)
        + C(11, 32, 2.6, '#3a2a08') + C(18, 32, 2.6, '#3a2a08') + C(11, 41, 2.6, '#3a2a08') + C(18, 41, 2.6, '#3a2a08')
        + C(82, 32, 2.6, '#3a2a08') + C(89, 32, 2.6, '#3a2a08') + C(82, 41, 2.6, '#3a2a08') + C(89, 41, 2.6, '#3a2a08')
        + hl('M40 31H55L42 40Z', 0.6) + L('M27 49H73', '#ffd84a', 2) + L('M33 64H41M59 64H67', '#9fc0ff', 1.4, op(0.7))
        + hl('M27 26H58C48 27.5 36 28 27 30Z', 0.6);
    }],
    ['alien-grey', 'Big-eyed alien', '#ff5fd8', (s) => {
      const skin = s.rg([[0, '#c8ffe9'], [0.45, '#45e0b8'], [1, '#13806a']], 0.42, 0.3, 0.75, 0.38, 0.24);
      const eyeD = 'M21 38C25 31 36 31 44 41C43 50 33 53 27 49C22 46 20 42 21 38Z';
      const eg = s.lg([[0, '#3a2a6e'], [0.5, '#0b0820'], [1, '#05040f']], 0, 0, 1, 1);
      return ol(P('M24 93C26 79 36 73 50 73C64 73 74 79 76 93Z', s.v(['#8c6cff', '#4a2f9e']))
        + R(44, 64, 12, 12, 4, '#2fb898')
        + P('M50 8C73 8 87 22 87 40C87 57 66 72 50 74C34 72 13 57 13 40C13 22 27 8 50 8Z', skin))
        + P(eyeD, eg) + G(P(eyeD, eg), MX)
        + E(30, 39, 4, 2.6, '#fff', op(0.9) + ' ' + rot(30, 30, 39)) + E(70, 39, 4, 2.6, '#fff', op(0.9) + ' ' + rot(-30, 70, 39))
        + C(36, 45, 1.4, '#fff', op(0.7)) + C(64, 45, 1.4, '#fff', op(0.7))
        + L('M45 61Q50 64.5 55 61', '#0c5a48', 2) + E(30, 54, 3.4, 2, '#ff8fc8', op(0.5)) + E(70, 54, 3.4, 2, '#ff8fc8', op(0.5))
        + hl('M30 18C36 13 44 11.5 52 12C43 14 37 17 33 22Z', 0.8) + C(50, 82, 3, LM, `stroke="${OUT}" stroke-width="1.4"`);
    }],
    ['alien-blob', 'Blob alien', '#9a7bff', (s) => {
      const skin = s.rg([[0, '#ffd6f0'], [0.45, '#ff7ac8'], [1, '#b02d84']], 0.4, 0.3, 0.75, 0.36, 0.24);
      const stalk = (d) => limb(d, 4.2, '#ff8ccf');
      const eb = (x, y, px, py) => C(x, y, 7.4, s.ball('#ffffff')) + C(x + px, y + py, 3.4, '#1a0d2e') + C(x + px - 1, y + py - 1.2, 1.2, '#fff');
      return ol(stalk('M38 42Q34 30 29 20') + stalk('M50 40V14') + stalk('M62 42Q66 30 71 20')
        + P('M15 82C12 62 26 39 50 39C74 39 88 62 85 82C81 90 70 89 64 86C58 90 42 90 36 86C30 89 19 90 15 82Z', skin)
        + eb(29, 19, 1.5, 1.6) + eb(50, 13, 0, 2.2) + eb(71, 19, -1.5, 1.6))
        + P('M36 63Q50 79 64 63Q50 70 36 63Z', '#4a1038', `stroke="${OUT}" stroke-width="1.8"`) + E(50, 70, 5, 2.4, '#ff5fa0')
        + C(27, 72, 3.4, '#ffb3df', op(0.8)) + C(73, 70, 2.6, '#ffb3df', op(0.8)) + C(68, 52, 2, '#ffb3df', op(0.8))
        + hl('M24 58C28 49 36 44 44 43C36 47 31 52 28 61Z', 0.75);
    }],
    ['alien-squid', 'Tentacle alien', '#38e4ff', (s) => {
      const skin = s.rg([[0, '#e2d2ff'], [0.45, '#9a6bff'], [1, '#4a2a9e']], 0.42, 0.3, 0.75, 0.38, 0.24);
      const t = (d) => limb(d, 7, '#8a5cf2');
      return ol(t('M30 56C22 64 14 70 16 80C17 86 24 86 24 81') + t('M40 62C36 72 32 80 36 88C38 91 43 89 42 85')
        + t('M50 64V86C50 90 55 90 55 86') + t('M60 62C64 72 68 80 64 88C62 91 57 89 58 85') + t('M70 56C78 64 86 70 84 80C83 86 76 86 76 81')
        + E(50, 40, 31, 28, skin))
        + eye(39, 42, 7.5) + eye(61, 42, 7.5)
        + C(30, 24, 3.4, LM) + C(64, 20, 2.6, LM) + C(72, 30, 2, LM) + C(42, 18, 1.8, LM)
        + P('M46 53Q50 57 54 53Q50 55 46 53Z', '#2a1060', `stroke="#2a1060" stroke-width="1.6"`)
        + E(30, 51, 3.4, 2, MG, op(0.5)) + E(70, 51, 3.4, 2, MG, op(0.5))
        + hl('M28 30C32 20 42 14 52 13C42 17 35 23 31 33Z', 0.7);
    }],
    ['alien-fuzzy', 'Fuzzy alien', '#ff4fd8', (s) => {
      const fur = s.rg([[0, '#ffe1a6'], [0.45, '#ff9a3c'], [1, '#c2521a']], 0.4, 0.32, 0.72, 0.36, 0.26);
      const horn = 'M30 30C24 24 20 16 21 8C27 12 34 18 37 26Z';
      return ol(P(horn, s.v(['#fff8e6', '#d9c7a6'])) + G(P(horn, s.v(['#fff8e6', '#d9c7a6'])), MX)
        + E(36, 86, 9, 5, '#d8641e') + E(64, 86, 9, 5, '#d8641e')
        + P(bumpy(50, 54, 33, 20, 3.4), fur))
        + C(37, 50, 7, '#fff') + C(63, 50, 7, '#fff') + C(50, 37, 7.5, '#fff')
        + C(38, 51, 3.6, '#1a0d2e') + C(64, 51, 3.6, '#1a0d2e') + C(50, 38.5, 3.8, '#1a0d2e')
        + C(36.6, 49.6, 1.3, '#fff') + C(62.6, 49.6, 1.3, '#fff') + C(48.6, 37, 1.4, '#fff')
        + P('M36 63Q50 77 64 63Z', '#4a1020', `stroke="${OUT}" stroke-width="1.8"`) + P('M47 63.4H53L52 68H48Z', '#fff')
        + E(27, 64, 3.6, 2.2, MG, op(0.45)) + E(73, 64, 3.6, 2.2, MG, op(0.45))
        + hl('M26 42C28 33 34 27 42 25C35 30 31 35 29 44Z', 0.6);
    }],
    ['spacewhale', 'Cosmic whale', '#ff6fd0', (s) => {
      const bd = 'M22 55C26 37 45 27 64 29C81 31 93 43 93 56C93 68 81 75 62 75C44 75 30 69 22 55Z';
      const cl = s.clip(P(bd, '#000'));
      return spark(14, 22, 4, '#fff', op(0.9)) + spark(22, 82, 3, '#fff', op(0.7))
        + ol(P('M24 54L10 39C7 36 4 39 6 43L13 54L6 66C4 70 7 72 10 69Z', s.v(['#9fb6ff', '#4b4fd0']))
          + P(bd, s.v(['#9fc2ff', '#6474f2', '#3b2a9a']))
          + G(P('M30 62C46 70 70 74 94 60V80H30Z', '#e6d8ff', NS) + L('M40 68L46 73M50 70L55 74.5M60 71L64 75M70 70.5L73 74', '#a596e0', 1.4), cl)
          + P(bd, 'none')
          + P('M56 66C55 76 49 83 42 85C47 77 47 71 47 66Z', s.v(['#8fa6ff', '#4b4fd0'])))
        + spark(52, 40, 3, '#fff') + spark(66, 36, 2.2, '#fff8c0') + spark(42, 47, 2, '#fff') + C(59, 44, 1, '#fff') + C(74, 41, 1.1, '#fff') + C(48, 38, 0.9, '#fff')
        + L('M52 40L59 44L66 36L74 41', '#fff', 0.7, op(0.6))
        + eye(80, 51, 3.4) + E(84, 58, 3, 1.8, '#ff8fd0', op(0.6)) + L('M86 62Q90 62 92 60', '#2a1a6e', 1.4)
        + hl('M34 44C40 37 50 33 60 32.5C50 35 42 39 37 46Z', 0.6);
    }],
    ['jetpack', 'Jetpack', '#ff9a3c', (s) => {
      const tank = s.cyl('#38c8d8');
      const tankR = s.cyl('#38c8d8');
      return flame(s, 34, 76, 14, 20) + flame(s, 66, 76, 14, 20)
        + ol(L('M38 24C38 12 62 12 62 24', '#5d667e', 4)
          + P('M27 70H41L43 78H25Z', '#5d667e') + P('M59 70H73L75 78H57Z', '#5d667e')
          + R(21, 20, 26, 54, 13, tank) + R(53, 20, 26, 54, 13, tankR)
          + R(41, 30, 18, 34, 4, s.v(['#4a5370', '#262c42'])))
        + R(21.5, 40, 25, 5, 0, YL, op(0.95)) + R(53.5, 40, 25, 5, 0, YL, op(0.95))
        + C(50, 41, 4.6, '#fff8e8', `stroke="${OUT}" stroke-width="1.4"`) + L('M50 41L52.5 38.5', RD, 1.3)
        + C(46, 54, 1.8, LM) + C(54, 54, 1.8, RD)
        + hl('M27 26C28 23 31 22 33 22V66H28C27 52 27 38 27 26Z', 0.55) + hl('M59 26C60 23 63 22 65 22V66H60C59 52 59 38 59 26Z', 0.55);
    }],
    ['raygun', 'Ray gun', '#ff4fd8', (s) => {
      const chrome = s.v(['#ffffff', '#c9d2e2', '#6f7a92', '#c9d2e2']);
      const red = s.d(['#ff8a8a', '#e3324a', '#7a1020']);
      return G(glow(s, 89, 44, 13, MG, 0.9)
        + ol(P('M30 56L23 83C22 87 25 89 29 89H35C38 89 40 87 40 84L44 58Z', red)
          + P('M42 62C44 70 40 74 34 74', 'none', 'stroke-width="2.4"')
          + P('M20 38L8 28L11 46Z', red) + P('M20 50L8 60L12 44Z', red)
          + R(58, 39, 26, 10, 2.5, chrome)
          + E(65, 44, 3.2, 11, red) + E(73, 44, 3, 9, red) + E(80.5, 44, 2.6, 7, red)
          + P('M16 44C16 35 24 29 36 29H52C61 29 65 36 65 44C65 52 61 58 52 58H36C24 58 16 53 16 44Z', chrome)
          + C(40, 37, 7, s.glass(MG)))
        + C(87, 44, 4.4, '#fff') + spark(89, 44, 10, '#ffd6f6', op(0.9))
        + hl('M22 39C24 34 30 32 36 32H50C40 33.5 30 35 22 41Z', 0.8) + C(38, 35, 1.8, '#fff')
        + L('M24 50H54', '#6f7a92', 1.2, op(0.6)),
        rot(-14, 50, 54));
    }],
    ['blade', 'Energy blade', '#a4ff4a', (s) => {
      const bl = 'M43 64L45.5 16C46 8 54 8 54.5 16L57 64Z';
      return G(P('M38 66L41 12C42 2 58 2 59 12L62 66Z', s.h([[0, LM, 0], [0.5, LM, 0.5], [1, LM, 0]]))
        + ol(P(bl, s.h(['#4fd61a', '#eaffc8', '#ffffff', '#eaffc8', '#4fd61a']))
          + R(44.5, 68, 11, 22, 3, s.h(['#4a5268', '#c9d0de', '#4a5268']))
          + P('M33 63H67L63 70H37Z', s.v(['#ffe58f', '#c9902a']))
          + C(50, 92, 4, s.ball('#c9d0de')))
        + L('M50 15V62', '#fff', 2.4) + L('M44.5 74H55.5M44.5 79H55.5M44.5 84H55.5', '#2a3046', 1.3)
        + C(50, 66.5, 2.2, MG),
        rot(42, 50, 52));
    }],
    ['grenade', 'Plasma grenade', '#ff4fd8', (s) => {
      const cl = s.clip(E(50, 61, 23, 28, '#000'));
      return glow(s, 50, 60, 38, MG, 0.4)
        + ol(L('M43 31C40 22 32 18 26 22C21 26 23 33 29 34', '#ffd84a', 2.2)
          + R(41, 24, 18, 12, 3, s.steel())
          + P('M58 27C67 24 74 29 76 38L72 41C70 35 65 31 58 32Z', s.steel())
          + E(50, 61, 23, 28, s.rg([[0, '#aab4c8'], [0.5, '#4f5878'], [1, '#1c2033']], 0.38, 0.32, 0.75, 0.34, 0.28)))
        + G(E(50, 61, 26, 5.5, 'none', `stroke="${MG}" stroke-width="3.4"`) + E(50, 61, 5.5, 30, 'none', `stroke="${MG}" stroke-width="3.4"`) + L('M28 46H72M28 76H72', '#2a3048', 1.6, op(0.7)), cl)
        + C(50, 61, 10.5, s.rg([[0, '#ffffff'], [0.4, '#ffb3f0'], [0.75, MG], [1, '#8a1070']], 0.5, 0.5, 0.5), `stroke="${OUT}" stroke-width="2"`)
        + glow(s, 50, 61, 20, MG, 0.6) + C(46.6, 57.6, 2.4, '#fff', op(0.95))
        + hl('M33 50C34 42 39 37 45 35C40 40 37 46 36 53Z', 0.5);
    }],
    ['shield', 'Shield generator', '#38c8ff', (s) => {
      const outer = 'M50 7C62 13 74 15 87 15C87 51 76 77 50 93C24 77 13 51 13 15C26 15 38 13 50 7Z';
      const inner = 'M50 16C60 20.5 70 22.5 79 22.5C79 50 70 71 50 84C30 71 21 50 21 22.5C30 22.5 40 20.5 50 16Z';
      const cl = s.clip(P(inner, '#000'));
      let hex = '';
      const hx = (cx, cy, r) => poly([0, 1, 2, 3, 4, 5].map((i) => [cx + r * Math.cos(i * Math.PI / 3 + Math.PI / 6), cy + r * Math.sin(i * Math.PI / 3 + Math.PI / 6)]));
      for (let row = 0; row < 8; row++) for (let col = -1; col < 7; col++) hex += hx(16 + col * 12.1 + (row % 2) * 6.05, 16 + row * 10.5, 6.6);
      return ol(P(outer, s.v(['#f4f7fc', '#a9b3c8', '#5d6680']))
        + P(inner, s.rg([[0, '#d9fbff'], [0.4, '#38c8ff'], [1, '#1446b0']], 0.5, 0.38, 0.7)))
        + G(P(hex, 'none', `stroke="#e6fdff" stroke-width="1.1" opacity=".55"`), cl)
        + P(hx(50, 46, 9), '#fff', op(0.9)) + glow(s, 50, 46, 18, '#e6fdff', 0.7)
        + hl('M24 26C34 26 42 23 50 19C44 25 34 30 25 32Z', 0.55)
        + C(50, 11.5, 1.8, CY) + C(19, 17.5, 1.6, CY) + C(81, 17.5, 1.6, CY);
    }],
    ['cell', 'Energy cell', '#a4ff4a', (s) => {
      return glow(s, 50, 50, 36, LM, 0.45)
        + ol(R(43, 5, 14, 8, 2, s.steel())
          + R(28, 16, 6, 68, 2.6, s.cyl('#c9d0de')) + R(66, 16, 6, 68, 2.6, s.cyl('#c9d0de'))
          + R(34, 18, 32, 64, 5, s.h([[0, '#1b3a20'], [0.4, '#3a7a2a'], [1, '#12301a']]))
          + P('M34 38C40 35 46 41 52 38C57 35.5 62 37 66 38.5V77C66 80 64 82 61 82H39C36 82 34 80 34 77Z', s.v(['#eaffb0', LM, '#3fae1a']))
          + R(32, 10, 36, 10, 3, s.steel()) + R(32, 80, 36, 12, 3, s.steel()))
        + P('M53 42L42 59H50L46 74L59 54H51L55 42Z', '#fff', `stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"`)
        + C(40, 66, 2, '#fff', op(0.6)) + C(60, 48, 1.5, '#fff', op(0.6)) + C(38, 46, 1.2, '#fff', op(0.6))
        + C(41, 86, 1.8, LM) + C(50, 86, 1.8, LM) + C(59, 86, 1.8, '#3a4a30')
        + hl('M37 22H40V76H37Z', 0.4);
    }],
    ['chip', 'Data chip', '#38e4ff', (s) => {
      let pins = '';
      for (let i = 0; i < 5; i++) {
        const p = 29 + i * 10.5;
        pins += R(p - 2.2, 9, 4.4, 14, 1.4, '#f2c230') + R(p - 2.2, 77, 4.4, 14, 1.4, '#f2c230') + R(9, p - 2.2, 14, 4.4, 1.4, '#f2c230') + R(77, p - 2.2, 14, 4.4, 1.4, '#f2c230');
      }
      return ol(pins + R(19, 19, 62, 62, 7, s.d(['#3c4568', '#1a2040', '#0e1228'])))
        + R(31, 31, 38, 38, 5, s.rg([[0, '#b6f7ff'], [0.5, '#2bb6e0'], [1, '#14408a']], 0.4, 0.35, 0.75), `stroke="${OUT}" stroke-width="2"`)
        + L('M37 40H46L50 44H63M37 50H58M37 60H44L48 56H63M44 34V40M56 66V56', '#eafcff', 1.6, op(0.9))
        + C(63, 44, 1.8, '#fff') + C(58, 50, 1.8, '#fff') + C(63, 56, 1.8, '#fff')
        + C(25, 25, 2, '#ffd84a') + hl('M22 24C23 22 24 21.5 26 21.5H70C55 22.5 38 23 22 27Z', 0.3);
    }],
    ['holocube', 'Hologram cube', '#38e4ff', (s) => {
      const T = 'M50 12L84 31L50 50L16 31Z', Lf = 'M16 31L50 50V89L16 70Z', Rt = 'M84 31L50 50V89L84 70Z';
      const cl = s.clip(P('M50 12L84 31V70L50 89L16 70V31Z', '#000'));
      let scan = '';
      for (let y = 14; y < 90; y += 4) scan += `M10 ${y}H90`;
      return glow(s, 50, 52, 44, CY, 0.5)
        + P(T, '#7ff4ff', op(0.7)) + P(Lf, '#2a8cff', op(0.6)) + P(Rt, '#7a4dff', op(0.6))
        + G(L(scan, '#fff', 0.7, op(0.25)), cl)
        + P('M50 34L62 41L50 48L38 41Z', '#fff') + P('M38 41L50 48V62L38 55Z', '#ffc2f4') + P('M62 41L50 48V62L62 55Z', MG)
        + L('M50 12L84 31L50 50L16 31ZM16 31V70L50 89L84 70V31M50 50V89', '#e6fdff', 2.2)
        + L('M50 34L62 41V55L50 62L38 55V41ZM38 41L50 48L62 41M50 48V62', OUT, 1.2)
        + spark(84, 14, 4, '#fff') + spark(14, 84, 3, '#bff8ff') + C(50, 12, 2.2, '#fff') + C(16, 31, 1.8, '#fff') + C(84, 31, 1.8, '#fff');
    }],
    ['teleporter', 'Teleporter pad', '#ff4fd8', (s) => {
      const beam = s.v([[0, MG, 0], [0.55, MG, 0.45], [1, '#ffd0f4', 0.85]]);
      const core = s.v([[0, '#fff', 0], [0.6, '#fff', 0.5], [1, '#fff', 0.9]]);
      let lights = '';
      for (let i = 0; i < 9; i++) { const a = Math.PI * (0.1 + 0.8 * i / 8); lights += C(50 - 33 * Math.cos(a), 79 + 9 * Math.sin(a), 1.6, CY); }
      return ol(P('M14 76V82C14 88 30 93 50 93C70 93 86 88 86 82V76Z', s.h(['#3b4157', '#8b95ab', '#3b4157']))
        + E(50, 76, 36, 11, s.v(['#e9edf4', '#9aa5bb'])))
        + P('M24 76L29 8H71L76 76Z', beam) + P('M38 76L41 8H59L62 76Z', core)
        + E(50, 76, 26, 7.5, 'none', `stroke="${MG}" stroke-width="2.4"`) + E(50, 76, 16, 4.4, s.rg([[0, '#fff'], [0.6, '#ffb3f0'], [1, MG]], 0.5, 0.5, 0.5))
        + lights + spark(40, 30, 3.4, '#fff') + spark(60, 46, 2.6, '#fff') + spark(46, 58, 2, '#fff') + C(56, 22, 1.2, '#fff') + C(44, 44, 1, '#fff');
    }],
    ['warpgate', 'Warp gate', '#7a5cff', (s) => {
      const swirl = s.rg([[0, '#ffffff'], [0.25, '#b9a2ff'], [0.6, '#6a3cff'], [1, '#1a1460']], 0.5, 0.5, 0.55);
      let nodes = '';
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - Math.PI / 2; nodes += C(50 + 27 * Math.cos(a), 46 + 36 * Math.sin(a), 2.6, OR, `stroke="${OUT}" stroke-width="1.2"`); }
      let sw = '';
      for (let k = 0; k < 3; k++) {
        const pts = [];
        for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * 4.2 + k * TAU / 3, r = 2 + t * 20; pts.push(`${n2(50 + r * Math.cos(a))} ${n2(46 + r * 1.35 * Math.sin(a))}`); }
        sw += 'M' + pts.join('L');
      }
      return ol(P('M20 84H80L86 93H14Z', s.v(['#8b95ab', '#3b4157'])) + R(30, 78, 40, 8, 2, '#5d667e')
        + P(ering(50, 46, 33, 41, 22, 30), s.h(['#5b6480', '#d5dbe8', '#7d88a2', '#3b4157']), 'fill-rule="evenodd"'))
        + E(50, 46, 22, 30, swirl) + L(sw, '#d8ccff', 1.6, op(0.8)) + C(50, 46, 4, '#fff')
        + nodes + glow(s, 50, 46, 20, '#c9b6ff', 0.5) + hl('M22 30C25 18 33 9 44 6C36 12 30 20 27 32Z', 0.6);
    }],
    ['robotarm', 'Robot arm', '#4a8cff', (s) => {
      const yel = '#ffc42e';
      let haz = '';
      for (let x = 10; x < 50; x += 7) haz += P(`M${x} 90L${x + 4} 82H${x + 7}L${x + 3} 90Z`, '#2a2540', NS);
      const cl = s.clip(P('M12 91H48L44 81H16Z', '#000'));
      return ol(P('M12 91H48L44 81H16Z', '#ffd84a') + G(haz, cl) + P('M12 91H48L44 81H16Z', 'none')
        + R(21, 70, 18, 12, 3, s.v(['#ffd96b', '#c98a10']))
        + limb('M30 68L45 30', 10, yel)
        + limb('M45 30L74 40', 8, yel)
        + C(30, 68, 7.5, s.ball('#5d667e')) + C(45, 30, 7, s.ball('#5d667e'))
        + R(70, 42, 9, 8, 2, '#5d667e')
        + P('M70 49C64 55 64 63 69 68L72 66C69 61 69 56 73 51Z', '#c9d0de') + P('M79 49C85 55 85 63 80 68L77 66C80 61 80 56 76 51Z', '#c9d0de')
        + C(74, 40, 5, s.ball('#5d667e')))
        + C(30, 68, 2.4, '#c9d0de') + C(45, 30, 2.2, '#c9d0de') + C(74, 40, 1.8, '#c9d0de')
        + L('M34 60L43 37', '#fff3b0', 1.6, op(0.8)) + L('M51 30L68 36', '#fff3b0', 1.6, op(0.8))
        + C(74.5, 61, 2.2, RD) + glow(s, 74.5, 61, 6, RD, 0.7);
    }],
    ['drone', 'Quad drone', '#ff9a3c', (s) => {
      let rot4 = '';
      [[22, 22], [78, 22], [22, 78], [78, 78]].forEach(([x, y], i) => {
        rot4 += C(x, y, 14.5, s.rg([[0, '#fff3dc', 0.15], [0.75, '#ffd8a0', 0.3], [1, '#ffb45a', 0.55]], 0.5, 0.5, 0.5), `stroke="#ffc27a" stroke-width="1.4"`)
          + E(x, y, 13.5, 2.6, '#f4f6fa', `stroke="${OUT}" stroke-width="1.4" ` + rot(i % 2 ? 30 : -30, x, y))
          + C(x, y, 3.6, s.ball(OR), `stroke="${OUT}" stroke-width="1.4"`);
      });
      return ol(limb('M27 27L73 73M73 27L27 73', 5.4, '#ff8a2a'))
        + L('M29 26.5L44 41.5M71 26.5L56 41.5', '#ffd9a8', 1.4, op(0.8))
        + rot4
        + ol(R(35, 34, 30, 32, 11, s.v(['#ffffff', '#dfe5ef', '#98a3ba'])))
        + C(50, 52, 6, s.glass('#3b4cff'), `stroke="${OUT}" stroke-width="2"`) + C(48.4, 50.4, 1.6, '#fff')
        + C(42, 38.5, 1.8, CY) + C(58, 38.5, 1.8, CY) + C(42, 62, 1.8, RD) + C(58, 62, 1.8, RD)
        + R(38, 41, 24, 3, 1.5, OR) + hl('M39 37C41 35.5 44 35 50 35C45 36 42 37 39 40Z', 0.8);
    }],
    ['turret', 'Laser turret', '#ff4d5e', (s) => {
      return glow(s, 85, 21, 12, RD, 0.9) + glow(s, 90, 30, 12, RD, 0.9)
        + ol(R(48, 46, 38, 7, 2.5, s.v(['#eef1f6', '#7b859c']), rot(-40, 48, 50)) + R(52, 54, 38, 7, 2.5, s.v(['#eef1f6', '#7b859c']), rot(-40, 52, 58)))
        + C(78.5, 22, 2.6, '#fff') + C(83, 31, 2.6, '#fff')
        + ol(P('M24 91H76L69 72H31Z', s.v(['#5d667e', '#2c3146']))
          + P('M27 73C27 54 37 44 50 44C63 44 73 54 73 73Z', s.d(['#ff9a9a', '#d8324a', '#7a1020'])))
        + C(43, 61, 5, '#1b1026', `stroke="${OUT}" stroke-width="1.6"`) + C(43, 61, 2.6, RD) + glow(s, 43, 61, 8, RD, 0.7)
        + L('M30 80H70', '#8b95ab', 1.4) + hl('M33 58C35 51 41 47 48 46C42 49 38 53 36 60Z', 0.6)
        + C(35, 84, 1.6, YL) + C(65, 84, 1.6, YL);
    }],
    ['boots', 'Space boots', '#9a7bff', (s) => {
      const boot = 'M28 12H50V48C50 52 53 55 59 57L72 61C79 63 82 68 82 74V77H22V17C22 14 25 12 28 12Z';
      const one = (dx, dy, k) => G(ol(P(boot, s.v([k ? '#ffffff' : '#e4e8f0', k ? '#e6ebf3' : '#c3cad8', k ? '#a3adc2' : '#8792aa']))
        + R(20, 75, 64, 10, 4, s.v(['#ffb066', '#e0621e']))
        + R(20, 10, 32, 10, 4, s.v(['#a98bff', '#5a3cc0'])))
        + R(23, 36, 27, 5, 0, '#5a3cc0', op(0.85)) + C(27, 15, 1.8, CY) + C(33, 15, 1.8, CY)
        + hl('M26 22H31V60H26Z', 0.6), `transform="translate(${dx} ${dy})"`);
      return one(-12, -4, 0) + one(8, 6, 1);
    }],
    ['cyberhand', 'Cyber hand', '#a4ff4a', (s) => {
      const metal = s.v(['#c9b8ff', '#7d62d8', '#3b2a80']);
      const f = (x, y, h) => R(x, y, 9.4, h, 4.7, metal) ;
      return ol(limb('M33 70L18 52', 9, '#7d62d8')
        + f(28.5, 22, 34) + f(39, 13, 42) + f(49.5, 11, 44) + f(60, 18, 38)
        + P('M28 48H70V70C70 81 62 87 49 87C37 87 28 81 28 70Z', metal)
        + R(34, 84, 30, 9, 3, s.v(['#5d4aa8', '#2c2060'])))
        + C(33.2, 38, 1.8, LM) + C(43.7, 30, 1.8, LM) + C(54.2, 28, 1.8, LM) + C(64.7, 33, 1.8, LM)
        + C(33.2, 27, 1.6, LM) + C(43.7, 18, 1.6, LM) + C(54.2, 16, 1.6, LM) + C(64.7, 23, 1.6, LM)
        + C(49, 67, 9, s.rg([[0, '#ffffff'], [0.4, '#eaffb0'], [0.75, LM], [1, '#3fae1a']], 0.5, 0.5, 0.5), `stroke="${OUT}" stroke-width="2"`)
        + glow(s, 49, 67, 18, LM, 0.6) + C(21, 56, 1.8, LM)
        + hl('M31 25C31 23.5 32 23 33 23V46H31Z', 0.6) + hl('M41.5 16C41.5 14.5 42.5 14 43.5 14V46H41.5Z', 0.6) + hl('M52 14C52 12.5 53 12 54 12V46H52Z', 0.6);
    }],
    ['cybereye', 'Cyber eye', '#ff4d5e', (s) => {
      const lens = 'M9 52C23 32 38 26 50 26C62 26 77 32 91 52C77 72 62 78 50 78C38 78 23 72 9 52Z';
      let seg = '';
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; seg += `M${n2(50 + 11 * Math.cos(a))} ${n2(52 + 11 * Math.sin(a))}L${n2(50 + 18 * Math.cos(a))} ${n2(52 + 18 * Math.sin(a))}`; }
      const cl = s.clip(P(lens, '#000'));
      return ol(P('M6 46C20 22 38 14 50 14C62 14 80 22 94 46L88 49C76 31 62 25 50 25C38 25 24 31 12 49Z', s.v(['#eef1f6', '#7b859c']))
        + P(lens, s.rg([[0, '#ffffff'], [0.7, '#e8ecf5'], [1, '#aab3c8']], 0.5, 0.45, 0.6)))
        + G(C(50, 52, 20, s.rg([[0, '#ffd0a0'], [0.4, '#ff5a3c'], [0.8, '#b8102a'], [1, '#5a0814']], 0.5, 0.5, 0.5), `stroke="${OUT}" stroke-width="2.2"`)
          + L(seg, '#3a0610', 1.3, op(0.7)) + C(50, 52, 12, 'none', `stroke="#ffd84a" stroke-width="1.4" opacity=".9"`)
          + L('M14 64H86', CY, 1.6, op(0.7)), cl)
        + C(50, 52, 7, '#0b0a1e') + C(50, 52, 2.4, RD) + C(45, 46, 3, '#fff', op(0.95)) + C(57, 58, 1.4, '#fff', op(0.8))
        + P(lens, 'none', `stroke="${OUT}" stroke-width="2.4"`) + C(13, 46, 1.8, RD) + C(87, 46, 1.8, CY);
    }],
    ['cryopod', 'Cryo pod', '#7fd8ff', (s) => {
      return ol(R(18, 30, 9, 40, 4, s.cyl('#9aa5bb')) + R(73, 30, 9, 40, 4, s.cyl('#9aa5bb'))
        + R(25, 7, 50, 86, 23, s.h(['#a3adc2', '#ffffff', '#e6ebf3', '#8e97ab']))
        + R(32, 16, 36, 62, 17, s.lg([[0, '#e9fbff'], [0.45, '#8fdcff'], [1, '#2a7ad0']], 0, 0, 0.5, 1)))
        + C(50, 35, 7.5, '#1f4a8c', op(0.55)) + P('M36 66C36 54 42 47 50 47C58 47 64 54 64 66V74H36Z', '#1f4a8c', op(0.45))
        + P('M34 40C33 30 36 22 42 19C40 26 39 33 40 40C38 42 35 42 34 40Z', '#fff', op(0.75))
        + P('M66 60C67 66 66 72 62 76C61 72 61 68 62 63C63 61 65 60 66 60Z', '#fff', op(0.7))
        + spark(60, 26, 3.4, '#fff') + spark(40, 62, 2.4, '#fff') + C(56, 54, 1, '#fff')
        + C(42, 85, 1.8, CY) + C(50, 85, 1.8, LM) + C(58, 85, 1.8, RD)
        + hl('M30 18C33 12 38 10 44 9.5C38 12 34 15 32 20Z', 0.8);
    }],
    ['radar', 'Radar dish', '#5aff9a', (s) => {
      return ol(P('M44 54L34 90H66L56 54Z', s.h(['#7a1830', '#e3324a', '#7a1830']))
        + C(50, 52, 6.5, s.ball('#9aa5bb'))
        + G(E(0, 0, 31, 14, s.v(['#ffffff', '#c9d2e2', '#7b859c'])) + E(0, -2.2, 25, 9.6, s.v(['#9aa5bb', '#e9edf4'])), 'transform="translate(42 40) rotate(-38)"')
        + L('M42 40L28 22M36 47L28 22M48 33L28 22', OUT, 2.2)
        + C(27.5, 21.5, 3.4, s.ball(RD)))
        + L('M38 66L62 78M62 66L38 78', '#ff9aa8', 1.3, op(0.7))
        + L('M20 14Q14 18 15 26', '#5aff9a', 2.2) + L('M15 8Q6 15 8 27', '#5aff9a', 2.2, op(0.7)) + L('M10 3Q-1 13 2 28', '#5aff9a', 2.2, op(0.4))
        + hl('M20 46C26 38 38 31 52 27C42 33 32 40 24 49Z', 0.7);
    }],
    ['telescope', 'Telescope', '#9a7bff', (s) => {
      const brass = s.v(['#fff0a8', '#e0a62a', '#8a5a10']);
      return ol(limb('M50 58L32 90M50 58L68 90M50 58V90', 3.2, '#c9902a')
        + G(R(12, 41, 64, 17, 4, s.v(['#ffffff', '#c9dcf4', '#5f7fae']))
          + R(70, 37, 14, 25, 3.5, brass) + R(4, 44.5, 10, 10, 2, brass)
          + R(28, 39.5, 5, 20, 1.5, brass) + R(52, 39.5, 5, 20, 1.5, brass), rot(-28, 50, 50))
        + C(50, 57, 5.4, s.ball('#e0a62a')))
        + G(E(84.6, 49.5, 2.4, 10, s.glass(CY)) + hl('M16 44H68V46.5H16Z', 0.7) + L('M36 50H50', '#3f62b8', 2.4), rot(-28, 50, 50))
        + spark(82, 14, 4, '#fff8c0') + spark(92, 26, 2.4, '#fff');
    }],
    ['moonbase', 'Moon base', '#4a8cff', (s) => {
      const dome = 'M21 67C21 51 30 41 42 41C54 41 63 51 63 67Z';
      const cl = s.clip(P(dome, '#000'));
      return ol(P('M4 96C10 76 28 66 50 66C72 66 90 76 96 96Z', s.rg([[0, '#e4e6ef'], [0.6, '#a9adc2'], [1, '#5d6180']], 0.42, 0.2, 0.9))
        + limb('M25 71L22 81M79 71L82 81', 2.4, '#9aa5bb')
        + L('M74 57L77 35', OUT, 2.2)
        + R(16, 65, 70, 7.5, 3.75, s.v(['#f4f6fa', '#9aa5bb']))
        + P('M65 67C65 60 69 56 74 56C79 56 83 60 83 67Z', s.v(['#ffffff', '#b9c3d6'])))
        + E(30, 86, 7, 2.2, '#6f7390') + E(64, 88, 9, 2.6, '#6f7390') + E(86, 86, 3.6, 1.3, '#6f7390') + E(48, 79, 4.4, 1.5, '#7f839e')
        + E(78, 33.5, 6.5, 2.4, '#e9edf4', `stroke="${OUT}" stroke-width="1.6" ` + rot(-24, 78, 33.5)) + C(77.4, 31, 1.8, RD) + glow(s, 77.4, 31, 6, RD, 0.8)
        + P(dome, s.rg([[0, '#e6fbff', 0.9], [0.6, '#5fc8ff', 0.75], [1, '#1d5aa8', 0.9]], 0.4, 0.3, 0.8))
        + G(R(39, 52, 6, 15, 0, '#8a5a3a') + C(42, 50, 9, s.ball('#4ad06a')) + C(35.5, 56, 5.4, s.ball('#3abf5a')) + C(48.5, 56, 5.4, s.ball('#3abf5a'))
          + L('M21 57C32 54 52 54 63 57M26 47C34 45 50 45 58 47M42 41V67M32 44C28 52 27 60 28 67M52 44C56 52 57 60 56 67', '#e6fbff', 1.2, op(0.55)), cl)
        + P(dome, 'none', `stroke="${OUT}" stroke-width="2.4"`)
        + R(70, 60, 8, 4, 2, s.glass(CY), `stroke="${OUT}" stroke-width="1.2"`) + L('M20 68.5H82', '#ffd84a', 1.4, op(0.8))
        + hl('M26 58C27 50 31 45 37 43C33 47 30 52 29 59Z', 0.75) + hl('M14 84C18 76 28 70 38 68C30 72 22 77 18 86Z', 0.35);
    }],
    ['atom', 'Quantum core', '#ff4fd8', (s) => {
      const orb = (a, c) => G(E(50, 50, 41, 13.5, 'none', `stroke="${OUT}" stroke-width="7"`) + E(50, 50, 41, 13.5, 'none', `stroke="${c}" stroke-width="3"`), rot(a));
      return orb(0, CY) + orb(60, LM) + orb(-60, YL)
        + glow(s, 50, 50, 24, MG, 0.8)
        + C(50, 50, 12, s.rg([[0, '#ffffff'], [0.35, '#ffc4f2'], [0.8, MG], [1, '#8a1070']], 0.42, 0.38, 0.62), `stroke="${OUT}" stroke-width="2.4"`)
        + C(46.5, 46.5, 3, '#fff')
        + C(91, 50, 3.6, '#fff', `stroke="${OUT}" stroke-width="1.6"`) + C(29.5, 85.5, 3.6, '#fff', `stroke="${OUT}" stroke-width="1.6"`) + C(29.5, 14.5, 3.6, '#fff', `stroke="${OUT}" stroke-width="1.6"`);
    }],
    ['starmap', 'Star map', '#38c8ff', (s) => {
      return G(ol(R(8, 22, 84, 58, 9, s.v(['#d9dff0', '#8e97b8', '#555e80']))
        + R(15, 28, 70, 46, 5, s.rg([[0, '#2a3a8a'], [1, '#0c1030']], 0.5, 0.5, 0.7)))
        + L('M15 39H85M15 51H85M15 63H85M32 28V74M50 28V74M68 28V74', '#5a7cff', 0.7, op(0.45))
        + L('M22 62L33 49L45 55L56 40L70 46L78 34', CY, 1.6)
        + C(22, 62, 2, '#fff') + C(33, 49, 2.4, '#fff') + C(45, 55, 1.8, '#fff') + C(56, 40, 2.6, '#fff') + C(70, 46, 2, '#fff') + C(78, 34, 2.4, '#fff')
        + C(65, 63, 5, s.ball(OR)) + E(65, 63, 9, 2.2, 'none', `stroke="${YL}" stroke-width="1.2" ` + rot(-15, 65, 63))
        + C(56, 40, 6, 'none', `stroke="${MG}" stroke-width="1.6"`) + L('M56 31V35M56 45V49M47 40H51M61 40H65', MG, 1.4)
        + C(88, 40, 1.8, CY) + C(88, 47, 1.8, LM) + C(88, 54, 1.8, RD)
        + hl('M18 30H48C38 31 28 33 18 37Z', 0.18), rot(-10));
    }],
    ['ringed', 'Ringed planet', '#b06bff', (s) => {
      const ringFill = s.h(['#ffe3a0', '#7ff0ff', '#ffd0f4', '#ffe3a0']);
      const pl = s.rg([[0, '#ffd9f0'], [0.45, '#d46bff'], [1, '#5a1e9e']], 0.4, 0.34, 0.72, 0.36, 0.28);
      const ring = P(ering(50, 50, 47, 13, 34, 7.6), ringFill, `fill-rule="evenodd" stroke="${OUT}" stroke-width="2.2"`);
      const plcl = s.clip(C(50, 50, 26, '#000'));
      const front = s.clip(R(0, 50, 100, 50, 0, '#000'));
      return G(ring, rot(-18))
        + C(50, 50, 26, pl, `stroke="${OUT}" stroke-width="2.4"`)
        + G(G(P('M10 40C30 34 70 34 90 40V45C70 40 30 40 10 45ZM10 56C30 50 70 50 90 56V60C70 55 30 55 10 60Z', '#ffffff', op(0.3)), rot(-18)), plcl)
        + G(G(ring, front), rot(-18))
        + hl('M33 38C37 31 44 27 51 26C44 30 39 35 36 42Z', 0.65);
    }],
    ['earth', 'Blue world', '#38a8ff', (s) => {
      const cl = s.clip(C(50, 50, 32, '#000'));
      const land = s.v(['#9dff6a', '#3fbf4a', '#1f7a3a']);
      return glow(s, 50, 50, 44, '#5fc8ff', 0.6)
        + C(50, 50, 32, s.rg([[0, '#9fe6ff'], [0.4, '#2e8cf0'], [1, '#0f2f8a']], 0.38, 0.34, 0.75, 0.34, 0.28))
        + G(P('M22 34C28 24 40 22 44 30C47 36 40 38 38 45C36 52 28 54 24 49C20 44 19 38 22 34Z', land)
          + P('M56 46C62 40 74 42 78 50C82 58 76 66 70 72C64 76 58 72 60 66C61 60 52 54 56 46Z', land)
          + P('M55 18C60 16 66 18 66 22C64 25 58 25 55 22Z', land) + P('M30 66C34 63 40 66 38 71C35 74 30 72 30 66Z', land)
          + L('M14 42C24 38 30 40 36 36M44 58C54 56 60 60 72 56M54 30C62 28 70 30 80 26', '#fff', 3.4, op(0.75))
          + C(50, 50, 32, s.rg([[0, '#000', 0], [0.6, '#000', 0], [1, '#000a30', 0.6]], 0.36, 0.32, 0.8)), cl)
        + C(50, 50, 32, 'none', `stroke="${OUT}" stroke-width="2.4"`)
        + C(50, 50, 33.6, 'none', `stroke="#9fe6ff" stroke-width="1.4" opacity=".6"`)
        + hl('M28 32C32 25 39 21 46 20C39 24 34 29 31 36Z', 0.6);
    }],
    ['lava', 'Lava world', '#ff6a2a', (s) => {
      const cl = s.clip(C(50, 50, 33, '#000'));
      const cracks = 'M14 38L26 43L33 36L44 41L52 32L61 37L72 28L80 30M26 43L29 55L20 64M29 55L41 60L50 53L62 58L73 51L86 55M50 53L52 43L44 41M41 60L39 72L47 82M62 58L64 70L57 82M64 70L78 70L84 64M61 37L66 46L73 51M44 41L40 29L47 18M72 28L74 18';
      return glow(s, 50, 50, 48, '#ff4a1a', 0.8)
        + C(50, 50, 33, s.rg([[0, '#9a4a2e'], [0.45, '#5e2218'], [1, '#22080a']], 0.4, 0.36, 0.72))
        + G(L(cracks, '#ff5a1e', 6.5, op(0.45)) + L(cracks, '#ff9a2e', 3) + L(cracks, '#fff0a0', 1.1)
          + E(36, 50, 4.4, 3, '#ffb02e', `stroke="#ff5a1e" stroke-width="1.2"`) + E(57, 66, 3.4, 2.4, '#ffb02e', `stroke="#ff5a1e" stroke-width="1.2"`) + E(60, 24, 3, 2, '#ffd84a')
          + C(50, 50, 33, 'none', 'stroke="#ff7a2e" stroke-width="5" opacity=".55"'), cl)
        + C(50, 50, 33, 'none', `stroke="${OUT}" stroke-width="2.4"`)
        + hl('M28 36C32 28 39 23 47 21C40 26 35 31 32 39Z', 0.35);
    }],
    ['moon', 'Crescent moon', '#7a6cff', (s) => {
      /* outer circle A, cut by circle B */
      const ax = 47, ay = 50, ra = 40, bx = 69, by = 38, rb = 33;
      const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy), a = (ra * ra - rb * rb + d * d) / (2 * d), h = Math.sqrt(ra * ra - a * a);
      const px = ax + (a * dx) / d, py = ay + (a * dy) / d;
      const p1 = [px + (h * -dy) / d, py + (h * dx) / d], p2 = [px - (h * -dy) / d, py - (h * dx) / d];
      const cres = `M${n2(p1[0])} ${n2(p1[1])}A${ra} ${ra} 0 1 1 ${n2(p2[0])} ${n2(p2[1])}A${rb} ${rb} 0 0 0 ${n2(p1[0])} ${n2(p1[1])}Z`;
      const cl = s.clip(P(cres, '#000'));
      const cr = (x, y, r) => C(x, y, r, '#9c93c0') + C(x + r * 0.18, y + r * 0.22, r * 0.78, '#b9b2d8');
      return P(cres, s.rg([[0, '#fffdf0'], [0.5, '#ece6fa'], [1, '#9c93c0']], 0.3, 0.45, 0.75))
        + G(cr(30, 30, 5) + cr(36, 70, 7) + cr(22, 62, 3.4) + cr(48, 84, 3.4) + cr(40, 18, 2.6) + C(70, 64, 26, '#7a6fb0', op(0.25)), cl)
        + P(cres, 'none', `stroke="${OUT}" stroke-width="2.4"`)
        + L('M17 45Q21 49 25 45', '#4a3f7a', 2) + L('M19 55Q23 58 27 55', '#4a3f7a', 1.6) + E(15, 51, 2.6, 1.6, '#ff9ac8', op(0.65))
        + spark(80, 68, 6, '#fff8c0', `stroke="${OUT}" stroke-width="1.4"`) + spark(68, 86, 3.4, '#fff8c0') + C(86, 84, 1.4, '#fff8c0');
    }],
    ['comet', 'Comet', '#38e4ff', (s) => {
      return P('M58 18C42 36 24 60 6 94C30 76 58 60 82 42Z', s.lu([[0, '#5fd8ff', 0.95], [0.6, '#3a7cff', 0.55], [1, '#5a3cff', 0]], 70, 30, 8, 92))
        + P('M62 24C48 42 34 62 20 88C42 70 62 56 76 38Z', s.lu([[0, '#ffffff', 1], [0.7, '#c9f4ff', 0.5], [1, '#c9f4ff', 0]], 70, 30, 20, 88))
        + glow(s, 70, 30, 26, CY, 0.85)
        + C(70, 30, 14, s.rg([[0, '#ffffff'], [0.5, '#cff6ff'], [1, '#3aa8ff']], 0.38, 0.34, 0.7), `stroke="${OUT}" stroke-width="2.4"`)
        + C(65, 25, 4.2, '#fff') + spark(36, 58, 3.4, '#fff') + spark(24, 78, 2.6, '#fff') + C(48, 52, 1.3, '#fff') + C(30, 84, 1, '#fff');
    }],
    ['blackhole', 'Black hole', '#ff8a2a', (s) => {
      const disk = s.h([[0, '#ff5a1e', 0.2], [0.2, '#ffb02e'], [0.5, '#fff4c8'], [0.8, '#ffb02e'], [1, '#ff5a1e', 0.2]]);
      const front = s.clip(R(0, 50, 100, 50, 0, '#000'));
      const d = P(ering(50, 50, 46, 12, 21, 5), disk, 'fill-rule="evenodd"');
      return glow(s, 50, 50, 46, '#ff8a2a', 0.55)
        + G(d, rot(-12))
        + P('M28 50C28 30 38 22 50 22C62 22 72 30 72 50', 'none', `stroke="#ffd27a" stroke-width="5" opacity=".9" ` + rot(-12))
        + C(50, 50, 18, '#000', `stroke="#fff2c0" stroke-width="2"`)
        + G(G(d, front), rot(-12))
        + C(50, 50, 18, s.rg([[0, '#000'], [0.85, '#000', 0], [1, '#000', 0]], 0.5, 0.5, 0.5))
        + spark(84, 18, 3.4, '#fff') + spark(16, 82, 2.6, '#fff');
    }],
    ['galaxy', 'Spiral galaxy', '#ff6fd0', (s) => {
      const arm = (r0) => {
        const L1 = [], R1 = [];
        for (let i = 0; i <= 40; i++) {
          const t = i / 40, th = r0 + t * 3.9, r = 4 + 42 * t, w = 17 * Math.pow(1 - t, 0.8) + 1;
          L1.push([50 + (r + w / 2) * Math.cos(th), 50 + (r + w / 2) * Math.sin(th)]);
          R1.unshift([50 + (r - w / 2) * Math.cos(th), 50 + (r - w / 2) * Math.sin(th)]);
        }
        return poly(L1.concat(R1));
      };
      const g = s.ru([[0, '#fffbe0'], [0.2, '#ffd0ee'], [0.5, '#ff7ad8'], [0.78, '#a77bff'], [1, '#5a8cff']], 50, 50, 46);
      const rnd = prng(42);
      let dots = '';
      for (let i = 0; i < 22; i++) { const t = rnd(), th = (i % 2 ? Math.PI : 0) + t * 3.9, r = 6 + 40 * t + (rnd() - 0.5) * 5; dots += C(50 + r * Math.cos(th), 50 + r * Math.sin(th), 0.6 + rnd() * 1, '#fff', op(0.9)); }
      return G(C(50, 50, 46, s.ru([[0, '#ff9ae6', 0.55], [0.5, '#a77bff', 0.3], [1, '#a77bff', 0]], 50, 50, 46))
        + P(arm(0), g, `stroke="${OUT}" stroke-width="2"`) + P(arm(Math.PI), g, `stroke="${OUT}" stroke-width="2"`)
        + dots + C(50, 50, 15, s.rg([[0, '#ffffff'], [0.45, '#fff2b0'], [1, '#ffb3e6', 0]], 0.5, 0.5, 0.5)),
        'transform="translate(50 50) rotate(-24) scale(1 .8) translate(-50 -50)"')
        + C(50, 50, 6, '#fff') + spark(88, 14, 3.4, '#fff') + spark(12, 86, 2.6, '#fff');
    }],
    ['cluster', 'Star cluster', '#ffd84a', (s) => {
      const st = (x, y, r, c) => glow(s, x, y, r * 1.5, c, 0.55) + spark(x, y, r, s.rg([[0, '#ffffff'], [0.5, lt(c, 0.4)], [1, c]], 0.5, 0.5, 0.5), `stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"`);
      return st(40, 42, 26, '#ffd84a') + st(74, 26, 14, '#5fe8ff') + st(72, 72, 12, '#ff6fd0') + st(24, 80, 9, '#a4ff4a') + st(18, 18, 7, '#ffffff')
        + C(88, 52, 1.6, '#fff') + C(54, 88, 1.4, '#fff') + C(56, 10, 1.4, '#fff');
    }],
    ['sun', 'Blazing star', '#ffb02e', (s) => {
      let rays = '';
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU, a1 = a - 0.16, a2 = a + 0.16, r1 = 26, r2 = i % 2 ? 37 : 45;
        rays += `M${n2(50 + r1 * Math.cos(a1))} ${n2(50 + r1 * Math.sin(a1))}L${n2(50 + r2 * Math.cos(a))} ${n2(50 + r2 * Math.sin(a))}L${n2(50 + r1 * Math.cos(a2))} ${n2(50 + r1 * Math.sin(a2))}Z`;
      }
      return glow(s, 50, 50, 50, '#ffb02e', 0.7)
        + P(rays, s.ru([[0.5, '#fff3a0'], [0.75, '#ffb02e'], [1, '#ff5a1e']], 50, 50, 45), `stroke="${OUT}" stroke-width="2" stroke-linejoin="round"`)
        + C(50, 50, 28, s.rg([[0, '#fffdf0'], [0.45, '#ffe066'], [0.85, '#ffa02a'], [1, '#e8601a']], 0.42, 0.38, 0.65), `stroke="${OUT}" stroke-width="2.4"`)
        + L('M34 56C40 50 46 60 52 54M50 38C56 34 62 40 66 36M40 68C46 66 52 70 58 66', '#ff8a2a', 1.8, op(0.6))
        + hl('M32 42C35 34 42 28 50 27C43 31 38 36 35 45Z', 0.7);
    }],
    ['asteroid', 'Asteroid', '#8a7bff', (s) => {
      const rock = s.rg([[0, '#d8c4b0'], [0.45, '#9a8270'], [1, '#4a3a34']], 0.36, 0.32, 0.78);
      const cr = (x, y, rx, ry) => E(x, y, rx, ry, '#6a564c') + E(x + rx * 0.15, y + ry * 0.25, rx * 0.75, ry * 0.7, '#8a7262');
      return ol(P(lumpy(14, 22, 7, 8, 0.5, 9), s.rg([[0, '#c9b4a0'], [1, '#5a4a40']], 0.35, 0.3, 0.8)) + P(lumpy(84, 80, 6, 8, 0.5, 5), s.rg([[0, '#c9b4a0'], [1, '#5a4a40']], 0.35, 0.3, 0.8))
        + P(lumpy(50, 52, 36, 11, 0.32, 7, 0.82), rock))
        + cr(38, 42, 8, 6) + cr(62, 60, 10, 7) + cr(60, 36, 4.6, 3.6) + cr(34, 64, 4, 3) + cr(76, 46, 3, 2.4)
        + hl('M26 40C30 32 38 27 46 26C39 30 33 35 29 44Z', 0.45);
    }],
    ['pulsar', 'Pulsar', '#6a8cff', (s) => {
      const beam = (a) => G(P('M50 50L33 6C43 2 57 2 67 6Z', s.v([[0, '#9fe8ff', 0.15], [0.5, '#bff2ff', 0.65], [1, '#ffffff', 0.95]]))
        + P('M50 50L45 7C48 5 52 5 55 7Z', '#fff', op(0.95)), rot(a));
      const loop = (dx) => E(50 + dx, 50, 15, 21, 'none', `stroke="${OUT}" stroke-width="5.4"`) + E(50 + dx, 50, 15, 21, 'none', `stroke="#ff7ad8" stroke-width="2.4"`);
      return glow(s, 50, 50, 38, '#5f8cff', 0.9)
        + loop(-17) + loop(17)
        + beam(0) + beam(180)
        + E(50, 50, 30, 4.5, 'none', `stroke="${OUT}" stroke-width="4.6"`) + E(50, 50, 30, 4.5, 'none', `stroke="#7fe8ff" stroke-width="2"`)
        + glow(s, 50, 50, 21, '#ffffff', 0.95)
        + C(50, 50, 11, s.rg([[0, '#ffffff'], [0.5, '#e0f6ff'], [1, '#5fa8ff']], 0.42, 0.38, 0.62), `stroke="${OUT}" stroke-width="2.2"`)
        + C(47, 47, 2.8, '#fff') + spark(84, 80, 3.4, '#fff') + spark(16, 22, 2.6, '#fff');
    }],
    ['alienplant', 'Alien plant', '#a4ff4a', (s) => {
      const leaf = s.d(['#ff9ae6', '#c03ab0', '#6a1a70']);
      const bulb = (x, y, r) => glow(s, x, y, r * 2.2, '#5fffe8', 0.6) + C(x, y, r, s.ball('#5fffe8'), `stroke="${OUT}" stroke-width="2"`) + C(x - r * 0.35, y - r * 0.35, r * 0.3, '#fff');
      return ol(P('M10 90C14 78 30 74 50 75C70 74 86 78 90 90Z', s.v(['#6a5a90', '#2e2448']))
        + limb('M50 78C50 60 46 44 40 28', 3.6, '#2fd0a0') + limb('M50 78C54 62 64 50 72 38', 3.4, '#2fd0a0') + limb('M48 66C40 60 30 58 22 52', 3, '#2fd0a0')
        + P('M50 74C38 72 24 64 20 70C26 80 40 80 50 76Z', leaf) + P('M51 74C62 70 78 62 82 68C76 79 62 80 51 76Z', leaf)
        + P('M48 60C44 52 46 42 52 40C56 46 54 54 48 60Z', leaf))
        + bulb(39, 25, 7.5) + bulb(73, 35, 6.5) + bulb(21, 50, 5)
        + L('M24 72C32 74 40 75 47 75M54 75C62 74 70 72 78 70', '#ffd0f4', 1.2, op(0.6));
    }],
    ['crystal', 'Crystal geode', '#ff4fd8', (s) => {
      const cr = (x, y, w, h, a, c) => G(ol(P(`M${x - w} ${y}V${y - h}L${x} ${y - h - w * 1.3}L${x + w} ${y - h}V${y}Z`, s.h([[0, lt(c, 0.55)], [0.5, lt(c, 0.2)], [0.5, c], [1, dk(c, 0.35)]])))
        + P(`M${x - w * 0.6} ${y - 4}V${y - h + 2}L${x - w * 0.2} ${y - h - w * 0.6}`, 'none', `stroke="#fff" stroke-width="1.4" opacity=".75" stroke-linecap="round"`), rot(a, x, y));
      return glow(s, 50, 56, 40, MG, 0.45)
        + cr(30, 80, 7, 26, -24, '#b06bff') + cr(70, 80, 7, 30, 22, '#ff6fd0') + cr(42, 80, 8.5, 40, -8, '#ff4fd8') + cr(58, 82, 9, 46, 6, '#d46bff')
        + cr(50, 84, 6, 18, 0, '#5fe8ff')
        + ol(P('M12 86C16 76 30 74 50 76C70 74 84 76 88 86C72 93 28 93 12 86Z', s.v(['#6a5a7a', '#2e2438'])))
        + L('M26 82C34 80 42 80 48 81', '#9a8aa8', 1.4, op(0.7)) + spark(78, 22, 4, '#fff') + spark(22, 36, 3, '#fff');
    }],
  ];

  FM.decks.register({
    id: 'scifi',
    name: 'Star Voyager',
    blurb: 'Rockets, robots, aliens and far-flung worlds.',
    accent: '#5fd8ff',
    faceBg: 'radial-gradient(circle at 50% 40%, #2e2670 0%, #1a1650 45%, #0b0a26 100%)',
    fullBleed: false,
    build() {
      return F.map(([key, label, gc, draw], i) => ({ key, label, svg: build((s) => space(s, gc, i + 1) + draw(s)) }));
    },
  });
})();
