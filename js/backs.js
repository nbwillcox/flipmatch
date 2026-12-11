/* FlipMatch - card backs. FM.backs = 10 original card-back styles, all generated in code.
   Each back: full-bleed base, an inset border frame, an intricate repeating pattern and a centre emblem.
   viewBox 0 0 120 160 (3:4), rendered through an <img> blob URL with object-fit: cover; CSS rounds the corners.
   Same SVG rules as the deck faces: no text, scripts, images or external references. See DESIGN.md "Card backs". */
window.FM = window.FM || {};
(function () {
  'use strict';

  /* ---------- small helpers ---------- */
  const n = (v) => String(Math.round(v * 100) / 100);
  const rad = (d) => d * Math.PI / 180;
  const pt = (cx, cy, r, deg) => n(cx + r * Math.cos(rad(deg))) + ' ' + n(cy + r * Math.sin(rad(deg)));
  const poly = (cx, cy, k, r, rot) => { const a = []; for (let i = 0; i < k; i++) a.push(pt(cx, cy, r, rot + i * 360 / k)); return 'M' + a.join('L') + 'Z'; };
  const star = (cx, cy, k, ro, ri, rot) => { const a = []; for (let i = 0; i < 2 * k; i++) a.push(pt(cx, cy, i % 2 ? ri : ro, rot + i * 180 / k)); return 'M' + a.join('L') + 'Z'; };
  const sparkle = (x, y, s, c) => {
    const k = s * (c || 0.17);
    return `M${n(x)} ${n(y - s)}Q${n(x + k)} ${n(y - k)} ${n(x + s)} ${n(y)}Q${n(x + k)} ${n(y + k)} ${n(x)} ${n(y + s)}Q${n(x - k)} ${n(y + k)} ${n(x - s)} ${n(y)}Q${n(x - k)} ${n(y - k)} ${n(x)} ${n(y - s)}Z`;
  };
  const dot = (x, y, r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`;
  const hex2 = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
  const mix = (a, b, t) => { const A = hex2(a), B = hex2(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  /* deterministic PRNG (mulberry32) for the scattered starfield */
  const prng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  /* the four corners of the card from one top-left ornament <g id="..."> in <defs> */
  const corners = (id) => `<use href="#${id}"/><use href="#${id}" transform="matrix(-1 0 0 1 120 0)"/><use href="#${id}" transform="matrix(1 0 0 -1 0 160)"/><use href="#${id}" transform="matrix(-1 0 0 -1 120 160)"/>`;
  /* left/right mirror pair around x = 0 (use inside a translated group) */
  const pair = (d, attrs) => `<path d="${d}" ${attrs}/><path d="${d}" ${attrs} transform="scale(-1 1)"/>`;
  const vgrad = (id, stops, x2, y2) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2 || 0}" y2="${y2 === undefined ? 1 : y2}">` + stops.map((s) => `<stop offset="${s[0]}" stop-color="${s[1]}"${s[2] !== undefined ? ` stop-opacity="${s[2]}"` : ''}/>`).join('') + '</linearGradient>';
  const ugrad = (id, stops) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="160">` + stops.map((s) => `<stop offset="${s[0]}" stop-color="${s[1]}"/>`).join('') + '</linearGradient>';
  const rgrad = (id, stops, extra) => `<radialGradient id="${id}" ${extra || ''}>` + stops.map((s) => `<stop offset="${s[0]}" stop-color="${s[1]}"${s[2] !== undefined ? ` stop-opacity="${s[2]}"` : ''}/>`).join('') + '</radialGradient>';
  const GOLD = [[0, '#fbe9b0'], [0.45, '#dcae55'], [0.7, '#c08a36'], [1, '#f1d487']];

  /* shared finish: soft vignette + a faint printed-card sheen */
  const wrap = (defs, body, vig) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160"><defs>' + defs +
    rgrad('fv', [[0.55, '#000', 0], [1, '#000', vig === undefined ? 0.3 : vig]], 'cx=".5" cy=".5" r=".72"') +
    vgrad('fg', [[0, '#fff', 0.2], [0.35, '#fff', 0.05], [0.55, '#fff', 0]], 0.85, 1) +
    '</defs>' + body + '<rect width="120" height="160" fill="url(#fv)"/><rect width="120" height="160" fill="url(#fg)"/></svg>';

  /* ---------- 1. Classic Crimson: double-line diamond lattice, cream frame, diamond rosette ---------- */
  function classicCrimson() {
    const C = '#f4e3bf', D = '#5c0714', G = '#e6bd6a';
    const petal = (len, w) => `M0 -2C${n(w)} ${n(-len * 0.32)} ${n(w * 1.1)} ${n(-len * 0.68)} 0 ${n(-len)}C${n(-w * 1.1)} ${n(-len * 0.68)} ${n(-w)} ${n(-len * 0.32)} 0 -2Z`;
    const rh = (hw, hh) => `M60 ${n(80 - hh)}L${n(60 + hw)} 80L60 ${n(80 + hh)}L${n(60 - hw)} 80Z`;
    let ros = '';
    [[0, 25, 5.2], [180, 25, 5.2], [90, 16, 4.4], [270, 16, 4.4]].forEach(([a, l, w]) => { ros += `<path d="${petal(l, w)}" transform="rotate(${a})" fill="${C}"/><path d="${petal(l * 0.62, w * 0.42)}" transform="rotate(${a})" fill="${D}" opacity=".55"/>`; });
    [45, 135, 225, 315].forEach((a) => { ros += `<path d="${petal(11, 2.8)}" transform="rotate(${a})" fill="${G}"/>`; });
    const defs = ugrad('b', [[0, '#b5263c'], [0.5, '#9b1a2f'], [1, '#7a0e21']]) +
      `<pattern id="p" width="11" height="11" x="5" y="3" patternUnits="userSpaceOnUse">` +
      `<path d="M0 0L11 11M11 0L0 11" stroke="${C}" stroke-width="2.3"/><path d="M0 0L11 11M11 0L0 11" stroke="${D}" stroke-width=".85"/>` +
      `<path d="M5.5 -1.6L7.1 0L5.5 1.6L3.9 0ZM5.5 9.4L7.1 11L5.5 12.6L3.9 11ZM-1.6 5.5L0 3.9L1.6 5.5L0 7.1ZM9.4 5.5L11 3.9L12.6 5.5L11 7.1Z" fill="${C}" opacity=".42"/>` +
      `<path d="${dot(5.5, 5.5, 1.3)}${dot(0, 0, 1.3)}${dot(11, 0, 1.3)}${dot(0, 11, 1.3)}${dot(11, 11, 1.3)}" fill="${G}"/></pattern>` +
      `<g id="c"><path d="M9 9H23A14 14 0 0 1 9 23Z" fill="url(#b)" stroke="${C}" stroke-width="1.1"/><path d="M9 18.5A9.5 9.5 0 0 0 18.5 9" fill="none" stroke="${C}" stroke-width=".6"/><path d="${dot(12.6, 12.6, 1.7)}" fill="${G}"/></g>`;
    const body = `<rect width="120" height="160" fill="url(#b)"/>` +
      `<rect x="9" y="9" width="102" height="142" fill="url(#p)"/>` + corners('c') +
      `<rect x="4.6" y="4.6" width="110.8" height="150.8" rx="4.5" fill="none" stroke="${C}" stroke-width="2.3"/>` +
      `<rect x="9" y="9" width="102" height="142" rx="1.5" fill="none" stroke="${C}" stroke-width=".9"/>` +
      `<path d="${rh(30, 43)}" fill="url(#b)" stroke="${C}" stroke-width="2.4"/>` +
      `<path d="${rh(25, 36)}" fill="none" stroke="${G}" stroke-width=".7"/>` +
      `<path d="${dot(60, 37, 2.2)}${dot(90, 80, 2.2)}${dot(60, 123, 2.2)}${dot(30, 80, 2.2)}" fill="${C}"/>` +
      `<g transform="translate(60 80)">${ros}<circle r="4.3" fill="${D}" stroke="${G}" stroke-width="1.1"/><circle r="1.6" fill="${C}"/></g>`;
    return wrap(defs, body);
  }

  /* ---------- 2. Royal Navy Damask: ogee trellis with tone-on-tone fleurons, gold cartouche ---------- */
  function royalDamask() {
    const G = '#e3c27a', M = '#30539c';
    const fleur = 'M0 -7C2.2 -4.4 2.2 -1.8 0 1C-2.2 -1.8 -2.2 -4.4 0 -7Z' + 'M-2.6 1.9H2.6V3.1H-2.6Z' + 'M0 3.8C1.5 5 1.5 6.6 0 8.2C-1.5 6.6 -1.5 5 0 3.8Z';
    const curl = 'M1 1.4C2.4 -1.6 5.6 -2.2 6.2 .5C6.6 2 5.4 3.2 4 2.6C4.9 2.1 4.8 .9 4 .8C3 .7 2.1 1.6 1.7 2.4Z';
    const big = 'M0 -16C4.6 -11 5.6 -4 1.9 2.2H-1.9C-5.6 -4 -4.6 -11 0 -16Z' + 'M-1.9 5.6H1.9C2.1 9.4 1.3 12.4 0 15C-1.3 12.4 -2.1 9.4 -1.9 5.6Z';
    const bigSide = 'M2.5 1.8C3 -5.6 8.6 -10.8 12.2 -7.2C14.9 -4.5 13.2 -.1 10.1 .3C11.6 -1.4 11.2 -4.1 9.3 -4.5C6.6 -5.1 4.7 -1.8 4.7 2.2Z' + 'M2.8 5.6C5.8 6 9 8.4 9.4 12C7.3 10.4 4.8 9.8 2.5 10Z';
    let beads = '';
    for (let i = 0; i < 24; i++) { const a = rad(i * 15); beads += dot(60 + 27.6 * Math.cos(a), 80 + 35.6 * Math.sin(a), 1.05); }
    const defs = ugrad('b', [[0, '#1d3c80'], [0.55, '#142d66'], [1, '#0b1b45']]) + vgrad('g', GOLD) + ugrad('gu', GOLD) +
      `<g id="m"><path d="${fleur}" fill="${M}"/>${pair(curl, `fill="${M}"`)}</g>` +
      `<pattern id="p" width="24" height="32" patternUnits="userSpaceOnUse">` +
      `<path d="M12 0C12 6 0 10 0 16C0 22 12 26 12 32M12 0C12 6 24 10 24 16C24 22 12 26 12 32" fill="none" stroke="#27468b" stroke-width="2.6"/>` +
      `<path d="M12 0C12 6 0 10 0 16C0 22 12 26 12 32M12 0C12 6 24 10 24 16C24 22 12 26 12 32" fill="none" stroke="#a8bce8" stroke-width=".45" opacity=".6"/>` +
      `<use href="#m" x="12" y="16"/><use href="#m"/><use href="#m" x="24"/><use href="#m" y="32"/><use href="#m" x="24" y="32"/>` +
      `<path d="${dot(12, 0, 1.5)}${dot(12, 32, 1.5)}${dot(0, 16, 1.5)}${dot(24, 16, 1.5)}" fill="${G}" opacity=".8"/></pattern>` +
      `<g id="c" fill="none" stroke="url(#gu)"><path d="M10 30V15A5 5 0 0 1 15 10H30" stroke-width="1.1"/><path d="M13.5 24V17.5A4 4 0 0 1 17.5 13.5H24" stroke-width=".5"/><path d="M18 15.5L20.5 18L18 20.5L15.5 18Z" fill="url(#gu)" stroke="none"/></g>`;
    const body = `<rect width="120" height="160" fill="url(#b)"/>` +
      `<rect x="9.5" y="9.5" width="101" height="141" fill="url(#p)"/>` + corners('c') +
      `<rect x="5" y="5" width="110" height="150" rx="4.2" fill="none" stroke="url(#gu)" stroke-width="1.9"/>` +
      `<rect x="8" y="8" width="104" height="144" rx="2.4" fill="none" stroke="${G}" stroke-width=".55"/>` +
      `<ellipse cx="60" cy="80" rx="30.5" ry="38.5" fill="url(#b)"/>` +
      `<path d="${beads}" fill="${G}"/>` +
      `<ellipse cx="60" cy="80" rx="24.5" ry="32.5" fill="url(#b)" stroke="url(#gu)" stroke-width="2.4"/>` +
      `<ellipse cx="60" cy="80" rx="20.6" ry="28.6" fill="none" stroke="${G}" stroke-width=".6"/>` +
      `<g transform="translate(60 80)" stroke="#7a5418" stroke-width=".35"><path d="${big}" fill="url(#g)"/>${pair(bigSide, 'fill="url(#g)"')}<path d="M-7.6 2.2H7.6V5.6H-7.6Z" fill="url(#g)"/></g>`;
    return wrap(defs, body);
  }

  /* ---------- 3. Emerald Filigree: interlocking gold rings, scrolled corners, faceted gem rosette ---------- */
  function emeraldFiligree() {
    const G = '#e2bf6e';
    const arcs = 'M12 0A12 12 0 0 1 0 12M12 0A12 12 0 0 0 0 12M0 0A12 12 0 0 0 12 12M0 0A12 12 0 0 1 12 12';
    const lens = 'M12 0A12 12 0 0 1 0 12A12 12 0 0 1 12 0ZM0 0A12 12 0 0 0 12 12A12 12 0 0 0 0 0Z';
    let lobes = '', insets = '', studs = '';
    for (let i = 0; i < 8; i++) {
      const a = rad(i * 45 + 22.5), b = rad(i * 45);
      lobes += dot(60 + 21 * Math.cos(a), 80 + 21 * Math.sin(a), 7.2);
      insets += dot(60 + 23.6 * Math.cos(a), 80 + 23.6 * Math.sin(a), 2.3);
      studs += dot(60 + 29.6 * Math.cos(b), 80 + 29.6 * Math.sin(b), 1.15);
    }
    /* octagonal step-cut gem lit from the top-left */
    const O = [], T = [];
    for (let i = 0; i < 8; i++) { const a = i * 45 + 22.5; O.push([60 + 13 * Math.cos(rad(a)), 80 + 13 * Math.sin(rad(a))]); T.push([60 + 7.4 * Math.cos(rad(a)), 80 + 7.4 * Math.sin(rad(a))]); }
    let gem = '';
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8, mid = i * 45 + 45, lit = 0.5 + 0.5 * Math.cos(rad(mid - 225));
      gem += `<path d="M${n(O[i][0])} ${n(O[i][1])}L${n(O[j][0])} ${n(O[j][1])}L${n(T[j][0])} ${n(T[j][1])}L${n(T[i][0])} ${n(T[i][1])}Z" fill="${mix('#05482d', '#6ff0b8', lit)}"/>`;
    }
    const defs = rgrad('b', [[0, '#1a9466'], [0.55, '#0c5f3f'], [1, '#05341f']], 'gradientUnits="userSpaceOnUse" cx="60" cy="80" r="100"') +
      vgrad('g', GOLD) + ugrad('gu', GOLD) + rgrad('t', [[0, '#c4ffe4'], [0.5, '#54dba0'], [1, '#17985f']], 'cx=".35" cy=".3" r=".8"') +
      `<pattern id="p" width="12" height="12" y="8" patternUnits="userSpaceOnUse"><path d="${lens}" fill="#2aa774" opacity=".28"/>` +
      `<path d="${arcs}" fill="none" stroke="${G}" stroke-width=".6"/><path d="${dot(6, 6, 0.9)}${dot(0, 0, 1.25)}${dot(12, 0, 1.25)}${dot(0, 12, 1.25)}${dot(12, 12, 1.25)}" fill="${G}"/></pattern>` +
      `<g id="cs"><path d="M10.5 10.5C17 10 25 10.4 29.5 13.4C32.6 15.6 31.2 19.8 28 19.3C25.6 18.9 25.8 15.8 28 15.8"/><path d="M10.5 10.5C10 17 10.4 25 13.4 29.5C15.6 32.6 19.8 31.2 19.3 28C18.9 25.6 15.8 25.8 15.8 28"/><path d="M10.5 10.5C14 12.2 17.6 16 19 20.4C15 19.6 11.8 15 10.5 10.5Z"/></g>` +
      `<g id="c" stroke-linecap="round" stroke-linejoin="round"><use href="#cs" fill="#07432a" stroke="#07432a" stroke-width="3.2"/><use href="#cs" fill="none" stroke="url(#gu)" stroke-width="1"/>` +
      `<path d="M10.5 10.5C14 12.2 17.6 16 19 20.4C15 19.6 11.8 15 10.5 10.5Z" fill="url(#gu)"/><path d="${dot(10.8, 10.8, 2.1)}" fill="url(#gu)" stroke="#07432a" stroke-width=".6"/><path d="${dot(28, 17.6, 0.9)}${dot(17.6, 28, 0.9)}" fill="url(#gu)"/></g>`;
    const body = `<rect width="120" height="160" fill="url(#b)"/>` +
      `<rect x="9.5" y="9.5" width="101" height="141" fill="url(#p)"/>` + corners('c') +
      `<rect x="5" y="5" width="110" height="150" rx="4.2" fill="none" stroke="url(#gu)" stroke-width="1.8"/>` +
      `<rect x="9.5" y="9.5" width="101" height="141" rx="1.5" fill="none" stroke="${G}" stroke-width=".6"/>` +
      `<circle cx="60" cy="80" r="33" fill="url(#b)"/><path d="${studs}" fill="${G}"/>` +
      `<path d="${lobes}${dot(60, 80, 21)}" fill="url(#g)"/>` +
      `<path d="${insets}" fill="#0b6644" stroke="#8d6a22" stroke-width=".45"/>` +
      `<circle cx="60" cy="80" r="17.6" fill="#08482f" stroke="#fff0c4" stroke-width=".5" stroke-opacity=".7"/>` +
      gem + `<path d="${poly(60, 80, 8, 7.4, 22.5)}" fill="url(#t)"/>` +
      `<path d="${poly(60, 80, 8, 13, 22.5)}" fill="none" stroke="url(#g)" stroke-width="1.2"/>` +
      `<ellipse cx="57.4" cy="77" rx="2.6" ry="1.4" transform="rotate(-35 57.4 77)" fill="#fff" opacity=".55"/>`;
    return wrap(defs, body);
  }

  /* ---------- 4. Art Deco Sunburst: black and gold rays, stepped frame, spires and sun disc ---------- */
  function decoSunburst() {
    const G = '#dcb463', K = '#0e0d0b';
    const step = (i, s) => { const a = i, b = 120 - i, c = i, d = 160 - i; return `M${n(a + 2 * s)} ${n(c)}H${n(b - 2 * s)}V${n(c + s)}H${n(b - s)}V${n(c + 2 * s)}H${n(b)}V${n(d - 2 * s)}H${n(b - s)}V${n(d - s)}H${n(b - 2 * s)}V${n(d)}H${n(a + 2 * s)}V${n(d - s)}H${n(a + s)}V${n(d - 2 * s)}H${n(a)}V${n(c + 2 * s)}H${n(a + s)}V${n(c + s)}H${n(a + 2 * s)}Z`; };
    let rays = '', lines = '', sun = '';
    for (let i = 0; i < 48; i += 2) { const a0 = i * 7.5 - 90 - 3.75, a1 = a0 + 7.5; rays += `M60 80L${pt(60, 80, 112, a0)}L${pt(60, 80, 112, a1)}Z`; }
    for (let i = 0; i < 48; i++) { const a = i * 7.5 - 90 - 3.75; lines += `M${pt(60, 80, 30, a)}L${pt(60, 80, 112, a)}`; }
    for (let i = 0; i < 32; i++) { const a = i * 11.25 - 90, L = i % 2 ? 17.5 : 21.5; sun += `M${pt(60, 80, 11.6, a - 3.2)}L${pt(60, 80, L, a)}L${pt(60, 80, 11.6, a + 3.2)}Z`; }
    const spire = (y0, dir) => {
      const t = (v) => n(80 + (v - 80) * dir);
      return `<path d="M60 ${t(y0)}V${t(52)}M55.5 ${t(y0 + 9)}V${t(52)}M64.5 ${t(y0 + 9)}V${t(52)}" stroke="url(#gu)" stroke-width=".8"/>` +
        `<path d="M60 ${t(y0 - 4)}L62.8 ${t(y0)}L60 ${t(y0 + 4)}L57.2 ${t(y0)}ZM55.5 ${t(y0 + 6.4)}L57.2 ${t(y0 + 9)}L55.5 ${t(y0 + 11.6)}L53.8 ${t(y0 + 9)}ZM64.5 ${t(y0 + 6.4)}L66.2 ${t(y0 + 9)}L64.5 ${t(y0 + 11.6)}L62.8 ${t(y0 + 9)}Z" fill="url(#gu)"/>`;
    };
    const defs = ugrad('gu', GOLD) + rgrad('sg', [[0, '#fff6d2'], [0.45, '#eac46a'], [1, '#a5722a']], 'cx=".42" cy=".38" r=".7"') +
      rgrad('rg', [[0, '#4a3c1f'], [0.5, '#2a2315'], [1, '#17140f']], 'gradientUnits="userSpaceOnUse" cx="60" cy="80" r="100"') +
      `<clipPath id="cp"><path d="${step(8.5, 4.5)}"/></clipPath>`;
    const body = `<rect width="120" height="160" fill="${K}"/>` +
      `<g clip-path="url(#cp)"><rect width="120" height="160" fill="#14120e"/><path d="${rays}" fill="url(#rg)"/><path d="${lines}" stroke="${G}" stroke-width=".22" opacity=".45"/></g>` +
      `<path d="${step(5, 4.5)}" fill="none" stroke="url(#gu)" stroke-width="1.7"/>` +
      `<path d="${step(8.5, 4.5)}" fill="none" stroke="${G}" stroke-width=".6"/>` +
      `<path d="M7.6 5.4L9.8 7.6L7.6 9.8L5.4 7.6ZM112.4 5.4L114.6 7.6L112.4 9.8L110.2 7.6ZM7.6 150.2L9.8 152.4L7.6 154.6L5.4 152.4ZM112.4 150.2L114.6 152.4L112.4 154.6L110.2 152.4Z" fill="url(#gu)"/>` +
      spire(24, 1) + spire(24, -1) +
      `<circle cx="60" cy="80" r="27" fill="${K}" stroke="url(#gu)" stroke-width="1.6"/>` +
      `<circle cx="60" cy="80" r="23.8" fill="none" stroke="${G}" stroke-width=".5"/>` +
      `<path d="${sun}" fill="url(#gu)"/>` +
      `<circle cx="60" cy="80" r="10.6" fill="url(#sg)"/><circle cx="60" cy="80" r="7.4" fill="none" stroke="#8d6324" stroke-width=".55"/><circle cx="60" cy="80" r="4" fill="none" stroke="#8d6324" stroke-width=".45"/>`;
    return wrap(defs, body, 0.2);
  }

  /* ---------- 5. Celestial Night: starfield and milky way, astrolabe ring, crescent moon and star ---------- */
  function celestial() {
    const G = '#e8c977', rnd = prng(20260412);
    const buckets = ['', '', ''];
    let sparks = '';
    for (let i = 0; i < 120; i++) {
      const x = 10 + rnd() * 100, y = 10 + rnd() * 140, r = 0.22 + rnd() * rnd() * 0.75, b = Math.floor(rnd() * 3);
      if (Math.hypot(x - 60, y - 80) < 33) continue;
      buckets[b] += dot(x, y, r);
    }
    for (let i = 0, k = 0; i < 60 && k < 13; i++) {
      const x = 14 + rnd() * 92, y = 14 + rnd() * 132, s = 1.5 + rnd() * 1.9;
      if (Math.hypot(x - 60, y - 80) < 38) continue;
      sparks += sparkle(x, y, s); k++;
    }
    let ticks = '';
    for (let i = 0; i < 72; i++) { const a = i * 5, L = i % 6 === 0 ? 3.6 : i % 2 === 0 ? 2.2 : 1.2; ticks += `M${pt(60, 80, 25.4, a)}L${pt(60, 80, 25.4 - L, a)}`; }
    const cs = (x, y) => `<path d="${dot(x, y, 2.6)}" fill="#0c1640"/><path d="${sparkle(x, y, 4.4)}" fill="url(#gu)"/>`;
    const defs = rgrad('b', [[0, '#27468f'], [0.45, '#142659'], [1, '#060c27']], 'gradientUnits="userSpaceOnUse" cx="60" cy="72" r="105"') +
      rgrad('mw', [[0, '#b9c9ff', 0.26], [0.5, '#8ea6f0', 0.1], [1, '#8ea6f0', 0]]) +
      rgrad('gl', [[0, '#ffeab0', 0.38], [0.6, '#ffeab0', 0.08], [1, '#ffeab0', 0]]) +
      vgrad('g', GOLD) + ugrad('gu', GOLD) +
      `<mask id="cm"><circle cx="57.5" cy="80" r="15.8" fill="#fff"/><circle cx="64.4" cy="75.2" r="13.2" fill="#000"/></mask>`;
    const body = `<rect width="120" height="160" fill="url(#b)"/>` +
      `<ellipse cx="60" cy="80" rx="88" ry="19" transform="rotate(-36 60 80)" fill="url(#mw)"/>` +
      `<ellipse cx="60" cy="80" rx="60" ry="8" transform="rotate(-36 60 80)" fill="url(#mw)"/>` +
      `<path d="${buckets[0]}" fill="#fff8e2" opacity=".45"/><path d="${buckets[1]}" fill="#fff8e2" opacity=".75"/><path d="${buckets[2]}" fill="#fff8e2"/>` +
      `<path d="${sparks}" fill="${G}"/>` +
      `<rect x="5.5" y="5.5" width="109" height="149" rx="4" fill="none" stroke="url(#gu)" stroke-width="1.2"/>` +
      `<rect x="8.4" y="8.4" width="103.2" height="143.2" rx="2.2" fill="none" stroke="${G}" stroke-width=".45"/>` +
      cs(8.4, 8.4) + cs(111.6, 8.4) + cs(8.4, 151.6) + cs(111.6, 151.6) +
      `<path d="M60 3.4L62.1 5.5L60 7.6L57.9 5.5ZM60 152.4L62.1 154.5L60 156.6L57.9 154.5ZM5.5 77.9L7.6 80L5.5 82.1L3.4 80ZM114.5 77.9L116.6 80L114.5 82.1L112.4 80Z" fill="url(#gu)"/>` +
      `<g fill="none" stroke="${G}" stroke-width=".35" opacity=".5"><ellipse cx="60" cy="80" rx="44" ry="44"/><ellipse cx="60" cy="80" rx="47" ry="62" stroke-dasharray=".8 2.2"/></g>` +
      `<path d="${dot(60 + 44 * Math.cos(rad(-38)), 80 + 44 * Math.sin(rad(-38)), 1.7)}${dot(60 + 44 * Math.cos(rad(150)), 80 + 44 * Math.sin(rad(150)), 1.2)}${dot(60 + 47 * Math.cos(rad(64)), 80 + 62 * Math.sin(rad(64)), 1.4)}" fill="#f2d68e"/>` +
      `<circle cx="60" cy="80" r="36" fill="url(#gl)"/>` +
      `<circle cx="60" cy="80" r="25.4" fill="#0a1238" fill-opacity=".55" stroke="url(#gu)" stroke-width="1"/>` +
      `<path d="${ticks}" stroke="${G}" stroke-width=".45"/><circle cx="60" cy="80" r="20.6" fill="none" stroke="${G}" stroke-width=".4"/>` +
      `<circle cx="57.5" cy="80" r="15.8" fill="url(#g)" mask="url(#cm)"/>` +
      `<path d="${star(66.2, 77.4, 5, 5, 2.1, -90)}" fill="#fff1c8"/>` +
      `<path d="${sparkle(72.4, 87.2, 2.1)}${sparkle(63.4, 68.6, 1.5)}" fill="#fff1c8"/>`;
    return wrap(defs, body, 0.25);
  }

  /* ---------- 6. Seigaiha Waves: overlapping wave fans, teal and cream, wave-crest crest ---------- */
  function seigaiha() {
    const C = '#f1ead7', T1 = '#16858e', T2 = '#0e6a75', T0 = '#0a4c55';
    const fan = `<g id="s" stroke="${C}" stroke-width=".6"><circle r="10" fill="${T1}"/><circle r="7.5" fill="${T2}"/><circle r="5" fill="${T1}"/><circle r="2.5" fill="${T2}"/></g>`;
    const defs = fan + `<pattern id="p" width="20" height="10" patternUnits="userSpaceOnUse"><use href="#s"/><use href="#s" x="20"/><use href="#s" x="10" y="5"/><use href="#s" y="10"/><use href="#s" x="20" y="10"/><use href="#s" x="10" y="15"/></pattern>` +
      `<clipPath id="ec"><circle cx="60" cy="80" r="18.4"/></clipPath>` +
      `<g id="c"><path d="M9.5 9.5H21A11.5 11.5 0 0 1 9.5 21Z" fill="${T0}" stroke="${C}" stroke-width=".9"/><path d="M9.5 16.5A7 7 0 0 0 16.5 9.5" fill="none" stroke="${C}" stroke-width=".7"/><path d="M9.5 12.8A3.3 3.3 0 0 0 12.8 9.5" fill="none" stroke="${C}" stroke-width=".7"/></g>`;
    const wave = `<g clip-path="url(#ec)"><g transform="translate(60 80)">` +
      `<path d="M-20 3C-14 -5 -6 -11.5 3 -11.5C10 -11.5 14.6 -7 14 -1.6C13.4 3 8.4 4.6 5.6 1.6C3.4 -.8 5 -4.6 8.2 -3.6C5.4 -7.6 -2.6 -6.4 -7.6 .4C-11 5 -12.4 11 -12.6 20H-20Z" fill="${T2}"/>` +
      `<path d="M-15.6 2.6C-10.6 -3.8 -4.6 -8.6 2.6 -9.2M-13 7.4C-9.4 1.6 -5.2 -2.6 .4 -4.4" fill="none" stroke="${C}" stroke-width=".8" stroke-linecap="round"/>` +
      `<path d="M-20 11C-12 5.4 -2 4.2 7 7.4C12 9.2 16.4 12.6 20 17V20H-20Z" fill="${T1}"/>` +
      `<path d="M-20 15.6C-11 11 0 10.2 9.4 13.4C13.6 14.8 17 17 20 19.6V22H-20Z" fill="${T0}"/></g></g>`;
    const body = `<rect width="120" height="160" fill="${T0}"/>` +
      `<rect x="9.5" y="9.5" width="101" height="141" fill="url(#p)"/>` + corners('c') +
      `<rect x="5" y="5" width="110" height="150" rx="4.2" fill="none" stroke="${C}" stroke-width="2"/>` +
      `<rect x="9.5" y="9.5" width="101" height="141" rx="1.2" fill="none" stroke="${C}" stroke-width=".8"/>` +
      `<circle cx="60" cy="80" r="25.5" fill="${T0}" stroke="${C}" stroke-width="2.2"/>` +
      `<circle cx="60" cy="80" r="22" fill="none" stroke="${C}" stroke-width=".55" stroke-dasharray="1.2 1.6"/>` +
      `<circle cx="60" cy="80" r="18.4" fill="${C}"/>` + wave;
    return wrap(defs, body);
  }

  /* ---------- 7. Highland Tartan: woven plaid sett with twill, cream border, buckled thistle badge ---------- */
  function tartan() {
    const sett = [['#1c2a57', 0, 11], ['#1c2a57', 29, 11], ['#121212', 13, 2], ['#b4283a', 19, 2], ['#121212', 25, 2], ['#e4bd4f', 0, 0.6], ['#e4bd4f', 39.4, 0.6]];
    let v = '', h = '';
    sett.forEach(([c, s, w]) => { v += `<rect x="${s}" width="${w}" height="40" fill="${c}"/>`; h += `<rect y="${s}" width="40" height="${w}" fill="${c}"/>`; });
    let spikes = '';
    for (let i = -5; i <= 5; i++) { const a = -90 + i * 11; spikes += `M${pt(60, 78.4, 4.2, a)}L${pt(60, 78.4, 12.2 - Math.abs(i) * 0.35, a)}`; }
    let cross = '';
    for (let k = -3; k <= 3; k++) cross += `M${n(53 + k * 2.4)} 79L${n(59 + k * 2.4)} 87M${n(67 - k * 2.4)} 79L${n(61 - k * 2.4)} 87`;
    const leaf = 'M0 12C-4.2 10.6 -8 12.4 -11.6 8.6C-9 8.4 -8 6.6 -8.6 4.6C-6 6.4 -3.6 6.4 -2.6 4.4C-1.6 7.4 -.8 9.6 0 10.6Z';
    const defs = `<pattern id="t" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#22553a"/><g opacity=".62">${v}</g><g opacity=".58">${h}</g></pattern>` +
      `<pattern id="tw" width="2" height="2" patternUnits="userSpaceOnUse"><path d="M-.5 .5L.5 -.5M0 2L2 0M1.5 2.5L2.5 1.5" stroke="#000" stroke-width=".55" opacity=".28"/></pattern>` +
      vgrad('g', GOLD) + ugrad('gu', GOLD) + rgrad('cr', [[0, '#fbf5e4'], [1, '#e7dcbd']], 'cx=".45" cy=".4" r=".7"') +
      `<clipPath id="ic"><circle cx="60" cy="80" r="17.2"/></clipPath><clipPath id="cx"><path d="M52.2 79.6C52.4 86 56 89 60 89C64 89 67.6 86 67.8 79.6Z"/></clipPath>`;
    const body = `<rect width="120" height="160" fill="#efe5cb"/>` +
      `<rect x="4" y="4" width="112" height="152" rx="3.6" fill="none" stroke="#1f4a33" stroke-width="1.3"/>` +
      `<rect x="6.3" y="6.3" width="107.4" height="147.4" rx="2.4" fill="none" stroke="#b4283a" stroke-width=".6"/>` +
      `<rect x="8.5" y="8.5" width="103" height="143" fill="url(#t)"/><rect x="8.5" y="8.5" width="103" height="143" fill="url(#tw)"/>` +
      `<rect x="8.5" y="8.5" width="103" height="143" fill="none" stroke="#173b28" stroke-width="1.2"/>` +
      `<circle cx="60" cy="80" r="27.6" fill="#000" opacity=".25"/>` +
      `<circle cx="60" cy="80" r="25.6" fill="#3a2614" stroke="url(#g)" stroke-width="1.5"/>` +
      `<circle cx="60" cy="80" r="21.6" fill="none" stroke="#d9b566" stroke-width=".55" stroke-dasharray="1.6 1.3"/>` +
      `<circle cx="60" cy="80" r="17.8" fill="url(#cr)" stroke="url(#g)" stroke-width="1.3"/>` +
      `<g transform="translate(34.6 80)"><rect x="-4.6" y="-7.2" width="9.2" height="14.4" rx="2" fill="url(#g)" stroke="#6d4a17" stroke-width=".4"/><rect x="-2.2" y="-4.8" width="4.4" height="9.6" rx=".8" fill="#3a2614"/><rect x="-.5" y="-5.4" width="1" height="10.8" fill="#f6e2a2"/></g>` +
      `<g clip-path="url(#ic)"><path d="M60 98V84" stroke="#3f6b3a" stroke-width="1.6"/>` +
      `<g transform="translate(60 84)">${pair(leaf, 'fill="#4c7d43"')}</g>` +
      `<path d="M52.2 79.6C52.4 86 56 89 60 89C64 89 67.6 86 67.8 79.6Z" fill="#4f8146"/><path d="${cross}" stroke="#2e5a2a" stroke-width=".5" clip-path="url(#cx)"/>` +
      `<path d="${spikes}" stroke="#8a4cae" stroke-width="1.5" stroke-linecap="round"/>` +
      `<path d="M53.4 79.8C53.8 74 56.6 71 60 70.6C63.4 71 66.2 74 66.6 79.8Z" fill="#74399a"/>` +
      `<path d="M52 79.6H68" stroke="#3c6d36" stroke-width="1.4" stroke-linecap="round"/></g>`;
    return wrap(defs, body, 0.25);
  }

  /* ---------- 8. Botanical Wreath: tossed leaf sprigs on sage, laurel wreath with berries ---------- */
  function botanical() {
    const C = '#f6f0df', L1 = '#2f5a37', L2 = '#4d7a50', L3 = '#6f9a6c', R = 24;
    const leafD = 'M0 0C2 -2.4 6.2 -2.7 9 0C6.2 2.7 2 2.4 0 0Z';
    const vein = 'M.8 0H7.6';
    let wreath = '', berries = '';
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < 11; i++) {
        const sgn = side ? -1 : 1, th = side ? 76 - i * 15 : 104 + i * 15, s = 1.32 - i * 0.04;
        const p = pt(60, 80, R, th), tan = th + 90 * sgn;
        wreath += `<use href="#lv" transform="translate(${p}) rotate(${n(tan - 40 * sgn)}) scale(${n(s)})" fill="${i % 2 ? L1 : L2}"/>`;
        wreath += `<use href="#lv" transform="translate(${p}) rotate(${n(tan + 42 * sgn)}) scale(${n(s * 0.84)})" fill="${i % 2 ? L2 : L3}"/>`;
        if (i % 3 === 1) berries += dot(60 + (R + 5.6) * Math.cos(rad(th + 6 * sgn)), 80 + (R + 5.6) * Math.sin(rad(th + 6 * sgn)), 1.6);
      }
    }
    const sprig = `<path d="M0 6C.4 2 .2 -2 0 -6" fill="none" stroke="#b4ccb0" stroke-width=".6"/>` +
      `<use href="#l" transform="translate(0 3.4) rotate(-145) scale(.62)"/><use href="#l" transform="translate(0 3.4) rotate(-35) scale(.62)"/>` +
      `<use href="#l" transform="translate(0 -.4) rotate(-145) scale(.58)"/><use href="#l" transform="translate(0 -.4) rotate(-35) scale(.58)"/>` +
      `<use href="#l" transform="translate(0 -5.6) rotate(-90) scale(.55)"/>`;
    let knot = '';
    for (let i = 0; i < 8; i++) knot += `<use href="#lv" transform="translate(60 80) rotate(${i * 45 - 90}) scale(${i % 2 ? 0.66 : 1.08})" fill="${i % 2 ? L3 : L2}"/>`;
    const bowL = 'M0 0C-3 -3.6 -8 -4 -8.4 -1C-8.8 2 -3.6 1.8 0 0Z', tailL = 'M-.6 .6C-2.4 3.4 -4 6 -6.4 8.4L-4.4 8.6L-3.8 10.6C-2 7.6 -.8 4.6 .6 1Z';
    const defs = ugrad('b', [[0, '#87a786'], [0.6, '#6f9172'], [1, '#56785d']]) + ugrad('gu', [[0, '#fbf5e4'], [1, '#e6dbbd']]) +
      vgrad('rb', [[0, '#f8e7b4'], [1, '#d6ad5d']]) +
      `<path id="l" d="${leafD}"/><g id="lv"><path d="${leafD}"/><path d="${vein}" stroke="#d9e6cf" stroke-width=".35" opacity=".55"/></g>` +
      `<g id="sp" fill="#b4ccb0">${sprig}</g>` +
      `<pattern id="p" width="26" height="26" x="-3" y="1" patternUnits="userSpaceOnUse"><use href="#sp" transform="translate(7 7.4) rotate(-32)"/><use href="#sp" transform="translate(19.6 19.6) rotate(148)"/>` +
      `<path d="${dot(19.6, 6.2, 0.95)}${dot(6.4, 19.8, 0.95)}${dot(22.4, 9.6, 0.55)}${dot(3.6, 16.4, 0.55)}" fill="${C}" opacity=".85"/></pattern>` +
      `<g id="c"><use href="#l" transform="translate(11.4 11.4) rotate(18) scale(.95)" fill="${C}"/><use href="#l" transform="translate(11.4 11.4) rotate(72) scale(.95)" fill="${C}"/><use href="#l" transform="translate(11.4 11.4) rotate(45) scale(1.2)" fill="#e2c27a"/><path d="${dot(11.4, 11.4, 1.35)}" fill="#e2c27a"/></g>`;
    const body = `<rect width="120" height="160" fill="url(#b)"/>` +
      `<rect x="9.5" y="9.5" width="101" height="141" fill="url(#p)"/>` +
      `<rect x="5" y="5" width="110" height="150" rx="4.2" fill="none" stroke="url(#gu)" stroke-width="1.9"/>` +
      `<rect x="9.5" y="9.5" width="101" height="141" rx="1.4" fill="none" stroke="${C}" stroke-width=".65"/>` + corners('c') +
      `<circle cx="60" cy="80" r="36.5" fill="url(#b)"/>` +
      `<circle cx="60" cy="80" r="36.5" fill="none" stroke="${C}" stroke-width=".6" stroke-dasharray="1.1 1.9"/>` +
      `<circle cx="60" cy="80" r="33.6" fill="none" stroke="${C}" stroke-width=".35" opacity=".6"/>` +
      `<path d="M${pt(60, 80, R, 98)}A${R} ${R} 0 0 1 ${pt(60, 80, R, 258)}M${pt(60, 80, R, 82)}A${R} ${R} 0 0 0 ${pt(60, 80, R, -78)}" fill="none" stroke="${L1}" stroke-width="1"/>` +
      wreath + `<path d="${berries}" fill="#dc8f5c" stroke="#9e5530" stroke-width=".35"/>` +
      `<circle cx="60" cy="80" r="15.4" fill="${C}" stroke="url(#rb)" stroke-width="1.5"/>` +
      `<circle cx="60" cy="80" r="12.9" fill="none" stroke="#c9ad6a" stroke-width=".35"/>` + knot +
      `<circle cx="60" cy="80" r="2.4" fill="url(#rb)" stroke="#9c7a33" stroke-width=".3"/>` +
      `<g transform="translate(60 104.6)" fill="url(#rb)" stroke="#9c7a33" stroke-width=".3">${pair(tailL, '')}${pair(bowL, '')}<circle r="1.7"/></g>`;
    return wrap(defs, body, 0.25);
  }

  /* ---------- 9. Honeycomb Amber: bevelled hex mosaic, dark-brown frame, faceted honey gem ---------- */
  function honeycomb() {
    const G = '#f3c65a', B = '#3c2106';
    const V = [], T = [];
    for (let i = 0; i < 6; i++) { const a = rad(i * 60 - 90); V.push([60 + 19 * Math.cos(a), 80 + 19 * Math.sin(a)]); T.push([60 + 9.6 * Math.cos(a), 80 + 9.6 * Math.sin(a)]); }
    let gem = '';
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6, lit = 0.5 + 0.5 * Math.cos(rad(i * 60 - 60 - 225));
      gem += `<path d="M${n(V[i][0])} ${n(V[i][1])}L${n(V[j][0])} ${n(V[j][1])}L${n(T[j][0])} ${n(T[j][1])}L${n(T[i][0])} ${n(T[i][1])}Z" fill="${mix('#9a5208', '#ffe08c', lit)}"/>`;
    }
    let studs = '';
    let rivets = '';
    for (let i = 0; i < 6; i++) { const x = 60 + 26.4 * Math.cos(rad(i * 60 - 90)), y = 80 + 26.4 * Math.sin(rad(i * 60 - 90)); studs += poly(x, y, 6, 2.9, 30); rivets += poly(x, y, 6, 1.2, 30); }
    const defs = rgrad('hg', [[0, '#ffd977'], [0.55, '#f2a531'], [1, '#c26c0e']], 'cx=".38" cy=".3" r=".85"') +
      rgrad('tb', [[0, '#fff3c4'], [0.6, '#ffc94f'], [1, '#e8951f']], 'cx=".4" cy=".35" r=".75"') +
      ugrad('gu', [[0, '#ffe7a3'], [0.5, '#e0a43c'], [1, '#ffd77d']]) +
      `<g id="h"><path d="${poly(0, 0, 6, 6.3, 0)}" fill="url(#hg)"/><path d="${poly(0, 0, 6, 5.1, 0)}" fill="none" stroke="#fff0bf" stroke-width=".45" opacity=".55"/></g>` +
      `<pattern id="p" width="21" height="12.124" x="18" y="7.256" patternUnits="userSpaceOnUse"><rect width="21" height="12.124" fill="#7a3f06"/>` +
      `<use href="#h"/><use href="#h" x="21"/><use href="#h" y="12.124"/><use href="#h" x="21" y="12.124"/><use href="#h" x="10.5" y="6.062"/></pattern>` +
      `<g id="c"><path d="${poly(11.4, 11.4, 6, 4.4, 30)}" fill="${B}" stroke="url(#gu)" stroke-width="1"/><path d="${poly(11.4, 11.4, 6, 2, 30)}" fill="url(#gu)"/></g>`;
    const body = `<rect width="120" height="160" fill="${B}"/>` +
      `<rect x="8.5" y="8.5" width="103" height="143" fill="url(#p)"/>` +
      `<rect x="4.6" y="4.6" width="110.8" height="150.8" rx="4.4" fill="none" stroke="url(#gu)" stroke-width="1.7"/>` +
      `<rect x="8.5" y="8.5" width="103" height="143" fill="none" stroke="${B}" stroke-width="1.4"/>` +
      `<rect x="8.5" y="8.5" width="103" height="143" fill="none" stroke="${G}" stroke-width=".45"/>` + corners('c') +
      `<path d="${poly(60, 81.6, 6, 28.4, 30)}" fill="#2a1503" opacity=".5"/>` +
      `<path d="${poly(60, 80, 6, 26.4, 30)}" fill="${B}" stroke="url(#gu)" stroke-width="2"/>` +
      `<path d="${studs}" fill="url(#gu)" stroke="#6b3c08" stroke-width=".35"/><path d="${rivets}" fill="${B}"/>` +
      `<path d="${poly(60, 80, 6, 22.6, 30)}" fill="none" stroke="${G}" stroke-width=".5"/>` +
      gem + `<path d="${poly(60, 80, 6, 9.6, 30)}" fill="url(#tb)"/>` +
      `<path d="${poly(60, 80, 6, 19, 30)}" fill="none" stroke="#fff2c2" stroke-width=".7" opacity=".8"/>` +
      `<ellipse cx="56.6" cy="76" rx="3" ry="1.5" transform="rotate(-30 56.6 76)" fill="#fff" opacity=".6"/>`;
    return wrap(defs, body, 0.28);
  }

  /* ---------- 10. Candy Stripe Pastel: ribbon-candy stripes, dotted lace frame, scalloped bow badge ---------- */
  function candyStripe() {
    const P = '#f39ab6', P2 = '#e77a9c', W = '#fffaf4';
    let scal = '';
    for (let i = 0; i < 18; i++) scal += dot(60 + 21.4 * Math.cos(rad(i * 20)), 80 + 21.4 * Math.sin(rad(i * 20)), 4.4);
    const loop = 'M1 -.8C4.2 -8.6 13.6 -9.6 14 -3C14.3 1.6 7 2.4 1 .9Z';
    const fold = 'M2.6 -.9C5.6 -5.2 10.6 -5.6 11.4 -3.2C9.4 -1.8 6 -.9 2.6 -.9Z';
    const tail = 'M.6 1.2L4 1.6L10.8 11.6L7.8 11.2L6.6 14Z';
    const defs = `<pattern id="p" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45 60 80)">` +
      `<rect width="16" height="16" fill="${W}"/><rect width="5.2" height="16" fill="#f7b5c9"/><rect x="8" width="5.2" height="16" fill="#bfe6d6"/>` +
      `<path d="M0 0V16M5.2 0V16M8 0V16M13.2 0V16" stroke="#fff" stroke-width=".5"/>` +
      `<path d="${dot(6.6, 4, 0.55)}${dot(6.6, 12, 0.55)}${dot(14.6, 0, 0.55)}${dot(14.6, 8, 0.55)}${dot(14.6, 16, 0.55)}" fill="#f0a8c0"/></pattern>` +
      rgrad('m', [[0, '#d8f5e8'], [1, '#a9dcc6']], 'cx=".45" cy=".4" r=".7"') +
      vgrad('bw', [[0, '#f8a8c0'], [1, '#e7729a']]);
    const body = `<rect width="120" height="160" fill="${P}"/>` +
      `<rect x="9.5" y="9.5" width="101" height="141" fill="url(#p)"/>` +
      `<rect x="5.6" y="5.6" width="108.8" height="148.8" rx="3.8" fill="none" stroke="${W}" stroke-width="3.4"/>` +
      `<rect x="5.6" y="5.6" width="108.8" height="148.8" rx="3.8" fill="none" stroke="${P}" stroke-width="1.5" stroke-dasharray="0 4.4" stroke-linecap="round"/>` +
      `<rect x="9.5" y="9.5" width="101" height="141" rx="1.5" fill="none" stroke="${W}" stroke-width=".9"/>` +
      `<path d="${scal}${dot(60, 80, 21.4)}" fill="#c2577c" opacity=".22" transform="translate(0 1.4)"/>` +
      `<path d="${scal}${dot(60, 80, 21.4)}" fill="${W}" stroke="#f6c3d3" stroke-width=".6"/>` +
      `<circle cx="60" cy="80" r="18.2" fill="url(#m)" stroke="${P}" stroke-width="2"/>` +
      `<circle cx="60" cy="80" r="15" fill="none" stroke="${W}" stroke-width="1.1" stroke-dasharray="0 2.6" stroke-linecap="round"/>` +
      `<g transform="translate(60 79)">${pair(tail, `fill="${P2}"`)}${pair(loop, 'fill="url(#bw)"')}${pair(fold, `fill="${P2}" opacity=".75"`)}` +
      `<rect x="-2.7" y="-3.2" width="5.4" height="6.2" rx="2" fill="${P}" stroke="${P2}" stroke-width=".5"/><path d="M-1.2 -2.2H1.2" stroke="#fff" stroke-width=".7" stroke-linecap="round" opacity=".7"/></g>`;
    return wrap(defs, body, 0.16);
  }

  const list = [
    ['classic-crimson', 'Classic Crimson', classicCrimson],
    ['royal-damask', 'Royal Navy Damask', royalDamask],
    ['emerald-filigree', 'Emerald Filigree', emeraldFiligree],
    ['deco-sunburst', 'Art Deco Sunburst', decoSunburst],
    ['celestial-night', 'Celestial Night', celestial],
    ['seigaiha-waves', 'Seigaiha Waves', seigaiha],
    ['highland-tartan', 'Highland Tartan', tartan],
    ['botanical-wreath', 'Botanical Wreath', botanical],
    ['honeycomb-amber', 'Honeycomb Amber', honeycomb],
    ['candy-stripe', 'Candy Stripe Pastel', candyStripe],
  ];
  const backs = [];
  list.forEach(([id, name, fn]) => {
    try { backs.push({ id, name, svg: fn() }); } catch (e) { if (typeof console !== 'undefined') console.error('[FlipMatch] card back failed:', id, e); }
  });
  FM.backs = backs;
})();
