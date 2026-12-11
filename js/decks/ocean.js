/* FlipMatch deck: "Ocean Friends" - cute sea life, all drawn in code (SVG strings). */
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

  const at = (o) => (o ? ' ' + o : '');
  const C = (x, y, r, f, o) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" fill="${f}"${at(o)}/>`;
  const E = (x, y, rx, ry, f, o) => `<ellipse cx="${n2(x)}" cy="${n2(y)}" rx="${n2(rx)}" ry="${n2(ry)}" fill="${f}"${at(o)}/>`;
  const R = (x, y, w, h, r, f, o) => `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}"${r ? ` rx="${n2(r)}"` : ''} fill="${f}"${at(o)}/>`;
  const P = (d, f, o) => `<path d="${d}" fill="${f}"${at(o)}/>`;
  const L = (d, c, w, o) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${at(o)}/>`;
  const G = (b, o) => `<g${at(o)}>${b}</g>`;
  const NS = 'stroke="none"';
  const OUT = '#27405f', OW = 2.4;
  const ol = (b, w) => `<g stroke="${OUT}" stroke-width="${w || OW}" stroke-linejoin="round" stroke-linecap="round">${b}</g>`;
  const hl = (d, o) => `<path d="${d}" fill="#fff" opacity="${o || 0.55}"/>`;
  const rot = (a, x, y) => `transform="rotate(${a} ${x === undefined ? 50 : x} ${y === undefined ? 50 : y})"`;
  const MX = 'transform="matrix(-1 0 0 1 100 0)"';
  const op = (v) => `opacity="${v}"`;
  const so = (w) => `stroke="${OUT}" stroke-width="${w || OW}" stroke-linejoin="round" stroke-linecap="round"`;
  const limb = (d, w, c) => L(d, OUT, w + OW * 2) + L(d, c, w);
  /* big friendly eye, blush, smile */
  const eye = (x, y, r) => C(x, y, r, '#1c2742') + C(x - r * 0.3, y - r * 0.33, r * 0.42, '#fff') + C(x + r * 0.34, y + r * 0.32, r * 0.17, '#fff');
  const blush = (x, y, r) => E(x, y, r || 3.4, (r || 3.4) * 0.6, '#ff7d9c', op(0.55));
  const smile = (x, y, w, c) => L(`M${n2(x - w)} ${n2(y)}Q${n2(x)} ${n2(y + w * 0.85)} ${n2(x + w)} ${n2(y)}`, c || OUT, 1.9);
  function poly(pts) { return 'M' + pts.map((p) => n2(p[0]) + ' ' + n2(p[1])).join('L') + 'Z'; }
  function spark(x, y, r, f, o) {
    const k = r * 0.2;
    return P(`M${n2(x)} ${n2(y - r)}C${n2(x + k)} ${n2(y - k)} ${n2(x + k)} ${n2(y - k)} ${n2(x + r)} ${n2(y)}C${n2(x + k)} ${n2(y + k)} ${n2(x + k)} ${n2(y + k)} ${n2(x)} ${n2(y + r)}C${n2(x - k)} ${n2(y + k)} ${n2(x - k)} ${n2(y + k)} ${n2(x - r)} ${n2(y)}C${n2(x - k)} ${n2(y - k)} ${n2(x - k)} ${n2(y - k)} ${n2(x)} ${n2(y - r)}Z`, f, o);
  }
  /* rounded star */
  function star(cx, cy, ro, ri, n, a0) {
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * TAU, b = a + Math.PI / n, c = a - Math.PI / n;
      const p = [cx + ro * Math.cos(a), cy + ro * Math.sin(a)], q = [cx + ri * Math.cos(b), cy + ri * Math.sin(b)], m = [cx + ri * Math.cos(c), cy + ri * Math.sin(c)];
      const k = 0.18;
      if (!i) d += `M${n2(m[0])} ${n2(m[1])}`;
      d += `L${n2(p[0] + (m[0] - p[0]) * k)} ${n2(p[1] + (m[1] - p[1]) * k)}Q${n2(p[0])} ${n2(p[1])} ${n2(p[0] + (q[0] - p[0]) * k)} ${n2(p[1] + (q[1] - p[1]) * k)}L${n2(q[0])} ${n2(q[1])}`;
    }
    return d + 'Z';
  }
  function bumpy(cx, cy, rx, ry, n, amp) {
    let d = '';
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, am = (a0 + a1) / 2;
      if (!i) d += `M${n2(cx + rx * Math.cos(a0))} ${n2(cy + ry * Math.sin(a0))}`;
      d += `Q${n2(cx + (rx + amp) * Math.cos(am))} ${n2(cy + (ry + amp) * Math.sin(am))} ${n2(cx + rx * Math.cos(a1))} ${n2(cy + ry * Math.sin(a1))}`;
    }
    return d + 'Z';
  }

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
      sh(c) { return s.d([lt(c, 0.4), c, dk(c, 0.22)]); },
      ball(c) { return s.rg([[0, lt(c, 0.62)], [0.42, lt(c, 0.12)], [1, dk(c, 0.2)]], 0.4, 0.34, 0.72, 0.36, 0.28); },
      clip(shape) { const id = 'c' + n++; defs.push(`<clipPath id="${id}">${shape}</clipPath>`); return `clip-path="url(#${id})"`; },
    };
    const body = draw(s);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${defs.length ? '<defs>' + defs.join('') + '</defs>' : ''}${body}</svg>`;
  }
  const bub = (x, y, r) => C(x, y, r, '#ffffff', `fill-opacity=".35" stroke="#5fb8cf" stroke-width="1.1" stroke-opacity=".75"`) + C(x - r * 0.35, y - r * 0.35, r * 0.28, '#fff');
  /* soft light pool behind the subject + a few bubbles */
  function sea(s, bubbles) {
    return C(50, 52, 48, s.ru([[0, '#ffffff', 0.75], [0.6, '#ffffff', 0.3], [1, '#ffffff', 0]], 50, 52, 48)) + (bubbles || []).map((b) => bub(b[0], b[1], b[2])).join('');
  }
  /* union clip helper: several shapes */
  const clipAll = (s, ds) => s.clip(ds.map((d) => P(d, '#000')).join(''));

  /* ---------- the faces: [key, label, bubbles, draw(s)] ---------- */
  const F = [
    ['reef-fish', 'Reef fish', [[12, 20, 3.4], [20, 12, 2]], (s) => {
      const body = 'M20 50C20 34 35 24 53 24C71 24 86 36 88 50C86 64 71 76 53 76C35 76 20 66 20 50Z';
      const fin = s.d(['#ffb36a', '#ff7a1e', '#d8500e']);
      const cl = s.clip(P(body, '#000'));
      return ol(P('M24 50L9 34C7 32 4 34 5 37L9 50L5 63C4 66 7 68 9 66Z', fin)
        + P('M36 28C40 15 56 12 67 26Z', fin) + P('M42 72C44 82 52 86 60 77Z', fin)
        + P(body, s.ball('#ff8a2e')))
        + G(P('M34 22C29 36 29 64 34 78H43C38 64 38 36 43 22Z', '#fff', so(1.8)) + P('M58 22C54 36 54 64 58 78H66C62 64 62 36 66 22Z', '#fff', so(1.8)), cl)
        + P(body, 'none', so())
        + P('M7 36L12 50L7 64', 'none', `stroke="#fff" stroke-width="2.6" stroke-linecap="round"`)
        + P('M52 54C46 58 46 66 54 66C58 62 58 58 52 54Z', '#ff9a4a', so(1.8))
        + eye(75, 43, 6.5) + smile(81, 56, 3.4) + blush(72, 56)
        + hl('M40 30C48 26 58 26 66 28C58 29 48 31 42 34Z', 0.7);
    }],
    ['angelfish', 'Angelfish', [[84, 76, 3.4], [90, 66, 2]], (s) => {
      const body = 'M24 50C24 38 34 30 48 30C60 30 68 40 70 50C68 60 60 70 48 70C34 70 24 62 24 50Z';
      const dor = 'M40 32C46 18 58 8 72 5C68 16 66 28 64 40Z', anal = 'M40 68C46 82 58 92 72 95C68 84 66 72 64 60Z';
      const tail = 'M66 50L84 38C86 37 88 38 88 40V60C88 62 86 63 84 62Z';
      const cl = clipAll(s, [body, dor, anal, tail]);
      const silver = s.rg([[0, '#ffffff'], [0.5, '#e4ecf6'], [1, '#a8bad2']], 0.4, 0.4, 0.7);
      return ol(P(dor, silver) + P(anal, silver) + P(tail, silver) + P(body, silver)
        + L('M44 66L36 90M48 68L44 92', OUT, 1.6))
        + G(R(34, 0, 7, 100, 0, '#2b3250') + R(52, 0, 7, 100, 0, '#2b3250') + R(70, 0, 6, 100, 0, '#2b3250')
          + P('M24 38C30 32 40 30 46 32L42 50C34 50 28 48 24 46Z', '#ffb84a', op(0.95)), cl)
        + P(dor, 'none', so()) + P(anal, 'none', so()) + P(tail, 'none', so()) + P(body, 'none', so())
        + C(33, 46, 7, '#fff', so(1.4)) + eye(33, 46, 5) + smile(25.5, 55, 2.4) + blush(36, 57, 2.8)
        + hl('M46 33C54 32 62 36 66 42C60 38 54 36 48 36Z', 0.8);
    }],
    ['pufferfish', 'Pufferfish', [[16, 16, 3.4], [86, 84, 2.6]], (s) => {
      let spikes = '';
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU, a1 = a - 0.13, a2 = a + 0.13;
        spikes += `M${n2(50 + 27 * Math.cos(a1))} ${n2(53 + 27 * Math.sin(a1))}L${n2(50 + 37 * Math.cos(a))} ${n2(53 + 37 * Math.sin(a))}L${n2(50 + 27 * Math.cos(a2))} ${n2(53 + 27 * Math.sin(a2))}Z`;
      }
      const cl = s.clip(C(50, 53, 29, '#000'));
      return ol(P('M74 32L86 22C88 20 91 22 90 25L84 36Z', '#ffc23a')
        + P(spikes, '#f0b23a', 'stroke-width="1.8"')
        + P('M22 58C13 54 9 60 13 66C17 69 22 65 24 62Z', '#ffc23a') + P('M78 58C87 54 91 60 87 66C83 69 78 65 76 62Z', '#ffc23a')
        + C(50, 53, 29, s.ball('#ffd23a')))
        + G(E(50, 70, 22, 14, '#fff6d6') + C(40, 32, 2.2, '#c98a2a') + C(56, 28, 1.8, '#c98a2a') + C(64, 36, 2, '#c98a2a') + C(32, 40, 1.6, '#c98a2a'), cl)
        + C(50, 53, 29, 'none', so())
        + eye(40, 49, 6.2) + eye(60, 49, 6.2) + C(50, 63, 3.6, '#ff6d7d', so(1.8)) + blush(31, 60) + blush(69, 60)
        + hl('M30 40C33 32 40 27 48 26C41 30 36 35 33 43Z', 0.7);
    }],
    ['parrotfish', 'Parrotfish', [[86, 18, 3], [92, 30, 1.8]], (s) => {
      const body = 'M16 52C16 38 30 28 50 28C68 28 80 38 84 50C80 62 68 72 50 72C30 72 16 64 16 52Z';
      const pink = s.d(['#ffc4d8', '#ff7aa8', '#d84a80']);
      const cl = s.clip(P(body, '#000'));
      let sc = '';
      for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const x = 44 + c * 8 + (r % 2) * 4, y = 40 + r * 9; sc += `M${x - 4} ${y}Q${x} ${y + 5} ${x + 4} ${y}`; }
      return ol(P('M80 50L94 36C96 34 98 36 97 39L93 50L97 61C98 64 96 66 94 64Z', pink)
        + P('M28 32C38 20 62 20 76 32Z', pink) + P('M40 70C44 80 56 82 62 70Z', pink)
        + P(body, s.ball('#36c9b0')))
        + G(L(sc, '#9ff0e0', 1.6, op(0.8)) + P('M14 40C24 42 30 48 30 60C24 64 18 64 14 62Z', '#ff9ac0', op(0.85)) + L('M34 34C36 42 36 52 32 62', '#ff9ac0', 2.4, op(0.8)), cl)
        + P(body, 'none', so())
        + P('M18 49C12 49 9 53 12 57C15 60 19 58 21 55Z', '#f6f4ea', so(1.8)) + L('M12 53H19', OUT, 1.2)
        + P('M50 56C44 60 46 68 54 66C56 62 54 58 50 56Z', '#ff8ab4', so(1.8))
        + eye(30, 45, 6) + blush(33, 57) + hl('M36 32C46 29 58 29 68 32C58 33 46 34 38 36Z', 0.7);
    }],
    ['swordfish', 'Sailfish', [[86, 80, 3], [92, 70, 1.8]], (s) => {
      const sail = 'M24 42C24 24 32 9 43 5C52 11 61 22 67 38Z';
      const cl = s.clip(P(sail, '#000'));
      return G(ol(P('M72 45L98 41L72 51Z', s.v(['#ffffff', '#b9c6d8']))
        + P('M22 49L6 28C5 26 8 24 10 26L27 44Z', '#2a4a9a') + P('M22 51L6 72C5 74 8 76 10 74L27 56Z', '#2a4a9a')
        + P(sail, s.v(['#5a8af0', '#2f5ad0'])))
        + G(L('M32 40L34 14M40 38L42 10M48 38L49 12M56 38L55 18M62 38L60 28', '#a8c8ff', 1.3, op(0.8))
          + C(34, 28, 2.4, '#1e3a8a') + C(44, 22, 2.6, '#1e3a8a') + C(52, 30, 2.2, '#1e3a8a') + C(40, 34, 1.8, '#1e3a8a') + C(48, 14, 1.8, '#1e3a8a'), cl)
        + P(sail, 'none', so())
        + ol(P('M16 50C20 39 38 34 58 36C68 37 75 42 77 48C75 54 68 59 58 60C38 63 22 60 16 50Z', s.v(['#2a4a9a', '#5a86d0', '#eef4fc']))
          + P('M52 57C50 65 44 70 37 72C41 66 43 61 45 57Z', '#2f5ad0'))
        + eye(64, 45, 4.8) + smile(71, 52, 2.4) + blush(61, 53, 2.6)
        + hl('M26 42C36 38 48 37 60 38C48 40 36 42 28 45Z', 0.6) + L('M24 54C36 57 50 57 66 54', '#fff', 1.4, op(0.6)),
        rot(-8, 52, 50));
    }],
    ['anglerfish', 'Anglerfish', [[14, 86, 3], [22, 92, 1.8]], (s) => {
      let teeth = '';
      for (let i = 0; i < 5; i++) { const x = 56 + i * 6; teeth += `M${x} ${60 - i * 1.6}l2.4 5l2.4 -5.6Z`; }
      return glow(s, 84, 16, 16, '#fff48a', 0.9)
        + ol(L('M60 26C62 12 74 6 83 14', OUT, 5.4) + L('M60 26C62 12 74 6 83 14', '#6a4a8a', 2.4)
          + P('M22 54L7 41C6 40 4 41 4 43V65C4 67 6 68 7 67Z', '#6a4a8a')
          + P('M18 54C18 34 34 22 54 22C74 22 88 36 88 54C88 72 72 84 52 84C32 84 18 72 18 54Z', s.ball('#7a52a0'))
          + P('M48 58C58 58 74 54 88 48C88 64 78 76 62 77C54 77 48 70 48 58Z', '#2a0f36'))
        + P(teeth, '#fff') + P('M60 74l2-4l2 4ZM68 72l2-4l2 4ZM76 69l2-4l2 4Z', '#fff')
        + C(84, 16, 5.4, s.ball('#fff48a'), so(2)) + C(82.6, 14.6, 1.6, '#fff')
        + eye(54, 40, 7) + C(28, 40, 2, '#b49ad0') + C(36, 30, 2.6, '#b49ad0') + C(32, 66, 2.2, '#b49ad0')
        + P('M38 58C34 64 36 70 42 70C44 66 42 62 38 58Z', '#9a74c0', so(1.8)) + blush(44, 50, 3)
        + hl('M30 32C36 27 44 25 50 25C44 28 38 31 33 36Z', 0.5);
    }],
    ['wave', 'Big wave', [[86, 14, 3], [92, 24, 1.8]], (s) => {
      const body = 'M92 86C92 56 84 28 60 17C44 10 25 15 18 29C14 38 21 47 30 44C36 42 36 35 42 35C52 35 58 45 56 57C54 70 43 80 22 86Z';
      const cl = s.clip(P(body, '#000'));
      return ol(P('M6 84C14 79 22 88 30 83S46 78 54 83S70 88 78 83S90 79 94 84V90C94 93 92 95 89 95H11C8 95 6 93 6 90Z', s.v(['#5ccbe6', '#2186bc']))
        + P(body, s.v(['#7ee6f4', '#2fb0dc', '#1a6aaa'])))
        + G(L('M66 24C82 34 88 54 88 80M74 36C82 48 82 64 80 82M48 44C52 52 50 62 44 70', '#c8f6ff', 2.2, op(0.55))
          + P('M56 57C54 70 43 80 22 86H40C52 80 60 70 60 58Z', '#0f4f86', op(0.25)), cl)
        + P(body, 'none', so())
        + P('M72 22C54 6 26 10 17 27C13 37 20 46 30 44C24 40 22 33 27 28C31 34 39 33 40 27C45 32 52 30 53 24C58 29 66 28 72 22Z', s.v(['#ffffff', '#dff6ff']), so(1.8))
        + C(12, 20, 2.6, '#fff', so(1.4)) + C(20, 12, 1.9, '#fff', so(1.2)) + C(9, 31, 1.6, '#fff', so(1.1))
        + L('M12 89C18 87 24 89 30 87M58 89C64 87 70 89 76 87', '#e6f8ff', 1.4, op(0.8))
        + spark(76, 46, 3.6, '#fff', op(0.85)) + hl('M70 22C80 28 86 38 88 50C84 40 78 32 70 26Z', 0.6);
    }],
    ['betta', 'Betta fish', [[12, 84, 3], [18, 92, 1.8]], (s) => {
      const fin = s.lg([[0, '#4a6cf0'], [0.6, '#a05af0'], [1, '#ff5ab0']], 0, 0.5, 1, 0.5);
      const finD = s.lg([[0, '#4a6cf0'], [0.6, '#a05af0'], [1, '#ff5ab0']], 0, 0, 0.6, 1);
      return ol(P('M50 50C58 28 78 14 94 20C88 30 96 40 90 50C96 60 88 70 94 82C78 88 58 72 50 50Z', fin)
        + P('M32 38C36 20 54 12 66 24C60 28 52 32 46 40Z', finD)
        + P('M32 60C34 76 48 92 66 86C58 76 52 66 48 58Z', finD)
        + P('M16 50C16 42 25 36 36 36C47 36 56 42 58 50C56 58 47 64 36 64C25 64 16 58 16 50Z', s.ball('#4f72f2')))
        + L('M60 46C70 38 80 30 90 26M62 50C74 48 84 48 92 50M60 54C70 62 80 70 90 76', '#d9c8ff', 1.4, op(0.75))
        + L('M38 30C44 24 52 20 58 22M40 68C44 76 50 82 58 84', '#d9c8ff', 1.3, op(0.7))
        + P('M38 56C34 62 34 68 40 68C42 64 42 60 38 56Z', '#ff7ac0', so(1.6))
        + eye(27, 47, 5.2) + smile(19, 54, 2.2) + blush(29, 56, 2.6) + hl('M26 39C32 37 40 37 46 39C40 40 33 41 28 43Z', 0.7);
    }],
    ['lionfish', 'Lionfish', [[86, 86, 3], [92, 78, 1.8]], (s) => {
      const body = 'M14 56C14 46 26 40 40 40C58 40 72 46 80 56C72 66 58 72 40 72C26 72 14 66 14 56Z';
      const tail = 'M78 56L92 46C94 45 95 46 95 48V64C95 66 94 67 92 66Z';
      const fan = 'M40 64C30 72 26 84 30 93C40 94 56 88 70 78C58 75 48 70 40 64Z';
      const stripe = s.v([[0, '#d8283e'], [0.2, '#d8283e'], [0.2, '#fff4ee'], [0.4, '#fff4ee'], [0.4, '#d8283e'], [0.6, '#d8283e'], [0.6, '#fff4ee'], [0.8, '#fff4ee'], [0.8, '#d8283e'], [1, '#d8283e']]);
      let spk = '';
      for (let i = 0; i < 7; i++) {
        const x = 30 + i * 7, tip = [x + 4 + i * 0.6, 6 + i * 2.6 + (i > 4 ? (i - 4) * 5 : 0)];
        spk += P(`M${x - 3.8} 47L${n2(tip[0])} ${n2(tip[1])}L${x + 3.8} 44Z`, stripe, so(1.3));
      }
      const cb = clipAll(s, [body, tail]), cf = s.clip(P(fan, '#000'));
      let st = '';
      for (let x = 24; x < 100; x += 10) st += R(x, 0, 5, 100, 0, '#d8283e');
      return P('M27 46C33 26 50 10 62 13C68 22 74 36 76 48Z', '#ffb8c0', op(0.7)) + spk
        + ol(P(tail, '#fff0ea') + P(body, s.ball('#fff0ea')))
        + G(st, cb) + P(tail, 'none', so()) + P(body, 'none', so())
        + ol(P(fan, '#ffe2dc'))
        + G(L('M40 64L32 92M40 64L42 94M40 64L52 90M40 64L62 84M40 64L70 78', '#d8283e', 3, op(0.9)), cf) + P(fan, 'none', so())
        + C(25, 52, 6.6, '#fff', so(1.4)) + eye(25, 52, 4.9) + smile(16, 61, 2.2) + blush(28, 62, 2.6)
        + hl('M30 43C38 41 50 41 58 43C50 44 40 45 32 47Z', 0.7);
    }],
    ['moray-eel', 'Moray eel', [[86, 52, 3], [92, 42, 1.8]], (s) => {
      return ol(P('M6 94C6 82 16 76 30 76C40 76 46 82 48 94Z', s.v(['#b8b0a0', '#7a7266']))
        + E(26, 86, 10, 6, '#3a3430'))
        + limb('M26 86C24 72 30 62 40 56C50 50 50 40 44 32C40 26 44 18 52 16', 13, '#5fa83a')
        + L('M26 86C24 72 30 62 40 56C50 50 50 40 44 32C40 26 44 18 52 16', '#8fd860', 4, op(0.7) + ' transform="translate(-2.4 -1)"')
        + ol(P('M46 12C54 6 72 6 82 14C88 19 88 26 82 29C76 32 66 30 58 28C52 30 46 28 44 24C42 20 42 16 46 12Z', s.ball('#6cb846'))
          + P('M64 27C70 26 78 25 84 22C84 30 76 34 68 33Z', '#a83a4a', 'stroke-width="1.8"'))
        + P('M70 27.5l1.4 2.6l1.4-2.8ZM75 26.8l1.4 2.6l1.4-2.8ZM80 25.6l1.2 2.4l1.2-2.6Z', '#fff')
        + C(36, 64, 2, '#e8f070') + C(44, 52, 2.4, '#e8f070') + C(42, 38, 2, '#e8f070') + C(30, 76, 2, '#e8f070') + C(56, 14, 1.6, '#e8f070')
        + eye(64, 16, 5) + blush(58, 23, 2.6) + hl('M52 10C58 8 66 8 72 10C66 11 58 12 54 14Z', 0.7);
    }],
    ['shark', 'Friendly shark', [[12, 82, 3], [20, 90, 1.8]], (s) => {
      const body = 'M18 50C24 38 44 30 62 31C78 32 90 40 94 50C90 58 80 64 64 66C44 68 26 62 18 50Z';
      const cl = s.clip(P(body, '#000'));
      const fin = s.v(['#b4c0cc', '#76869a']);
      return ol(P('M22 50L7 29C6 27 9 25 11 27L26 44Z', fin) + P('M22 52L9 70C8 72 11 74 13 72L26 56Z', fin)
        + P('M42 33L50 13C51 11 54 11 54 14L59 32Z', fin)
        + P(body, s.v(['#c8d2de', '#94a2b4', '#6e7e92'])))
        + G(P('M18 52C34 62 64 66 96 52V80H18Z', '#f6f9fc'), cl) + P(body, 'none', so())
        + ol(P('M50 60L42 77C41 79 44 80 46 79L60 63Z', fin))
        + P('M70 55C76 60 84 60 91 54C88 62 80 64 72 60Z', '#fff', so(1.6)) + L('M73 58L74 60.5M77 59.4L78 62M81 59.6L82 62.2M85 58.8L86 61', OUT, 0.9)
        + L('M64 44C63 48 63 52 64 56M68 44C67 48 67 52 68 56', OUT, 1.4, op(0.55))
        + eye(78, 44, 4.8) + blush(74, 52, 2.6) + hl('M34 38C44 34 56 33 66 34C56 36 46 38 38 41Z', 0.7);
    }],
    ['hammerhead', 'Hammerhead', [[14, 84, 3], [86, 86, 2.2]], (s) => {
      const sk = s.h(['#5f9a96', '#9ccfc8', '#5f9a96']);
      return ol(P('M46 80L41 94C45 92 50 90 50 90C50 90 55 92 59 94L54 80Z', sk)
        + P('M43 46L22 60C20 62 21 65 24 65L45 57Z', sk) + G(P('M43 46L22 60C20 62 21 65 24 65L45 57Z', sk), MX)
        + P('M44 28C39 40 39 60 44 74L50 88L56 74C61 60 61 40 56 28Z', sk)
        + P('M14 22C14 15 28 13 50 15C72 13 86 15 86 22C86 29 72 29 60 29C56 31 54 33 54 37H46C46 33 44 31 40 29C28 29 14 29 14 22Z', s.v(['#a8dcd4', '#6aa8a2'])))
        + L('M50 40V70', '#cfeee8', 2, op(0.7)) + P('M50 44L47 54H53Z', '#4f8a86')
        + C(16.5, 22, 4.6, '#fff', so(1.4)) + C(83.5, 22, 4.6, '#fff', so(1.4)) + eye(16.5, 22, 3.4) + eye(83.5, 22, 3.4)
        + smile(50, 24, 4.4) + blush(40, 22, 2.6) + blush(60, 22, 2.6) + hl('M24 17C34 16 44 16 50 17C42 18 32 19 26 20Z', 0.7);
    }],
    ['manta-ray', 'Manta ray', [[14, 82, 3], [86, 16, 2.4]], (s) => {
      return ol(limb('M50 72C50 82 54 90 60 95', 2.2, '#2a4a8a')
        + P('M42 28C40 19 37 15 33 15C33 22 35 28 39 31Z', '#3a5aa0') + P('M58 28C60 19 63 15 67 15C67 22 65 28 61 31Z', '#3a5aa0')
        + P('M50 26C60 26 70 34 95 45C86 53 70 57 60 67C56 71 54 75 50 77C46 75 44 71 40 67C30 57 14 53 5 45C30 34 40 26 50 26Z', s.v(['#4a72c0', '#2a4a8a', '#1e3570'])))
        + P('M28 42C34 40 41 42 43 48C37 50 31 48 28 42Z', '#dce8f8', op(0.95)) + P('M72 42C66 40 59 42 57 48C63 50 69 48 72 42Z', '#dce8f8', op(0.95))
        + L('M14 46C26 44 36 42 44 40M86 46C74 44 64 42 56 40', '#7fa8e8', 1.4, op(0.7))
        + eye(40, 33, 3.6) + eye(60, 33, 3.6) + smile(50, 36, 4) + blush(36, 39, 2.4) + blush(64, 39, 2.4)
        + hl('M40 30C46 28 54 28 60 30C54 31 46 31 40 32Z', 0.6);
    }],
    ['stingray', 'Stingray', [[86, 16, 3], [14, 14, 2.2]], (s) => {
      const cl = s.clip(P('M50 16C71 16 87 31 87 49C87 66 71 76 50 76C29 76 13 66 13 49C13 31 29 16 50 16Z', '#000'));
      return ol(limb('M50 74C52 84 60 90 72 94', 3, '#a88ad8')
        + P('M78 93L86 95L80 89Z', '#a88ad8', 'stroke-width="1.6"')
        + E(40, 76, 6, 4, '#a88ad8') + E(60, 76, 6, 4, '#a88ad8')
        + P('M50 16C71 16 87 31 87 49C87 66 71 76 50 76C29 76 13 66 13 49C13 31 29 16 50 16Z', s.ball('#b89ae6')))
        + G(C(28, 52, 3.4, '#4ad8e8', so(1.2)) + C(72, 52, 3.4, '#4ad8e8', so(1.2)) + C(36, 64, 2.6, '#4ad8e8', so(1.2)) + C(64, 64, 2.6, '#4ad8e8', so(1.2))
          + C(50, 62, 3, '#4ad8e8', so(1.2)) + C(24, 38, 2.2, '#4ad8e8', so(1.2)) + C(76, 38, 2.2, '#4ad8e8', so(1.2)) + C(50, 48, 2, '#4ad8e8', so(1.2)), cl)
        + eye(41, 33, 4.4) + eye(59, 33, 4.4) + smile(50, 40, 3.4) + blush(34, 41, 2.6) + blush(66, 41, 2.6)
        + hl('M28 28C34 22 42 19 50 19C42 22 36 25 31 31Z', 0.7);
    }],
    ['seahorse', 'Seahorse', [[20, 72, 3.4], [26, 84, 2]], (s) => {
      const gold = s.ball('#ffc23a');
      return ol(limb('M59 70C55 81 60 90 69 90C75 90 78 84 74 80C71 77 66 79 67 83', 8.4, '#f5b42c')
        + P('M70 46C77 43 83 47 81 54C79 57 75 57 72 54Z', '#ffe08a', 'stroke-width="2"')
        + P('M50 24C64 26 74 38 72 50C70 60 63 66 59 74C49 70 42 60 42 49C42 38 44 30 50 24Z', gold)
        + P('M43 22C43 12 52 7 59 9C66 11 69 19 66 26L62 31C58 27 55 26 51 27L35 32C30 33 28 30 30 27L41 23Z', gold)
        + P('M48 10L50 3L53 8L57 4L58 11Z', '#ffd25a', 'stroke-width="1.8"'))
        + L('M47 40H63M46 47H66M47 54H65M50 61H62', '#d8901a', 1.5, op(0.7))
        + E(58, 50, 7, 12, '#fff3c0', op(0.5))
        + eye(55, 18, 5) + blush(57, 26, 2.6) + C(31.5, 29.5, 1.1, OUT)
        + hl('M48 30C53 30 58 33 61 38C56 36 51 35 47 36Z', 0.7);
    }],
    ['whale', 'Blue whale', [[50, 18, 2.4], [40, 12, 1.6]], (s) => {
      const body = 'M18 58C18 41 34 31 56 31C76 31 91 43 91 58C91 72 77 81 56 81C36 81 18 75 18 58Z';
      const cl = s.clip(P(body, '#000'));
      return L('M64 30C64 22 60 17 53 14M64 30C64 22 68 17 75 14M64 30V12', '#5fc0e8', 3.2) + C(53, 13, 2, '#8fd8f0') + C(75, 13, 2, '#8fd8f0') + C(64, 10, 2.2, '#8fd8f0')
        + ol(P('M26 60C15 56 8 47 8 37C14 39 18 43 20 47C18 39 22 31 28 29C31 37 31 48 29 56Z', s.v(['#5a9cf0', '#2f62c8']))
          + P(body, s.ball('#3f7ee0')))
        + G(P('M26 66C44 74 70 76 92 62V84H26Z', '#dff0ff') + L('M38 72L40 76M48 74L49 78M58 75L58 79M68 74L67 78M78 71L76 75', '#9cc4ec', 1.4), cl)
        + P(body, 'none', so())
        + ol(P('M52 70C52 79 46 85 40 86C42 80 44 75 46 70Z', '#3268cc'))
        + eye(74, 54, 5.2) + smile(82, 64, 3.6) + blush(70, 63) + hl('M34 40C42 35 52 33 62 33C52 36 42 39 37 44Z', 0.6);
    }],
    ['dolphin', 'Dolphin', [[18, 22, 3], [26, 14, 1.8]], (s) => {
      const body = 'M15 78C19 55 37 33 62 24C71 21 79 21 84 25L94 25C93 30 89 32 85 32C81 43 73 52 62 57C46 63 33 72 25 86Z';
      const cl = s.clip(P(body, '#000'));
      return ol(P('M20 82L6 80C4 80 4 83 6 84L16 88L14 95C14 97 17 97 18 95L27 86Z', '#4aa8d8')
        + P('M43 35C44 26 48 20 54 17C52 23 52 28 54 31Z', '#3a98cc')
        + P(body, s.v(['#7fd0f4', '#46a8dc', '#2f86c0'])))
        + G(P('M87 30C80 44 70 54 58 60C44 66 32 76 24 90L40 92C50 74 70 64 92 40Z', '#eaf8ff'), cl) + P(body, 'none', so())
        + ol(P('M57 53C56 62 51 67 44 69C46 62 49 58 51 55Z', '#3a98cc'))
        + eye(76, 30, 4) + L('M85 32C88 33 90 33 92 32', OUT, 1.4) + blush(76, 37, 2.6)
        + hl('M36 46C43 37 52 31 61 27C54 33 46 40 40 49Z', 0.6);
    }],
    ['orca', 'Orca', [[86, 20, 3], [92, 30, 1.8]], (s) => {
      const body = 'M10 54C10 42 24 32 46 32C68 32 82 40 88 50C84 58 70 64 52 66C30 68 12 64 10 54Z';
      const cl = s.clip(P(body, '#000'));
      const blk = s.v(['#4a5470', '#232a3e']);
      return ol(P('M84 48L96 40C98 39 98 42 97 44L92 52L97 60C98 62 96 64 94 62L84 56Z', blk)
        + P('M50 34L55 11C56 9 59 9 60 12L62 34Z', blk)
        + P(body, blk))
        + G(P('M6 58C24 62 52 64 84 54V74H6Z', '#fbfdff') + E(33, 42, 8, 3.6, '#fbfdff', rot(-10, 33, 42)) + P('M62 36C68 38 72 42 74 46C68 44 62 42 58 40Z', '#9aa6c0', op(0.8)), cl)
        + P(body, 'none', so())
        + ol(P('M34 60C32 70 26 76 20 78C22 72 26 66 28 60Z', blk))
        + eye(22, 47, 3.6) + smile(14, 57, 2.6, '#fff') + blush(25, 54, 2.4) + hl('M20 38C28 34 38 33 46 34C38 35 30 37 24 40Z', 0.35);
    }],
    ['narwhal', 'Narwhal', [[84, 20, 3], [90, 30, 1.8]], (s) => {
      const body = 'M12 58C12 44 30 35 52 35C70 35 84 45 86 57C86 69 72 77 52 77C32 77 12 71 12 58Z';
      const cl = s.clip(P(body, '#000'));
      return G(ol(P('M70 40L95 9C96 8 97 9 97 10L75 44Z', s.h(['#fffbea', '#e8dcc0']), 'stroke-width="2"')
        + P('M16 58L4 48C3 47 1 49 2 51L8 60L2 69C1 71 3 72 4 71L16 62Z', '#7a8abc')
        + P(body, s.ball('#8c9cd0')))
        + L('M76 39L80 38M80 34L84 33M84 29L88 28M88 24L91 23', '#c9b88a', 1.2)
        + G(P('M14 62C30 70 58 74 88 60V82H14Z', '#eef2fc') + C(40, 44, 2.8, '#5e6ea8') + C(50, 40, 2.2, '#5e6ea8') + C(30, 50, 2.4, '#5e6ea8') + C(58, 46, 1.8, '#5e6ea8') + C(22, 56, 1.8, '#5e6ea8'), cl)
        + P(body, 'none', so())
        + ol(P('M52 68C52 76 46 82 40 83C42 77 44 73 46 68Z', '#7a8abc'))
        + eye(70, 53, 4.6) + smile(78, 62, 3) + blush(66, 61) + hl('M28 42C36 38 46 37 56 37C46 40 36 42 31 46Z', 0.6), MX);
    }],
    ['beluga', 'Beluga', [[16, 24, 3], [24, 16, 1.8]], (s) => {
      return G(ol(P('M16 62L4 54C3 53 1 55 2 57L7 64L2 71C1 73 3 74 4 73L16 66Z', '#cfdeef')
        + P('M10 62C14 48 32 41 50 41C56 31 68 27 79 31C90 35 95 47 91 57C87 67 73 73 54 73C34 73 16 71 10 62Z', s.rg([[0, '#ffffff'], [0.55, '#eef5fc'], [1, '#a8c0dc']], 0.6, 0.35, 0.75))
        + P('M52 66C52 74 46 80 40 81C42 75 44 71 46 66Z', '#dbe8f6'))
        + eye(78, 47, 4.6) + L('M80 58C84 61 89 59 91 55', OUT, 1.9) + blush(75, 56) + blush(88, 52, 2.4)
        + hl('M62 34C68 31 76 31 82 33C76 34 68 36 64 38Z', 0.9) + L('M20 66C34 70 54 71 74 68', '#c0d4ea', 1.6, op(0.8)), rot(-20, 50, 52));
    }],
    ['manatee', 'Manatee', [[16, 22, 3], [84, 80, 2.4]], (s) => {
      const sk = s.ball('#a2b09a');
      return ol(P('M50 74C60 76 68 84 66 92H34C32 84 40 76 50 74Z', '#8a9a84')
        + P('M50 12C65 12 73 25 73 40C73 56 81 66 77 79C73 87 63 90 50 90C37 90 27 87 23 79C19 66 27 56 27 40C27 25 35 12 50 12Z', sk)
        + E(22, 58, 6, 11, '#90a088', rot(30, 22, 58)) + E(78, 58, 6, 11, '#90a088', rot(-30, 78, 58)))
        + E(50, 68, 15, 14, '#cfd8c6', op(0.85))
        + E(50, 36, 13, 9.4, '#d0d8c8', so(1.8)) + C(45, 33.5, 1.3, OUT) + C(55, 33.5, 1.3, OUT)
        + C(42, 38, 0.9, '#6a7866') + C(46, 40, 0.9, '#6a7866') + C(54, 40, 0.9, '#6a7866') + C(58, 38, 0.9, '#6a7866')
        + eye(40, 24, 3.6) + eye(60, 24, 3.6) + smile(50, 41, 3.4) + blush(34, 33, 3) + blush(66, 33, 3)
        + hl('M33 22C36 16 42 13 48 13C42 16 38 20 36 26Z', 0.6);
    }],
    ['sea-otter', 'Sea otter', [[16, 18, 3], [84, 22, 2.2]], (s) => {
      const fur = s.ball('#a8744e');
      return E(50, 72, 46, 8, '#7fd0e4', op(0.5)) + L('M8 72C16 68 24 76 32 72S48 68 56 72S72 76 80 72S90 70 94 72', '#5fb8d8', 1.8, op(0.8))
        + ol(P('M82 62L95 57C97 56 98 59 96 61L86 68Z', '#8a5a3a')
          + P('M16 60C16 49 28 44 46 44H64C77 44 87 50 87 58C87 66 77 70 62 70H34C22 70 16 66 16 60Z', fur)
          + E(80, 44, 4.4, 6, '#8a5a3a', rot(20, 80, 44)) + E(87, 47, 4.4, 6, '#8a5a3a', rot(30, 87, 47))
          + C(14, 34, 3.6, '#8a5a3a') + C(36, 32, 3.6, '#8a5a3a')
          + C(25, 44, 15, fur))
        + E(25, 49, 10, 7.6, '#f4e2cc') + E(58, 56, 18, 6, '#e8c8a8')
        + ol(P('M48 48C46 40 52 34 58 36C64 34 70 40 68 48Z', s.v(['#ffd0dc', '#ff8aa8']), 'stroke-width="2"')
          + E(48, 50, 4.4, 3.4, '#8a5a3a') + E(68, 50, 4.4, 3.4, '#8a5a3a'))
        + L('M58 37V47M53 38L54 47M63 38L62 47', '#ff7a9a', 1, op(0.8))
        + eye(19, 42, 3.4) + eye(31, 42, 3.4) + E(25, 48, 2.6, 1.8, OUT) + smile(25, 51.5, 2.2) + blush(16, 49, 2.4) + blush(34, 49, 2.4)
        + hl('M16 36C18 31 22 29 27 29C22 31 19 34 18 38Z', 0.6);
    }],
    ['seal', 'Harbor seal', [[84, 16, 3], [90, 26, 1.8]], (s) => {
      const body = 'M86 76C86 62 74 54 60 54C52 54 46 48 44 38C42 27 34 22 26 24C17 26 13 34 15 43C17 53 25 61 33 67C41 73 52 78 64 78C76 78 86 80 86 76Z';
      const cl = s.clip(P(body, '#000'));
      return E(54, 82, 40, 6, '#bfe4ea', op(0.8))
        + ol(P('M84 72L95 63C97 62 98 65 97 67L88 79Z', '#8a96ac')
          + P(body, s.ball('#a8b4c8')))
        + G(C(56, 62, 2.4, '#7a86a0') + C(66, 58, 1.8, '#7a86a0') + C(72, 68, 2.6, '#7a86a0') + C(48, 70, 1.8, '#7a86a0') + C(40, 52, 2, '#7a86a0')
          + P('M20 50C30 64 46 74 66 78V90H20Z', '#e6ecf4', op(0.9)), cl)
        + P(body, 'none', so())
        + ol(P('M42 66C40 72 36 76 30 78C32 72 34 68 38 64Z', '#8a96ac'))
        + eye(23, 34, 4.4) + eye(36, 33, 4.4) + P('M27 40.5C28 39.5 31 39.5 32 40.5C31 42.5 28 42.5 27 40.5Z', OUT) + smile(29.5, 44.5, 2.4)
        + C(23, 42, 0.8, '#6a7690') + C(36, 41.5, 0.8, '#6a7690') + blush(19, 42, 2.4) + blush(40, 41, 2.4)
        + hl('M20 28C24 25 28 24 32 25C28 27 24 29 22 32Z', 0.7);
    }],
    ['walrus', 'Walrus', [[14, 18, 3], [86, 18, 2.4]], (s) => {
      return ol(P('M20 74C10 78 8 86 12 89C18 90 25 86 28 80Z', '#b87a66') + G(P('M20 74C10 78 8 86 12 89C18 90 25 86 28 80Z', '#b87a66'), MX)
        + P('M50 16C71 16 85 31 86 52C88 74 73 89 50 89C27 89 12 74 14 52C15 31 29 16 50 16Z', s.ball('#d89c84'))
        + P('M41 62L38 88C38 91 43 91 43 88L46 63Z', s.h(['#fffdf2', '#e6dcc0']), 'stroke-width="2"') + P('M59 62L62 88C62 91 57 91 57 88L54 63Z', s.h(['#e6dcc0', '#fffdf2']), 'stroke-width="2"')
        + E(41, 57, 10.4, 8, '#f2c8b0') + E(59, 57, 10.4, 8, '#f2c8b0'))
        + C(37, 56, 0.9, '#a86a58') + C(41, 59, 0.9, '#a86a58') + C(36, 60, 0.9, '#a86a58') + C(63, 56, 0.9, '#a86a58') + C(59, 59, 0.9, '#a86a58') + C(64, 60, 0.9, '#a86a58')
        + E(50, 49.5, 4.4, 2.8, '#6a3a30') + eye(37, 38, 4) + eye(63, 38, 4)
        + L('M31 31Q36 29 41 31M59 31Q64 29 69 31', '#8a5444', 1.6) + blush(28, 47, 3) + blush(72, 47, 3)
        + hl('M28 32C32 24 40 19 48 18C40 22 34 27 31 35Z', 0.6);
    }],
    ['penguin', 'Penguin', [[16, 20, 3], [84, 26, 2.2]], (s) => {
      const blk = s.ball('#33405e');
      return ol(P('M14 86L22 78H78L86 86L80 92H20Z', s.v(['#ffffff', '#cfe8f6', '#9cc8e6']))
        + E(41, 80, 7, 3.4, '#ffa43a') + E(59, 80, 7, 3.4, '#ffa43a')
        + P('M28 46C19 53 16 63 18 70C24 67 29 61 31 54Z', '#2c3854') + G(P('M28 46C19 53 16 63 18 70C24 67 29 61 31 54Z', '#2c3854'), MX)
        + P('M50 10C65 10 73 23 73 39C77 51 77 67 71 75C65 81 35 81 29 75C23 67 23 51 27 39C27 23 35 10 50 10Z', blk))
        + P('M50 34C60 34 66 44 66 55C66 68 60 77 50 77C40 77 34 68 34 55C34 44 40 34 50 34Z', '#fbfdff')
        + P('M50 22C56 18 64 22 64 30C64 37 58 42 50 42C42 42 36 37 36 30C36 22 44 18 50 22Z', '#fbfdff')
        + P('M58 22C62 20 66 22 68 26C66 28 63 28 61 27Z', '#ffd24a') + P('M42 22C38 20 34 22 32 26C34 28 37 28 39 27Z', '#ffd24a')
        + eye(43.5, 30, 3.6) + eye(56.5, 30, 3.6) + P('M46.5 35L50 40L53.5 35Z', '#ff9a2a', so(1.4)) + blush(40, 37, 2.4) + blush(60, 37, 2.4)
        + hl('M34 22C37 16 42 13 47 12C42 15 38 19 36 25Z', 0.45);
    }],
    ['pelican', 'Pelican', [[84, 16, 3], [90, 26, 1.8]], (s) => {
      return ol(L('M54 76L52 88M64 76L66 88', OUT, 4.6) + L('M54 76L52 88M64 76L66 88', '#ff9a3a', 2.2)
        + P('M46 91L52 87L58 91ZM60 91L66 87L72 91Z', '#ff9a3a', 'stroke-width="1.6"')
        + P('M44 40C59 35 79 44 83 59C85 71 77 79 62 79C49 79 41 73 39 62C37 52 39 44 44 40Z', s.ball('#f6f6f2'))
        + P('M54 46C66 44 80 52 83 65C74 67 62 62 54 56Z', s.v(['#c8ccd8', '#9aa0b4']))
        + P('M38 40C34 34 34 26 38 20L46 22C44 28 44 34 46 40Z', '#f6f6f2', 'stroke-width="2"')
        + C(42, 20, 9.4, s.ball('#f8f8f4'))
        + P('M38 31L9 39C7 40 8 43 11 42L39 37Z', '#ffc23a', 'stroke-width="2"')
        + P('M38 34L10 42C12 52 26 56 40 44Z', s.v(['#ffb03a', '#ff7a2a']), 'stroke-width="2"'))
        + P('M44 11L48 4L50 12Z', '#f6f6f2', so(1.6)) + eye(43, 18, 3.4) + blush(46, 25, 2.2)
        + hl('M48 44C56 42 66 44 72 48C64 47 56 46 50 47Z', 0.8);
    }],
    ['seagull', 'Seagull', [[16, 80, 3], [26, 88, 1.8]], (s) => {
      const wing = s.v(['#e6eaf2', '#aab2c4']);
      return G(ol(P('M47 52C40 38 26 30 6 32C12 36 16 40 18 46C28 46 38 50 44 57Z', wing)
        + P('M53 50C60 34 74 24 94 22C88 27 84 33 82 38C72 40 62 46 56 55Z', wing)
        + P('M36 56L22 50L24 62L36 62Z', '#e6eaf2')
        + P('M32 58C32 51 41 46 52 46C62 46 70 50 72 57C70 64 62 68 52 68C41 68 32 64 32 58Z', s.ball('#fafcff'))
        + C(71, 48, 9.6, s.ball('#fafcff'))
        + P('M79 47L91 50L79 54Z', '#ffc23a', 'stroke-width="2"'))
        + P('M6 32C9 34 12 37 13 40L19 38C16 34 12 32 6 32Z', '#3a4258') + P('M94 22C91 25 88 29 87 32L82 30C86 26 90 23 94 22Z', '#3a4258')
        + C(86, 51.6, 1.2, '#ff5a4a') + eye(73, 45.6, 3.2) + blush(72, 52, 2.4)
        + L('M48 68L46 76M56 68L58 76', '#ffa43a', 2.4) + hl('M40 50C46 48 54 48 60 50C54 51 46 52 42 53Z', 0.8),
        'transform="translate(50 50) scale(1.12) translate(-50 -49)"');
    }],
    ['palm-island', 'Palm island', [[16, 18, 3], [24, 28, 1.8]], (s) => {
      const frond = (a, len, droop, f) => {
        const bx = 58, by = 26, r = a * Math.PI / 180, ux = Math.cos(r), uy = Math.sin(r), nx = -uy, ny = ux;
        const tx = bx + ux * len, ty = by + uy * len + droop, mx = bx + ux * len * 0.5, my = by + uy * len * 0.5 - len * 0.12;
        const w = len * 0.27;
        return P(`M${bx} ${by}Q${n2(mx + nx * w)} ${n2(my + ny * w - 3)} ${n2(tx)} ${n2(ty)}Q${n2(mx - nx * w * 0.35)} ${n2(my - ny * w * 0.35 + 2)} ${bx} ${by}Z`, f)
          + L(`M${bx} ${by}Q${n2(mx)} ${n2(my)} ${n2(tx)} ${n2(ty)}`, '#2a6a2a', 1.1, op(0.55));
      };
      const back = s.v(['#5cba4a', '#2a7a34']), front = s.v(['#a6ec66', '#4aa83c']);
      return ol(P('M6 80C6 71 26 66 50 66C74 66 94 71 94 80C94 89 74 94 50 94C26 94 6 89 6 80Z', s.v(['#8ae0f2', '#2f9ac8']))
        + P('M20 79C21 69 34 61 50 61C66 61 79 69 80 79C70 84 30 84 20 79Z', s.v(['#fff0c0', '#e8c27a', '#d0a050'])))
        + L('M14 80C24 85 40 87 52 87C66 87 78 85 86 80', '#ffffff', 2, op(0.75)) + L('M12 89C18 87 24 89 30 87M64 90C70 88 76 90 82 88', '#e6f8ff', 1.4, op(0.8))
        + ol(frond(-150, 29, 10, back) + frond(-26, 30, 10, back) + frond(-92, 24, 4, back))
        + limb('M44 70C41 56 46 40 57 28', 6.4, s.h(['#d8a060', '#b07440', '#8a5228']))
        + L('M42.4 64.6L47.2 63.4M42.6 57.6L47.6 56.8M44.2 50.6L49.2 50.6M46.8 44L51.6 44.6M50 38L54.4 39.4M53.6 32.6L57.6 34.4', '#7a4620', 1.3, op(0.8))
        + ol(C(54, 31, 4.2, s.ball('#9a6234'), 'stroke-width="2"') + C(61, 32, 4.2, s.ball('#9a6234'), 'stroke-width="2"') + C(57.4, 35.6, 4, s.ball('#8a5428'), 'stroke-width="2"'))
        + ol(frond(-176, 33, 17, front) + frond(-124, 29, 7, front) + frond(-58, 29, 7, front) + frond(4, 33, 17, front))
        + E(36, 70, 5, 1.6, '#fff8e0', op(0.8)) + spark(78, 72, 3, '#fff', op(0.9)) + hl('M50 22C56 18 64 18 70 21C64 21 58 22 53 25Z', 0.5);
    }],
    ['octopus', 'Octopus', [[16, 18, 3], [86, 14, 2.4]], (s) => {
      const t = (d) => limb(d, 7.4, '#e85aa8');
      return ol(t('M30 56C20 62 12 70 14 80C15 86 22 86 22 80') + t('M38 62C34 72 28 82 34 89C37 92 42 89 40 85')
        + t('M50 64C50 74 48 84 54 89C57 91 61 88 59 85') + t('M62 62C66 72 74 80 70 88C68 91 63 89 64 85')
        + t('M70 56C80 62 88 70 86 80C85 86 78 86 78 80')
        + P('M50 10C69 10 80 23 80 39C80 53 69 62 50 62C31 62 20 53 20 39C20 23 31 10 50 10Z', s.ball('#f06ab0')))
        + C(16, 78, 1.4, '#ffc8e4') + C(36, 86, 1.4, '#ffc8e4') + C(56, 86, 1.4, '#ffc8e4') + C(68, 85, 1.4, '#ffc8e4') + C(83, 78, 1.4, '#ffc8e4')
        + C(34, 24, 3, '#ffb8dc') + C(64, 20, 2.2, '#ffb8dc') + C(70, 32, 1.8, '#ffb8dc')
        + eye(40, 41, 6.2) + eye(60, 41, 6.2) + smile(50, 51, 3.6) + blush(32, 51) + blush(68, 51)
        + hl('M28 28C32 19 40 14 48 13C41 17 35 22 31 31Z', 0.7);
    }],
    ['squid', 'Squid', [[16, 82, 3], [86, 84, 2.2]], (s) => {
      const arm = (d) => limb(d, 4.4, '#ffc4a4');
      return ol(arm('M44 60C40 70 36 76 30 82') + arm('M48 62C46 72 44 80 42 88') + arm('M52 62C54 72 56 80 58 88') + arm('M56 60C60 70 64 76 70 82')
        + limb('M42 58C34 66 24 70 18 80C16 84 20 87 23 84', 2.6, '#ffc4a4') + limb('M58 58C66 66 76 70 82 80C84 84 80 87 77 84', 2.6, '#ffc4a4')
        + P('M40 22L22 32L40 40Z', '#ffb894') + P('M60 22L78 32L60 40Z', '#ffb894')
        + P('M50 6C59 15 63 30 63 45C63 57 58 64 50 64C42 64 37 57 37 45C37 30 41 15 50 6Z', s.ball('#ffd2b8')))
        + C(46, 22, 2.2, '#ff7a5a') + C(54, 30, 1.8, '#ff7a5a') + C(45, 36, 1.6, '#ff7a5a') + C(55, 16, 1.4, '#ff7a5a') + C(51, 42, 1.4, '#ff7a5a')
        + eye(44, 53, 4.6) + eye(56, 53, 4.6) + smile(50, 59, 2.2) + blush(40, 59, 2.2) + blush(60, 59, 2.2)
        + hl('M43 20C45 14 47 11 50 9C48 14 47 20 46 27Z', 0.7);
    }],
    ['jellyfish', 'Jellyfish', [[16, 20, 3], [86, 22, 2.2]], (s) => {
      const tl = (d) => L(d, OUT, 4.6) + L(d, '#8fd8f0', 2.2);
      return tl('M26 58C24 66 30 72 26 80C24 86 28 90 26 94') + tl('M74 58C76 66 70 72 74 80C76 86 72 90 74 94')
        + tl('M36 60C34 70 40 76 36 86') + tl('M64 60C66 70 60 76 64 86')
        + ol(P('M44 56C40 66 46 74 42 84C48 84 52 74 50 64C52 74 56 84 60 84C56 74 62 66 56 56Z', s.v(['#ffb3dc', '#ff7ac0']), 'stroke-width="2"')
          + P('M16 50C16 28 31 14 50 14C69 14 84 28 84 50C79 55 73 52 69 57C64 53 58 55 54 59C50 55 46 55 42 59C38 55 32 53 28 57C24 52 19 55 16 50Z', s.rg([[0, '#ffffff'], [0.4, '#c8f4ff'], [1, '#4ab0e6']], 0.42, 0.3, 0.8)))
        + C(30, 34, 2.4, '#fff', op(0.8)) + C(70, 30, 1.8, '#fff', op(0.8)) + C(62, 22, 1.4, '#fff', op(0.8))
        + eye(40, 39, 5) + eye(60, 39, 5) + smile(50, 46, 3) + blush(32, 46) + blush(68, 46)
        + hl('M26 34C28 25 36 19 44 18C37 22 31 28 29 36Z', 0.8);
    }],
    ['crab', 'Crab', [[50, 12, 2.6], [60, 8, 1.6]], (s) => {
      const red = s.ball('#ff5a3c');
      const claw = 'M10 32C7 22 14 14 23 17L20 25L27 26C28 33 22 38 15 37C12 36 10 34 10 32Z';
      const legs = 'M26 62L14 66L10 76M28 68L18 74L16 84M34 72L28 80L28 88';
      return ol(L(legs, OUT, 7.6) + L(legs, '#e8452e', 3.2) + G(L(legs, OUT, 7.6) + L(legs, '#e8452e', 3.2), MX)
        + limb('M30 52L20 34', 5.4, '#e8452e') + limb('M70 52L80 34', 5.4, '#e8452e')
        + P(claw, red) + G(P(claw, red), MX)
        + limb('M42 42V31', 2.8, '#e8452e') + limb('M58 42V31', 2.8, '#e8452e')
        + P('M18 58C18 44 33 38 50 38C67 38 82 44 82 58C82 70 67 77 50 77C33 77 18 70 18 58Z', red)
        + C(42, 26, 6.4, '#fff') + C(58, 26, 6.4, '#fff'))
        + C(43, 27, 3.4, '#1c2742') + C(59, 27, 3.4, '#1c2742') + C(41.8, 25.6, 1.3, '#fff') + C(57.8, 25.6, 1.3, '#fff')
        + smile(50, 60, 5) + blush(34, 58, 3.6) + blush(66, 58, 3.6) + C(40, 48, 1.6, '#ffb09a') + C(60, 47, 1.4, '#ffb09a') + C(50, 70, 1.4, '#ffb09a')
        + hl('M28 48C32 43 40 41 48 41C40 43 34 46 30 51Z', 0.7) + hl('M12 28C12 23 15 20 19 19C16 22 15 25 15 29Z', 0.7);
    }],
    ['blue-lobster', 'Blue lobster', [[86, 84, 3], [14, 86, 2.2]], (s) => {
      const blue = s.ball('#3d7cf0');
      const claw = 'M22 30C12 26 10 14 18 8C22 6 26 9 25 13L29 12C32 8 37 9 37 13C37 21 31 29 22 30Z';
      return ol(L('M44 22C38 12 30 8 20 6M56 22C62 12 70 8 80 6', OUT, 1.6) + L('M44 24C36 20 28 22 22 28M56 24C64 20 72 22 78 28', OUT, 1.4)
        + limb('M42 36L28 26', 4.6, '#2f68d8') + limb('M58 36L72 26', 4.6, '#2f68d8')
        + P(claw, blue) + G(P(claw, blue), MX)
        + L('M41 46L32 52M41 52L32 58M59 46L68 52M59 52L68 58', OUT, 2)
        + P('M50 84L38 94C42 96 46 95 50 92C54 95 58 96 62 94Z', '#2f68d8')
        + R(42, 74, 16, 10, 4, blue) + R(41, 66, 18, 10, 4, blue) + R(40, 58, 20, 10, 4, blue)
        + P('M40 30C40 23 44 19 50 19C56 19 60 23 60 30V52C60 57 56 60 50 60C44 60 40 57 40 52Z', blue))
        + eye(45.5, 29, 3) + eye(54.5, 29, 3) + smile(50, 37, 2.4) + blush(43, 36, 2) + blush(57, 36, 2)
        + C(46, 46, 1.2, '#a8c8ff') + C(54, 50, 1.2, '#a8c8ff') + C(48, 54, 1, '#a8c8ff')
        + hl('M43 26C44 22 46 21 49 21C47 23 46 26 46 30Z', 0.7) + hl('M15 18C15 13 17 10 20 9C18 12 18 15 18 19Z', 0.6);
    }],
    ['shrimp', 'Shrimp', [[16, 18, 3], [86, 86, 2.4]], (s) => {
      let seg = '';
      const N = 7;
      for (let i = N - 1; i >= 0; i--) {
        const th = (-40 + i * 34) * Math.PI / 180, r = 13 - i * 1.2;
        const x = 52 + 22 * Math.cos(th), y = 52 + 22 * Math.sin(th);
        seg += C(x, y, r, s.ball('#ff8f7a'), so());
        if (i > 0) seg += L(`M${n2(x - r * 0.6 * Math.cos(th + 1.57))} ${n2(y - r * 0.6 * Math.sin(th + 1.57))}L${n2(x + r * 0.2 * Math.cos(th + 1.57))} ${n2(y + r * 0.2 * Math.sin(th + 1.57))}`, '#fff', 1.6, op(0.75));
      }
      const tx = 52 + 22 * Math.cos(164 * Math.PI / 180), ty = 52 + 22 * Math.sin(164 * Math.PI / 180);
      return ol(L('M72 30C80 20 88 14 96 14M70 28C74 18 76 10 74 4', OUT, 1.5)
        + P(`M${n2(tx)} ${n2(ty)}L${n2(tx - 14)} ${n2(ty - 12)}C${n2(tx - 16)} ${n2(ty - 6)} ${n2(tx - 14)} ${n2(ty)} ${n2(tx - 10)} ${n2(ty + 2)}C${n2(tx - 14)} ${n2(ty + 6)} ${n2(tx - 14)} ${n2(ty + 12)} ${n2(tx - 10)} ${n2(ty + 16)}Z`, '#ff8f7a')
        + L('M54 60L50 70M60 58L60 68M66 54L70 62', OUT, 1.8))
        + seg
        + eye(72, 34, 4) + smile(78, 42, 2.2) + blush(68, 41, 2.4) + hl('M64 24C68 22 72 22 76 24C72 25 68 26 66 28Z', 0.7);
    }],
    ['hermit-crab', 'Hermit crab', [[86, 16, 3], [14, 16, 2.2]], (s) => {
      const shell = 'M32 62C30 42 42 24 60 22C76 20 88 32 88 48C88 62 78 72 62 72H38C34 72 32 68 32 62Z';
      const cl = s.clip(P(shell, '#000'));
      return ol(L('M30 70L22 80M36 72L32 84M44 72L44 84', OUT, 6.4) + L('M30 70L22 80M36 72L32 84M44 72L44 84', '#ff8a3a', 2.6)
        + limb('M30 52V40', 2.4, '#ff8a3a') + limb('M38 52L40 40', 2.4, '#ff8a3a')
        + P('M8 58C6 50 12 44 20 46L18 52L24 53C24 59 19 63 13 62C10 61 8 60 8 58Z', s.ball('#ff8a3a'))
        + P(shell, s.ball('#2fbfae'))
        + P('M20 58C20 52 26 48 32 50C36 54 36 62 32 68C26 70 20 66 20 58Z', s.ball('#ff9a4a'))
        + C(30, 36, 5.4, '#fff') + C(40, 36, 5.4, '#fff'))
        + G(L('M62 34C72 32 80 40 78 50C76 58 66 60 60 56C54 52 56 44 62 44C66 44 68 48 66 50', '#137a70', 3) + L('M46 30L54 70M36 46L46 72M70 22L76 70', '#c8fff4', 2.4, op(0.6)), cl)
        + C(31, 37, 2.8, '#1c2742') + C(41, 37, 2.8, '#1c2742') + C(30.2, 35.8, 1.1, '#fff') + C(40.2, 35.8, 1.1, '#fff')
        + smile(27, 60, 2.4) + blush(31, 63, 2.2) + hl('M50 30C56 26 64 25 70 26C64 28 58 30 54 34Z', 0.7);
    }],
    ['starfish', 'Starfish', [[16, 16, 3], [86, 86, 2.4]], (s) => {
      const st = star(50, 53, 42, 19, 5, -Math.PI / 2);
      let dots = '';
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i / 5) * TAU; [26, 33].forEach((r) => { dots += C(50 + r * Math.cos(a), 53 + r * Math.sin(a), r > 30 ? 1.8 : 2.4, '#fff2d6'); }); }
      return ol(P(st, s.rg([[0, '#ffd08a'], [0.5, '#ff9a3c'], [1, '#e8641e']], 0.45, 0.42, 0.62)))
        + dots + eye(43, 51, 4.6) + eye(57, 51, 4.6) + smile(50, 59, 3.4) + blush(37, 59, 2.8) + blush(63, 59, 2.8)
        + hl('M44 22C46 17 48 14 50 12C49 17 48 22 47 30Z', 0.7);
    }],
    ['sea-urchin', 'Sea urchin', [[86, 16, 3], [14, 18, 2.2]], (s) => {
      let sp = '';
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU + 0.1, a1 = a - 0.06, a2 = a + 0.06, r2 = i % 2 ? 40 : 34;
        sp += `M${n2(50 + 18 * Math.cos(a1))} ${n2(54 + 18 * Math.sin(a1))}L${n2(50 + r2 * Math.cos(a))} ${n2(54 + r2 * Math.sin(a))}L${n2(50 + 18 * Math.cos(a2))} ${n2(54 + 18 * Math.sin(a2))}Z`;
      }
      return ol(P(sp, s.ru([[0.4, '#5a4ac0'], [1, '#2a2470']], 50, 54, 40), 'stroke-width="1.6"')
        + C(50, 54, 21, s.ball('#3fc8a8')))
        + C(40, 44, 1.6, '#c8fff0') + C(60, 42, 1.6, '#c8fff0') + C(64, 60, 1.6, '#c8fff0') + C(36, 62, 1.6, '#c8fff0') + C(50, 70, 1.4, '#c8fff0')
        + eye(43, 53, 4.4) + eye(57, 53, 4.4) + smile(50, 61, 3) + blush(37, 60, 2.4) + blush(63, 60, 2.4)
        + hl('M36 46C38 40 43 36 49 35C44 38 40 42 39 48Z', 0.7);
    }],
    ['anemone', 'Sea anemone', [[14, 16, 3], [86, 20, 2.2]], (s) => {
      let tent = '', tips = '';
      for (let i = 0; i < 11; i++) {
        const a = (-165 + i * 15) * Math.PI / 180, len = 30 + (i % 2) * 6;
        const x2 = 50 + len * Math.cos(a), y2 = 56 + len * Math.sin(a) * 0.95;
        const cx = 50 + len * 0.55 * Math.cos(a + 0.35), cy = 56 + len * 0.55 * Math.sin(a + 0.35);
        tent += `M50 56Q${n2(cx)} ${n2(cy)} ${n2(x2)} ${n2(y2)}`;
        tips += C(x2, y2, 4, s.ball('#ff6ab8'), so(2));
      }
      return L(tent, OUT, 10.4) + L(tent, '#7ad84a', 5.6) + L(tent, '#b8f080', 1.8, op(0.7)) + tips
        + ol(P('M34 90C34 76 38 66 40 58H60C62 66 66 76 66 90Z', s.h(['#e8641e', '#ffb06a', '#e8641e']))
          + E(50, 58, 13, 5, '#ffcf8a'))
        + eye(44, 72, 4) + eye(56, 72, 4) + smile(50, 79, 2.6) + blush(39, 78, 2.2) + blush(61, 78, 2.2);
    }],
    ['coral', 'Branch coral', [[16, 22, 3], [86, 30, 2.2]], (s) => {
      const br = 'M50 86V62M50 72L33 55V33M33 46L21 36V24M50 62L67 46V26M67 38L80 28V18M50 64L52 42V30M33 55L26 52M67 46L74 50';
      return ol(P('M24 90C26 82 38 80 50 80C62 80 74 82 76 90Z', s.v(['#d8c8b0', '#a8957a'])))
        + L(br, OUT, 13.6) + L(br, '#ff6f7f', 8.8) + L(br, '#ffa8b4', 3, op(0.75) + ' transform="translate(-1.6 -0.6)"')
        + C(33, 33, 5.4, '#ffb0bc', so(2)) + C(21, 24, 5, '#ffb0bc', so(2)) + C(67, 26, 5.4, '#ffb0bc', so(2)) + C(80, 18, 5, '#ffb0bc', so(2)) + C(52, 30, 5.4, '#ffb0bc', so(2))
        + C(30, 44, 1.2, '#fff') + C(60, 50, 1.2, '#fff') + C(48, 76, 1.2, '#fff') + C(70, 36, 1.2, '#fff') + C(42, 64, 1.2, '#fff');
    }],
    ['brain-coral', 'Brain coral', [[16, 18, 3], [84, 22, 2.4]], (s) => {
      const dome = 'M12 80C12 52 29 32 50 32C71 32 88 52 88 80Z';
      const cl = s.clip(P(dome, '#000'));
      let maze = '';
      for (let r = 0; r < 6; r++) {
        const y = 40 + r * 7.2;
        maze += `M6 ${y}` + Array.from({ length: 8 }, (_, k) => `q6 ${k % 2 ? 5 : -5} 12 0`).join('');
      }
      return E(50, 82, 44, 7, '#f0d9a8')
        + ol(P(dome, s.rg([[0, '#eafff2'], [0.5, '#8ee0b6'], [1, '#3a9a76']], 0.42, 0.3, 0.8)))
        + G(L(maze, '#2e7c5c', 2.2, op(0.85)) + L(maze, '#f0fff6', 1, op(0.6) + ' transform="translate(0 -1.8)"'), cl)
        + P(dome, 'none', so())
        + hl('M24 52C28 42 36 36 44 34C38 40 32 46 28 56Z', 0.6);
    }],
    ['kelp', 'Kelp forest', [[86, 30, 3], [14, 40, 2.2]], (s) => {
      const leaf = (x, y, a, c) => P(`M${x} ${y}C${x + 6} ${y - 8} ${x + 16} ${y - 10} ${x + 22} ${y - 6}C${x + 16} ${y} ${x + 8} ${y + 2} ${x} ${y}Z`, c, `${so(2)} ${rot(a, x, y)}`);
      const g1 = s.v(['#a8e05a', '#4aa83a']), g2 = s.v(['#c8e86a', '#6ab83a']);
      return ol(P('M16 92C18 84 30 80 50 80C70 80 82 84 84 92Z', s.v(['#b8c0c8', '#7a8490'])))
        + L('M36 88C30 70 42 52 34 30C30 20 36 12 40 8M56 88C62 70 50 52 58 32C62 22 58 14 54 10', OUT, 6.4) + L('M36 88C30 70 42 52 34 30C30 20 36 12 40 8M56 88C62 70 50 52 58 32C62 22 58 14 54 10', '#5aa83a', 2.6)
        + leaf(35, 74, -20, g1) + leaf(36, 56, -40, g2) + leaf(34, 36, -30, g1) + G(leaf(35, 66, -30, g2) + leaf(37, 46, -20, g1) + leaf(36, 24, -40, g2), 'transform="translate(70 0) scale(-1 1)"')
        + leaf(57, 70, -10, g2) + leaf(56, 50, -30, g1) + leaf(58, 28, -20, g2) + G(leaf(44, 60, -30, g1) + leaf(42, 40, -20, g2) + leaf(45, 20, -30, g1), 'transform="translate(100 0) scale(-1 1)"')
        + C(40, 8, 3.4, '#d8e86a', so(1.8)) + C(54, 10, 3.4, '#d8e86a', so(1.8)) + C(38, 52, 2.6, '#d8e86a', so(1.6)) + C(58, 40, 2.6, '#d8e86a', so(1.6));
    }],
    ['conch', 'Conch shell', [[16, 18, 3], [86, 84, 2.4]], (s) => {
      const spire = 'M50 5C53 11 56 15 61 17C64 21 65 25 67 29C72 32 76 38 79 46H21C24 38 28 32 33 29C35 25 36 21 39 17C44 15 47 11 50 5Z';
      const whorl = 'M21 46C15 62 27 84 50 91C68 86 79 70 79 46Z';
      const lip = 'M58 46C78 38 96 54 90 74C86 85 70 92 54 89C63 76 65 60 58 46Z';
      const cream = s.d(['#fffaf0', '#f4dcbc', '#d8a878']);
      const cw = s.clip(P(whorl, '#000'));
      return G(ol(P(spire, cream) + P(whorl, cream))
        + G(L('M18 58C34 54 52 56 82 52M20 70C36 68 52 70 80 64M28 82C40 82 52 84 70 78', '#c88a5a', 2.6, op(0.55)), cw)
        + L('M39 18Q50 23 61 18M33 30Q50 36 67 30', '#b88458', 1.8, op(0.85)) + L('M44 11Q50 14 56 11', '#b88458', 1.4, op(0.7))
        + P('M21 46L25 40L30 46M38 46L42 39L47 46M53 46L57 39L62 46', '#f4dcbc', so(1.8))
        + ol(P(lip, s.rg([[0, '#fff4f8'], [0.45, '#ffb4cc'], [1, '#e8688e']], 0.35, 0.45, 0.8)))
        + P('M62 52C72 50 80 58 78 70C76 78 68 82 60 82C66 72 66 62 62 52Z', '#d8507a', op(0.55))
        + hl('M44 14C46 12 48 10 50 9C49 12 48 15 47 18Z', 0.8) + hl('M26 52C26 62 30 72 38 80C32 74 28 64 28 54Z', 0.7)
        + hl('M70 46C78 44 86 50 88 58C84 52 78 48 72 48Z', 0.8),
        rot(-16, 52, 50));
    }],
    ['scallop', 'Scallop shell', [[86, 16, 3], [14, 18, 2.2]], (s) => {
      let edge = 'M50 80L16 48';
      const N = 7;
      for (let i = 0; i < N; i++) {
        const a0 = Math.PI + (i / N) * Math.PI, a1 = Math.PI + ((i + 1) / N) * Math.PI;
        const p1 = [50 + 36 * Math.cos(a1), 48 + 34 * Math.sin(a1)], c = [50 + 42 * Math.cos((a0 + a1) / 2), 48 + 40 * Math.sin((a0 + a1) / 2)];
        edge += `Q${n2(c[0])} ${n2(c[1])} ${n2(p1[0])} ${n2(p1[1])}`;
      }
      edge += 'Z';
      let ribs = '';
      for (let i = 1; i < N; i++) { const a = Math.PI + (i / N) * Math.PI; ribs += `M50 78L${n2(50 + 36 * Math.cos(a))} ${n2(48 + 34 * Math.sin(a))}`; }
      const cl = s.clip(P(edge, '#000'));
      return ol(P('M38 76H62L58 88H42Z', s.v(['#ffb4a8', '#e8705e']))
        + P(edge, s.rg([[0, '#fff0e0'], [0.45, '#ffb09a'], [1, '#e8605a']], 0.5, 0.95, 1)))
        + G(L(ribs, '#d0504a', 2.4, op(0.55)) + L(ribs, '#fff4ea', 1.2, op(0.7) + ' transform="translate(1.6 0)"'), cl)
        + P(edge, 'none', so()) + L('M44 82H56', '#c8504a', 1.4)
        + hl('M28 30C34 22 42 18 50 17C42 21 36 26 32 34Z', 0.75);
    }],
    ['nautilus', 'Nautilus', [[16, 16, 3], [86, 86, 2.4]], (s) => {
      const cl = s.clip(C(58, 48, 31, '#000'));
      return ol(L('M30 64C22 68 14 66 8 62M30 68C24 74 16 76 10 76M32 72C28 80 22 84 16 86M28 60C20 60 14 56 10 52', OUT, 4.2)
        + L('M30 64C22 68 14 66 8 62M30 68C24 74 16 76 10 76M32 72C28 80 22 84 16 86M28 60C20 60 14 56 10 52', '#ffd0b8', 1.8)
        + C(58, 48, 31, s.ball('#fff4e2')))
        + G(P('M40 18C44 26 44 34 40 40L46 42C50 34 50 24 46 16ZM58 16C62 24 62 32 58 38L64 40C68 32 68 22 64 16ZM74 22C76 30 74 38 70 42L76 46C80 38 82 28 80 24ZM86 40C84 46 80 50 74 52L76 58C82 56 88 52 90 46Z', '#c8502a', op(0.95))
          + C(64, 54, 13, 'none', `stroke="#d8b890" stroke-width="2"`), cl)
        + C(58, 48, 31, 'none', so())
        + P('M27 54C27 44 34 38 42 40C48 46 48 62 42 70C34 72 27 66 27 54Z', s.ball('#a8644a'), so(2))
        + P('M26 48C30 42 38 40 44 42C40 46 34 48 26 50Z', '#8a4a36', so(1.8))
        + eye(36, 56, 4) + blush(35, 63, 2.2) + hl('M60 20C68 18 76 22 82 28C76 26 68 24 62 24Z', 0.8);
    }],
    ['clam-pearl', 'Clam with pearl', [[16, 14, 3], [86, 16, 2.2]], (s) => {
      let rib = '', rib2 = '';
      for (let i = 1; i < 8; i++) { const x = 14 + i * 9; rib += `M50 52L${x} ${22 + Math.abs(i - 4) * 3}`; rib2 += `M50 86L${x} ${66 + (4 - Math.abs(i - 4)) * 2.4}`; }
      const top = 'M14 54C14 34 30 18 50 18C70 18 86 34 86 54C76 50 62 48 50 48C38 48 24 50 14 54Z';
      const bot = 'M12 62C12 77 29 89 50 89C71 89 88 77 88 62C76 66 64 67 50 67C36 67 24 66 12 62Z';
      const ct = s.clip(P(top, '#000')), cb = s.clip(P(bot, '#000'));
      return ol(P(top, s.v(['#9cc4ff', '#4a7cdc'])))
        + G(L(rib, '#d8e8ff', 1.6, op(0.7)), ct) + P(top, 'none', so())
        + ol(P('M16 56C28 51 40 50 50 50C60 50 72 51 84 56C78 68 66 74 50 74C34 74 22 68 16 56Z', s.rg([[0, '#fff0f8'], [1, '#f0b8d4']], 0.5, 0.3, 0.8)))
        + C(50, 59, 11, s.rg([[0, '#ffffff'], [0.5, '#f6eefc'], [0.85, '#d8d0f0'], [1, '#b8c8e8']], 0.38, 0.32, 0.7), so(2)) + C(46, 55, 3.2, '#fff') + spark(60, 52, 3, '#fff')
        + ol(P(bot, s.v(['#86b0f4', '#3c68c8'])))
        + G(L(rib2, '#c8dcff', 1.6, op(0.7)), cb) + P(bot, 'none', so())
        + hl('M24 40C28 30 36 24 44 22C38 28 32 34 28 44Z', 0.6);
    }],
    ['nudibranch', 'Nudibranch', [[86, 86, 3], [14, 20, 2.2]], (s) => {
      let cer = '', tips = '';
      for (let i = 0; i < 9; i++) {
        const x = 30 + i * 6.6, h = 20 + (i % 3) * 3.4 - Math.abs(i - 4) * 1;
        cer += `M${n2(x)} 55Q${n2(x - 3.4)} ${n2(55 - h * 0.6)} ${n2(x + 1)} ${n2(55 - h)}`;
        tips += C(x + 1, 55 - h, 3.4, s.ball('#ffa43a'), so(1.8));
      }
      return L(cer, OUT, 10.4) + L(cer, '#9a5af0', 5.6) + L(cer, '#c8a0ff', 1.6, op(0.7)) + tips
        + ol(limb('M17 56L10 38', 2.6, '#ffa43a') + limb('M24 54L22 36', 2.6, '#ffa43a')
          + P('M7 70C7 59 16 52 30 52H76C87 52 94 60 94 68C94 76 87 80 78 80H22C13 80 7 77 7 70Z', s.ball('#a86af2')))
        + L('M13 66C30 68 60 68 89 65', '#e8f8ff', 2.6, op(0.9)) + L('M15 73C34 75 60 75 86 73', '#ffa43a', 1.8, op(0.85))
        + C(10, 37, 3, '#ffd08a', so(1.4)) + C(22, 35, 3, '#ffd08a', so(1.4))
        + eye(19, 62, 4.4) + smile(12, 69, 2) + blush(23, 70, 2.4) + hl('M30 55C44 54 58 54 72 55C58 56 44 57 32 58Z', 0.6);
    }],
    ['snorkel', 'Snorkel mask', [[16, 82, 3], [86, 88, 2.2]], (s) => {
      const frame = 'M13 47C13 34 23 27 36 27H64C77 27 87 34 87 47C87 61 79 71 66 71C60 71 56 67 54.4 63.4C52.6 60.6 47.4 60.6 45.6 63.4C44 67 40 71 34 71C21 71 13 61 13 47Z';
      const glass = 'M20 47C20 38.6 26.6 34 36 34H64C73.4 34 80 38.6 80 47C80 57 74 64 66 64C62 64 59.4 61.6 57.8 58.4C54.6 52.6 45.4 52.6 42.2 58.4C40.6 61.6 38 64 34 64C26 64 20 57 20 47Z';
      const cg = s.clip(P(glass, '#000'));
      return L('M17 52C8 34 20 14 50 13C80 14 92 34 83 52', OUT, 9.4) + L('M17 52C8 34 20 14 50 13C80 14 92 34 83 52', '#3a4c78', 5)
        + L('M28 17.6C38 15 46 14.4 52 14.4', '#6a80b0', 1.6, op(0.7))
        + ol(P(frame, s.v(['#d8f878', '#8ad040', '#4e9a2a'])))
        + P(glass, s.d(['#f0fcff', '#a6e4f6', '#4aaed8']), so(2))
        + G(P('M27 36L37 35L27 60L21 56Z', '#fff', op(0.6)) + P('M41 35L45 35L35 63L32 62Z', '#fff', op(0.45)) + E(66, 58, 14, 6, '#2a7ab0', op(0.18)), cg)
        + P('M16 46C17 37 24 31 33 30', 'none', 'stroke="#f0ffc0" stroke-width="1.8" stroke-linecap="round" opacity=".8"')
        + ol(limb('M56 82C66 86 79 84 81 72V16', 5.6, s.h(['#ffb05a', '#ff7a24', '#e0501a']))
          + R(75.4, 6, 11.2, 10, 3, s.v(['#ffd060', '#ff9a2a'])) + R(73, 39, 6, 8, 2, '#3a4c78') + E(54, 82, 6.4, 4.6, s.ball('#ff7a2a')))
        + L('M78.4 26H83.6M78.4 54H83.6', '#ffffff', 2.2, op(0.9)) + L('M78 18V36', '#ffe0b0', 1.2, op(0.7));
    }],
    ['sand-dollar', 'Sand dollar', [[86, 16, 3], [14, 84, 2.2]], (s) => {
      let pet = '';
      for (let i = 0; i < 5; i++) {
        const a = -90 + i * 72;
        pet += G(P('M50 50C46 42 46 30 50 22C54 30 54 42 50 50Z', '#d8b888', `stroke="#a8845a" stroke-width="1.4"`) + L('M50 46V26', '#f6e8cc', 1, op(0.9)), rot(a + 90, 50, 50));
      }
      return ol(C(50, 50, 37, s.rg([[0, '#fffaf0'], [0.6, '#f4e4c4'], [1, '#d8bc8e']], 0.42, 0.36, 0.7)))
        + C(50, 50, 34, 'none', `stroke="#e6cfa4" stroke-width="2" stroke-dasharray="1.2 2.4" stroke-linecap="round"`)
        + pet + C(50, 50, 3, '#a8845a')
        + P('M50 80C48 76 52 74 50 70', 'none', `stroke="#c8a474" stroke-width="1.6"`) + E(30, 74, 2.4, 1.2, '#c8a474', rot(40, 30, 74)) + E(70, 74, 2.4, 1.2, '#c8a474', rot(-40, 70, 74))
        + hl('M24 36C28 26 36 20 44 18C37 23 31 30 28 40Z', 0.7);
    }],
    ['bottle', 'Message bottle', [[84, 20, 3], [14, 22, 2.2]], (s) => {
      return L('M6 84C14 80 22 88 30 84S46 80 54 84S70 88 78 84S90 82 96 84', '#4ab0d0', 3, op(0.7))
        + G(ol(R(43, 7, 14, 11, 2.5, s.h(['#a8743a', '#d8a464', '#a8743a']))
          + P('M38 36C38 30 42 28 44 26V16H56V26C58 28 62 30 62 36V84C62 88 58 90 54 90H46C42 90 38 88 38 84Z', s.h([[0, '#3a9a6a', 0.9], [0.35, '#8fe0b0', 0.75], [1, '#2a7a52', 0.9]])))
          + R(42.5, 44, 15, 32, 3.5, s.v(['#fffbea', '#efe0bc']), so(1.6)) + L('M42.5 60H57.5', '#e8503a', 1.8) + C(50, 60, 2, '#e8503a')
          + L('M45 50H55M45 54H53M45 67H55M45 71H52', '#c8b088', 1, op(0.9))
          + hl('M41 38C41 34 43 32 45 31V84C43 84 41 82 41 80Z', 0.6),
          rot(-18, 50, 52));
    }],
    ['anchor', 'Anchor', [[16, 18, 3], [86, 20, 2.2]], (s) => {
      const iron = '#4a5a7a';
      const rope = 'M40 30C52 34 58 40 50 46C42 52 44 58 54 62C62 66 60 74 50 76';
      return ol(C(50, 15, 7, 'none', 'stroke-width="10"') + C(50, 15, 7, 'none', `stroke="${iron}" stroke-width="5"`)
        + limb('M16 58C20 76 34 86 50 86C66 86 80 76 84 58', 6.4, iron)
        + P('M10 64L16 52L24 62Z', iron) + P('M90 64L84 52L76 62Z', iron)
        + R(45.5, 21, 9, 64, 3, s.h(['#3a4864', '#8a9ab8', '#3a4864']))
        + R(30, 28, 40, 8, 4, s.v(['#8a9ab8', '#3a4864'])))
        + L(rope, OUT, 6) + L(rope, '#e8c48a', 3.2) + L(rope, '#b88a4a', 3.2, 'stroke-dasharray="2 2.6"')
        + C(46, 15, 1.4, '#c8d4ea') + hl('M47 38H49V80H47Z', 0.5);
    }],
    ['lighthouse', 'Lighthouse', [[86, 84, 3], [14, 84, 2.2]], (s) => {
      const tw = 'M37 84L41 36H59L63 84Z';
      const cl = s.clip(P(tw, '#000'));
      return P('M46 24L6 14V38Z', '#fff3a0', op(0.6)) + P('M54 24L94 14V38Z', '#fff3a0', op(0.6))
        + ol(P('M16 92C18 84 30 80 50 80C70 80 82 84 84 92Z', s.v(['#a8b0bc', '#6a7484']))
          + P(tw, '#fbfbf6'))
        + G(R(30, 44, 40, 9, 0, '#e8443a') + R(30, 62, 40, 9, 0, '#e8443a') + R(30, 80, 40, 6, 0, '#e8443a') + R(52, 30, 20, 60, 0, '#000', op(0.1)), cl)
        + P(tw, 'none', so())
        + ol(R(35, 32, 30, 5, 2, '#3a4a6a') + R(41, 17, 18, 15, 2, s.rg([[0, '#ffffff'], [0.5, '#fff3a0'], [1, '#ffc23a']], 0.5, 0.5, 0.6))
          + P('M38 18C38 11 44 7 50 7C56 7 62 11 62 18Z', '#e8443a') + P('M46 84V74C46 71 54 71 54 74V84Z', '#5a4a6a'))
        + L('M50 17V32M44 17V32M56 17V32', OUT, 1.2) + C(50, 5.5, 1.8, '#3a4a6a') + hl('M44 38H47L44 82H41Z', 0.5);
    }],
    ['sea-turtle', 'Sea turtle', [[16, 84, 3], [86, 86, 2.2]], (s) => {
      const skin = s.ball('#a8d86a');
      return ol(P('M36 40C24 30 10 30 6 37C12 44 24 48 34 50Z', skin) + G(P('M36 40C24 30 10 30 6 37C12 44 24 48 34 50Z', skin), MX)
        + P('M38 70C30 76 26 84 30 88C36 86 40 80 42 74Z', skin) + G(P('M38 70C30 76 26 84 30 88C36 86 40 80 42 74Z', skin), MX)
        + P('M46 80L50 90L54 80Z', skin)
        + C(50, 21, 11, skin)
        + E(50, 56, 25, 28, s.ball('#3aa86a')))
        + P('M50 36L60 44L58 58L50 64L42 58L40 44Z', '#5ac888', so(1.6)) + L('M50 28V36M60 44L72 38M58 58L70 66M50 64V82M42 58L30 66M40 44L28 38', OUT, 1.6)
        + E(50, 56, 25, 28, 'none', `stroke="#c8f0a0" stroke-width="2" opacity=".6"`)
        + eye(45, 19, 3.4) + eye(55, 19, 3.4) + smile(50, 25, 2.6) + blush(42, 25, 2) + blush(58, 25, 2)
        + hl('M34 44C36 36 42 31 48 30C43 34 39 39 37 46Z', 0.6);
    }],
    ['treasure', 'Treasure chest', [[16, 16, 3], [86, 18, 2.2]], (s) => {
      const wood = s.v(['#c8864a', '#8a5228']);
      const gold = s.ball('#ffd24a');
      return ol(P('M18 46C18 28 32 18 50 18C68 18 82 28 82 46Z', s.v(['#a86a3a', '#6a3a1e'])))
        + L('M30 22V46M70 22V46', '#ffc23a', 3.4)
        + ol(P('M16 50C20 38 30 34 36 38C40 30 52 28 58 34C64 28 76 32 80 40C86 44 86 50 84 52Z', gold, 'stroke-width="2"'))
        + C(34, 42, 4, gold, so(1.6)) + C(62, 38, 4, gold, so(1.6)) + C(50, 34, 4.4, s.ball('#ff4a6a'), so(1.6)) + spark(72, 30, 4, '#fff') + spark(26, 34, 3, '#fff')
        + ol(R(14, 48, 72, 38, 5, wood) + R(26, 48, 7, 38, 0, '#ffc23a', 'stroke-width="1.8"') + R(67, 48, 7, 38, 0, '#ffc23a', 'stroke-width="1.8"')
          + R(43, 54, 14, 16, 3, s.ball('#ffd24a')))
        + C(50, 60, 2.2, '#5a3a1e') + R(49, 60, 2, 5, 1, '#5a3a1e') + L('M16 64H26M33 64H67M74 64H84', '#6a3a1e', 1.4, op(0.6))
        + hl('M18 51H80V53H18Z', 0.35);
    }],
    ['ship-wheel', 'Ship wheel', [[86, 86, 3], [14, 86, 2.2]], (s) => {
      let sp = '', knobs = '';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + Math.PI / 8;
        sp += `M${n2(50 + 8 * Math.cos(a))} ${n2(50 + 8 * Math.sin(a))}L${n2(50 + 38 * Math.cos(a))} ${n2(50 + 38 * Math.sin(a))}`;
        knobs += E(50 + 41 * Math.cos(a), 50 + 41 * Math.sin(a), 5.4, 4.2, s.ball('#c8864a'), so(2) + ' ' + rot((a * 180) / Math.PI, n2(50 + 41 * Math.cos(a)), n2(50 + 41 * Math.sin(a))));
      }
      return L(sp, OUT, 9.4) + L(sp, '#b8763e', 4.6) + knobs
        + P('M16 50a34 34 0 1 0 68 0a34 34 0 1 0 -68 0ZM24 50a26 26 0 1 0 52 0a26 26 0 1 0 -52 0Z', s.v(['#d89a5a', '#8a5228']), 'fill-rule="evenodd" ' + so())
        + C(50, 50, 30, 'none', `stroke="#ffd08a" stroke-width="1.2" opacity=".6"`)
        + C(50, 50, 11, s.ball('#c8864a'), so()) + C(50, 50, 4.4, '#ffc23a', so(1.6))
        + hl('M22 36C26 28 34 21 42 18C36 24 30 30 26 38Z', 0.5);
    }],
    ['diving-helmet', 'Diving helmet', [[86, 16, 3], [14, 18, 2.2]], (s) => {
      const brass = s.rg([[0, '#ffdcc0'], [0.45, '#e08a4e'], [1, '#86391a']], 0.4, 0.32, 0.75);
      const bolt = (x, y) => C(x, y, 1.8, '#fff0c0', so(1.2));
      return ol(P('M16 76C20 66 34 62 50 62C66 62 80 66 84 76V88H16Z', s.v(['#cf7a42', '#7c3416']))
        + R(44, 6, 12, 8, 2, '#e8b450')
        + C(50, 42, 31, brass)
        + C(22, 46, 7, '#ecbc58') + C(78, 46, 7, '#ecbc58')
        + C(50, 44, 15, s.ball('#ecbc58')))
        + C(22, 46, 4.4, s.rg([[0, '#e6fbff'], [1, '#3a8cb8']], 0.4, 0.35, 0.7), so(1.4)) + C(78, 46, 4.4, s.rg([[0, '#e6fbff'], [1, '#3a8cb8']], 0.4, 0.35, 0.7), so(1.4))
        + C(50, 44, 11, s.rg([[0, '#f0fcff'], [0.5, '#7fd0f0'], [1, '#2a6a9a']], 0.38, 0.32, 0.75), so(1.8))
        + L('M41 44H59M50 35V53', '#d8a040', 2.4) + hl('M43 38C44 36 46 35 48 35C46 37 45 39 45 41Z', 0.9)
        + bolt(36, 34) + bolt(64, 34) + bolt(36, 54) + bolt(64, 54) + bolt(26, 80) + bolt(40, 76) + bolt(60, 76) + bolt(74, 80)
        + hl('M28 28C32 20 40 15 48 13C40 18 34 24 31 32Z', 0.6);
    }],
    ['submarine', 'Submarine', [[14, 22, 3], [22, 12, 2]], (s) => {
      const port = (x) => C(x, 58, 5.4, '#e8eef6', so(2)) + C(x, 58, 3.4, s.rg([[0, '#e6fbff'], [1, '#2a8cc0']], 0.4, 0.35, 0.7)) + C(x - 1.2, 56.8, 1, '#fff');
      return ol(L('M62 30V18H72', OUT, 5.6) + L('M62 30V18H72', '#8a9ab0', 2.4)
        + P('M12 58L4 50V66Z', '#8a9ab0') + E(10, 58, 2.4, 9, '#ffc23a')
        + R(44, 28, 24, 20, 6, s.v(['#ff9a6a', '#e8502a']))
        + R(12, 42, 78, 32, 16, s.v(['#ffa06a', '#ff6a3a', '#c8401e']))
        + P('M22 74L18 82H34L32 74Z', '#e8502a'))
        + port(34) + port(50) + port(66) + R(50, 32, 10, 5, 2.5, '#fff', op(0.5))
        + L('M20 66H82', '#c8401e', 1.4, op(0.6)) + hl('M24 46H80C82 46 84 48 84 50H20C20 48 22 46 24 46Z', 0.55)
        + bub(84, 30, 3) + bub(92, 20, 2);
    }],
    ['life-ring', 'Life ring', [[16, 14, 3], [86, 86, 2.2]], (s) => {
      const ring = 'M14 50a36 36 0 1 0 72 0a36 36 0 1 0 -72 0ZM31 50a19 19 0 1 0 38 0a19 19 0 1 0 -38 0Z';
      const cl = s.clip(P(ring, '#000', 'fill-rule="evenodd" clip-rule="evenodd"'));
      const seg = (a) => P('M50 50L50 0A50 50 0 0 1 85.36 14.64Z', '#e8443a', rot(a));
      return ol(P(ring, s.rg([[0, '#ffffff'], [0.7, '#f4f4f0'], [1, '#c8ccd4']], 0.45, 0.4, 0.62), 'fill-rule="evenodd"'))
        + G(seg(-22.5) + seg(67.5) + seg(157.5) + seg(247.5) + C(50, 50, 36, 'none', `stroke="#000" stroke-width="10" opacity=".08"`), cl)
        + P(ring, 'none', so() + ' fill-rule="evenodd"')
        + L('M50 10C58 12 64 14 66 18M90 50C88 58 86 64 82 66M50 90C42 88 36 86 34 82M10 50C12 42 14 36 18 34', OUT, 5) + L('M50 10C58 12 64 14 66 18M90 50C88 58 86 64 82 66M50 90C42 88 36 86 34 82M10 50C12 42 14 36 18 34', '#e8c48a', 2.6)
        + hl('M22 34C26 26 34 19 42 16C36 22 30 28 27 36Z', 0.75);
    }],
    ['sailboat', 'Sailboat', [[14, 20, 3], [22, 12, 1.8]], (s) => {
      return ol(L('M52 10V72', OUT, 3)
        + P('M54 14C66 28 76 46 82 66H54Z', s.d(['#ffffff', '#e6ecf4']))
        + P('M49 20C42 34 32 50 22 66H49Z', s.d(['#fff6dc', '#ffd890']))
        + P('M52 10L64 13L52 16Z', '#e8443a', 'stroke-width="1.8"')
        + P('M12 68H88L78 84H22Z', s.v(['#3a6ac8', '#1e3a8a'])))
        + R(17, 70, 66, 4, 0, '#fff', op(0.85)) + L('M54 40H70M54 52H76', '#b8c4d8', 1.2, op(0.8))
        + P('M4 84C12 80 20 88 28 84S44 80 52 84S68 88 76 84S92 80 96 84V94H4Z', s.v(['#7fd0e8', '#3a9ac0']), so(2))
        + L('M10 90C16 88 22 90 28 88M60 90C66 88 72 90 78 88', '#e6f8ff', 1.4, op(0.8))
        + hl('M58 22C64 32 70 44 74 56C68 46 62 34 58 26Z', 0.6);
    }],
  ];
  function glow(s, x, y, r, c, o) { return C(x, y, r, s.rg([[0, c, o === undefined ? 0.7 : o], [1, c, 0]], 0.5, 0.5, 0.5)); }

  FM.decks.register({
    id: 'ocean',
    name: 'Ocean Friends',
    blurb: 'Cute critters from reef, shore and deep blue.',
    accent: '#2fb8c8',
    faceBg: 'linear-gradient(170deg, #eafcfc 0%, #c9eef2 50%, #f4e7c8 100%)',
    fullBleed: false,
    build() {
      return F.map(([key, label, bubbles, draw]) => ({ key, label, svg: build((s) => sea(s, bubbles) + draw(s)) }));
    },
  });
})();
