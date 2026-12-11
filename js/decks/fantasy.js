/* FlipMatch deck: Fantasy Relics - original RPG treasure icons.
   Hand-built vector art: metallic gradients, gem glints, warm ink outline, soft coloured aura per relic. */
window.FM = window.FM || {};
(function () {
  'use strict';
  if (!FM.decks) return;

  const INK = '#3a2213', SW = 2.6;
  const n = (v) => +(+v).toFixed(1);
  const attrs = (o) => Object.keys(o).filter((k) => o[k] !== undefined && o[k] !== null && o[k] !== '').map((k) => ` ${k}="${o[k]}"`).join('');
  const st = (x) => (x.s === 0 ? {} : { stroke: x.s || INK, 'stroke-width': x.w || SW, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  /* shapes: x = { s: stroke colour or 0 for none, w: width, o: opacity, t: transform, fr: fill-rule, cp: clip id, da: dasharray } */
  const P = (d, fill, x = {}) => `<path${attrs({ d, fill, ...st(x), opacity: x.o, transform: x.t, 'fill-rule': x.fr, 'clip-path': x.cp && `url(#${x.cp})`, 'stroke-dasharray': x.da })}/>`;
  const C = (cx, cy, r, fill, x = {}) => `<circle${attrs({ cx: n(cx), cy: n(cy), r: n(r), fill, ...st(x), opacity: x.o, transform: x.t })}/>`;
  const E = (cx, cy, rx, ry, fill, x = {}) => `<ellipse${attrs({ cx: n(cx), cy: n(cy), rx: n(rx), ry: n(ry), fill, ...st(x), opacity: x.o, transform: x.t, 'clip-path': x.cp && `url(#${x.cp})` })}/>`;
  const R = (x0, y0, w, h, r, fill, x = {}) => `<rect${attrs({ x: n(x0), y: n(y0), width: n(w), height: n(h), rx: r ? n(r) : undefined, fill, ...st(x), opacity: x.o, transform: x.t, 'clip-path': x.cp && `url(#${x.cp})` })}/>`;
  const L = (d, color, w, o, x = {}) => `<path${attrs({ d, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: o, transform: x.t, 'stroke-dasharray': x.da, 'clip-path': x.cp && `url(#${x.cp})` })}/>`;
  const HL = (d, o = 0.55) => P(d, '#fff', { s: 0, o });
  /* thick outlined stroke (e.g. bow limbs, handles): ink underlay + colour on top */
  const TS = (d, color, w, x = {}) => L(d, INK, w + SW * 2, undefined, x) + L(d, color, w, undefined, x);
  const SPK = (x, y, r, col = '#fff', o) => `<path d="M${n(x)} ${n(y - r)}Q${n(x)} ${n(y)} ${n(x + r)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y + r)}Q${n(x)} ${n(y)} ${n(x - r)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y - r)}Z" fill="${col}"${o ? ` opacity="${o}"` : ''}/>`;
  const G = (inner, t) => `<g transform="${t}">${inner}</g>`;
  const star = (cx, cy, r1, r2, k = 5, rot = -90) => {
    let d = '';
    for (let i = 0; i < k * 2; i++) { const a = ((rot + (i * 180) / k) * Math.PI) / 180, r = i % 2 ? r2 : r1; d += (i ? 'L' : 'M') + n(cx + Math.cos(a) * r) + ' ' + n(cy + Math.sin(a) * r); }
    return d + 'Z';
  };

  /* ---------- gradient library (objectBoundingBox) ---------- */
  const lin = (x1, y1, x2, y2, stops) => ({ t: 'l', a: { x1, y1, x2, y2 }, stops });
  const rad = (cx, cy, r, stops, fx, fy) => ({ t: 'r', a: { cx, cy, r, fx, fy }, stops });
  const GOLD = [[0, '#fff4c4'], [0.28, '#f9d257'], [0.55, '#dc9a24'], [0.78, '#f4c64e'], [1, '#a2600e']];
  const SILV = [[0, '#ffffff'], [0.3, '#e1e8f2'], [0.55, '#a5b1c4'], [0.8, '#d7dfea'], [1, '#6e7a90']];
  const LIB = {
    gold: lin(0, 0, 1, 1, GOLD), goldH: lin(0, 0, 1, 0, GOLD), goldV: lin(0, 0, 0, 1, GOLD),
    silver: lin(0, 0, 1, 1, SILV), silverH: lin(0, 0, 1, 0, SILV), silverV: lin(0, 0, 0, 1, SILV),
    bronze: lin(0, 0, 1, 1, [[0, '#ffe3b8'], [0.35, '#e3a362'], [0.7, '#a8622b'], [1, '#6c3812']]),
    iron: lin(0, 0, 1, 1, [[0, '#b3bccb'], [0.45, '#6b7587'], [1, '#353b4a']]),
    ironH: lin(0, 0, 1, 0, [[0, '#9aa4b5'], [0.4, '#5f697b'], [1, '#2e3442']]),
    wood: lin(0, 0, 1, 0, [[0, '#dc9f62'], [0.5, '#a9693a'], [1, '#70401f']]),
    woodV: lin(0, 0, 0, 1, [[0, '#d99c5f'], [1, '#7d4724']]),
    leather: lin(0, 0, 1, 1, [[0, '#d49058'], [0.55, '#9b5a2c'], [1, '#673314']]),
    grip: lin(0, 0, 1, 0, [[0, '#c0504a'], [1, '#5c1a1a']]),
    parch: lin(0, 0, 0, 1, [[0, '#fff9e3'], [1, '#ead198']]),
    parchV: lin(0, 0, 0, 1, [[0, '#e8cd95'], [0.45, '#fff7dc'], [1, '#c39d62']]),
    bone: lin(0, 0, 1, 1, [[0, '#fffcf2'], [0.6, '#efe2c4'], [1, '#c9b38a']]),
    ruby: rad(0.38, 0.32, 0.75, [[0, '#ffe0e4'], [0.35, '#f2475e'], [1, '#7a0c25']]),
    sapph: rad(0.38, 0.32, 0.75, [[0, '#e2efff'], [0.4, '#4384f4'], [1, '#12307e']]),
    emer: rad(0.38, 0.32, 0.75, [[0, '#dcffe9'], [0.4, '#25bf6a'], [1, '#0a5531']]),
    ameth: rad(0.38, 0.32, 0.75, [[0, '#f4e4ff'], [0.4, '#a05bec'], [1, '#451a80']]),
    aqua: rad(0.38, 0.32, 0.75, [[0, '#e8ffff'], [0.4, '#37d3e6'], [1, '#0b6680']]),
    topaz: rad(0.38, 0.32, 0.75, [[0, '#fff4c8'], [0.4, '#f7a92a'], [1, '#93460a']]),
    glass: lin(0, 0, 1, 1, [[0, '#ffffff', 0.85], [1, '#cfe9ff', 0.5]]),
    fire: rad(0.5, 0.72, 0.75, [[0, '#fffbe2'], [0.32, '#ffe066'], [0.68, '#ff8c22'], [1, '#e2421b']]),
    crimson: lin(0, 0, 1, 1, [[0, '#f56b74'], [1, '#981a2c']]),
    royal: lin(0, 0, 1, 1, [[0, '#6d98ff'], [1, '#1d3896']]),
    violet: lin(0, 0, 1, 1, [[0, '#b884f7'], [1, '#4b218c']]),
    forest: lin(0, 0, 1, 1, [[0, '#7ad889'], [1, '#1b6533']]),
    stone: lin(0, 0, 1, 1, [[0, '#cfd2da'], [0.55, '#8b909c'], [1, '#575b67']]),
    wax: lin(0, 0, 1, 0, [[0, '#fffdf3'], [1, '#e9dcb8']]),
    redL: lin(0, 0, 0, 1, [[0, '#ff7183'], [1, '#a3102c']]),
    blueL: lin(0, 0, 0, 1, [[0, '#6fb0ff'], [1, '#1a3fa8']]),
    pinkL: lin(0, 0, 0, 1, [[0, '#ffa2d6'], [1, '#c5287f']]),
    greenL: lin(0, 0, 0, 1, [[0, '#a6f27a'], [1, '#2a8f3a']]),
    purpleL: lin(0, 0, 0, 1, [[0, '#e08bff'], [1, '#6b1fa8']]),
    cork: lin(0, 0, 1, 0, [[0, '#e2b27c'], [1, '#9a6334']]),
    honey: lin(0, 0, 1, 1, [[0, '#ffd08a'], [0.5, '#d98b3a'], [1, '#8c4a17']]),
    roast: lin(0, 0, 1, 1, [[0, '#f0a35a'], [0.55, '#b5581f'], [1, '#6e2a0c']]),
    orb: rad(0.4, 0.36, 0.7, [[0, '#fff0ff'], [0.35, '#e48cf0'], [0.7, '#7c3cd0'], [1, '#2c1260']]),
    egg: rad(0.36, 0.3, 0.8, [[0, '#ffb08a'], [0.45, '#d8323e'], [1, '#4f0a20']]),
    phoenix: lin(0, 1, 1, 0, [[0, '#b0101e'], [0.45, '#ff5a1a'], [0.8, '#ffb22e'], [1, '#fff07a']]),
    teal: rad(0.4, 0.3, 0.8, [[0, '#d8fff8'], [0.45, '#3cd6c6'], [1, '#0d5f78']]),
    stem: lin(0, 0, 1, 0, [[0, '#fffdf4'], [1, '#d6ceb2']]),
    ink: lin(0, 0, 1, 1, [[0, '#6a7590'], [0.5, '#2b3146'], [1, '#121522']]),
    dial: rad(0.45, 0.4, 0.7, [[0, '#fffdf4'], [1, '#ead9b0']]),
    sand: lin(0, 0, 0, 1, [[0, '#ffe08a'], [1, '#e3a23a']]),
    moon: lin(0, 0, 1, 1, [[0, '#ffffff'], [0.35, '#c6d4f6'], [0.75, '#7d92dc'], [1, '#3f4f9e']]),
    slate: lin(0, 0, 1, 1, [[0, '#98a6bd'], [0.45, '#5d6a80'], [1, '#2c3342']]),
    brew: rad(0.45, 0.45, 0.7, [[0, '#ffb8ff'], [0.5, '#c63fe0'], [1, '#5b1489']]),
    moss: lin(0, 0, 0, 1, [[0, '#a5d65a'], [1, '#4e8a2c']]),
    lamp: rad(0.5, 0.6, 0.65, [[0, '#fff9d6'], [0.5, '#ffd76a'], [1, '#f08a2a']]),
    feather: lin(0, 0, 1, 1, [[0, '#ffffff'], [1, '#e3dccb']]),
  };
  function gradDef(id, g) {
    const tag = g.t === 'l' ? 'linearGradient' : 'radialGradient';
    const stops = g.stops.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op !== undefined ? ` stop-opacity="${op}"` : ''}/>`).join('');
    return `<${tag} id="${id}"${attrs(g.a)}>${stops}</${tag}>`;
  }

  /* per-face context: collects only the gradients / clips actually used */
  function Ctx() { this.defs = {}; }
  Ctx.prototype.u = function (name) { if (!this.defs[name]) this.defs[name] = gradDef(name, LIB[name]); return `url(#${name})`; };
  Ctx.prototype.lg = function (id, x1, y1, x2, y2, stops) { this.defs[id] = gradDef(id, lin(x1, y1, x2, y2, stops)); return `url(#${id})`; };
  Ctx.prototype.rg = function (id, cx, cy, r, stops) { this.defs[id] = gradDef(id, rad(cx, cy, r, stops)); return `url(#${id})`; };
  Ctx.prototype.clip = function (id, d) { this.defs[id] = `<clipPath id="${id}"><path d="${d}"/></clipPath>`; return id; };

  const FACES = [];
  function F(key, label, glow, draw) { FACES.push({ key, label, glow, draw }); }
  function build(f) {
    const c = new Ctx();
    let body = draw(f, c);
    let glow = '';
    if (f.glow) {
      c.defs.aura = `<radialGradient id="aura"><stop offset="0" stop-color="${f.glow}" stop-opacity=".5"/><stop offset=".55" stop-color="${f.glow}" stop-opacity=".2"/><stop offset="1" stop-color="${f.glow}" stop-opacity="0"/></radialGradient>`;
      glow = '<circle cx="50" cy="50" r="49" fill="url(#aura)"/>';
    }
    const defs = Object.values(c.defs).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${defs ? `<defs>${defs}</defs>` : ''}${glow}${body}</svg>`;
  }
  const draw = (f, c) => f.draw(c);

  /* tapered quadratic stroke as a filled outline path: p0 -> p2 via p1, width w0 -> w1 */
  function taper(p0, p1, p2, w0, w1, ease = 1, steps = 18) {
    const L = [], Rr = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
      let tx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]), ty = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
      const len = Math.hypot(tx, ty) || 1; tx /= len; ty /= len;
      const w = (w0 + (w1 - w0) * Math.pow(t, ease)) / 2;
      L.push([x - ty * w, y + tx * w]); Rr.push([x + ty * w, y - tx * w]);
    }
    const pts = L.concat(Rr.reverse());
    return 'M' + pts.map((p) => n(p[0]) + ' ' + n(p[1])).join('L') + 'Z';
  }
  function qpt(p0, p1, p2, t) { const u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; }
  function qtan(p0, p1, p2, t) { const u = 1 - t; const x = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]), y = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]), l = Math.hypot(x, y) || 1; return [x / l, y / l]; }
  /* feather vane along a quadratic rachis; width profile wf(t); serr = notch depth for barbs */
  function featherPath(p0, p1, p2, wf, serr = 0, steps = 30) {
    const L = [], Rr = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, [x, y] = qpt(p0, p1, p2, t), [tx, ty] = qtan(p0, p1, p2, t);
      const notchL = serr && i % 6 === 3 ? 1 - serr : 1, notchR = serr && i % 7 === 4 ? 1 - serr : 1;
      const w = wf(t);
      L.push([x - ty * w * notchL, y + tx * w * notchL]); Rr.push([x + ty * w * notchR, y - tx * w * notchR]);
    }
    return 'M' + L.concat(Rr.reverse()).map((p) => n(p[0]) + ' ' + n(p[1])).join('L') + 'Z';
  }

  /* ================= WEAPONS ================= */
  F('longsword', 'Longsword', '#8fb8ff', (c) => G(
    P('M50 -3L57.5 10L57.5 64L42.5 64L42.5 10Z', c.u('silverH')) +
    L('M50 6L50 60', '#7b879c', 2.2) + HL('M44.5 11L49 3L49 62L44.5 62Z', 0.45) +
    P('M44.5 68L55.5 68L55.5 92L44.5 92Z', c.u('grip')) +
    L('M44.5 74L55.5 71M44.5 80L55.5 77M44.5 86L55.5 83', INK, 1.4, 0.55) +
    P('M25 61Q50 56 75 61Q79 65.5 75 70Q50 65 25 70Q21 65.5 25 61Z', c.u('goldH')) +
    C(50, 65.5, 4.6, c.u('ruby'), { w: 2 }) + C(50, 98, 7, c.u('gold')) + HL('M47 95A3 3 0 0 1 51 93.5', 0.7) +
    SPK(53, 22, 6), 'translate(50 50) scale(1.07) translate(-50 -50) rotate(45 50 50)'));

  F('battleaxe', 'Battle axe', '#a9c6e8', (c) =>
    P('M46 14L54 14L54.5 91Q50 96 45.5 91Z', c.u('wood')) +
    P('M46 24L35 28C29 18 21 13 11 11C6 26 6 46 11 61C21 60 29 55 35 45L46 48Z', c.u('silver')) +
    P('M54 24L65 28C71 18 79 13 89 11C94 26 94 46 89 61C79 60 71 55 65 45L54 48Z', c.u('silver')) +
    L('M13.5 16C10 28 10 44 13.5 56', '#fff', 2.4, 0.8) + L('M86.5 16C90 28 90 44 86.5 56', '#fff', 2.4, 0.5) +
    P('M50 3L55.5 15L44.5 15Z', c.u('silver')) +
    P('M42.5 18L57.5 18L57.5 52L42.5 52Z', c.u('ironH')) +
    C(50, 26, 2.2, c.u('gold'), { w: 1.5 }) + C(50, 44, 2.2, c.u('gold'), { w: 1.5 }) +
    P('M45 64L55 64L55.2 80L44.8 80Z', c.u('grip')) + L('M45 68L55 66M45 73L55 71M45 78L55 76', INK, 1.3, 0.5) +
    P('M44.6 86L55.4 86L55.4 92Q50 96 44.6 92Z', c.u('gold')));

  F('warhammer', 'War hammer', '#ffb36b', (c) =>
    P('M45.5 40L54.5 40L55 89Q50 95 45 89Z', c.u('wood')) +
    P('M44.6 62L55.4 62L55.4 84L44.6 84Z', c.u('grip')) + L('M44.6 67L55.4 64M44.6 73L55.4 70M44.6 79L55.4 76', INK, 1.3, 0.5) +
    P('M20 13L80 13Q84 13 84 17L84 43Q84 47 80 47L20 47Q16 47 16 43L16 17Q16 13 20 13Z', c.u('bronze')) +
    P('M9 9L19 9L19 51L9 51Q6 51 6 48L6 12Q6 9 9 9Z', c.u('iron')) + P('M91 9L81 9L81 51L91 51Q94 51 94 48L94 12Q94 9 91 9Z', c.u('iron')) +
    P('M42 11L58 11L58 49L42 49Z', c.u('goldV')) + P('M50 20L55 30L50 40L45 30Z', c.u('aqua'), { w: 2 }) +
    HL('M21 17L40 17L40 21L21 21Z', 0.45) + HL('M9 13L13 13L13 45L9 45Z', 0.35) +
    C(50, 91, 5.5, c.u('gold')));

  F('mace', 'Morning star', '#ff8a8a', (c) => {
    let spikes = '';
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4, b = 0.28, cx = 50, cy = 28;
      const p = (r, aa) => n(cx + Math.cos(aa) * r) + ' ' + n(cy + Math.sin(aa) * r);
      spikes += P(`M${p(15, a - b)}L${p(30, a)}L${p(15, a + b)}Z`, c.u('silver'), { w: 2.2 });
    }
    return G(
      P('M45.5 44L54.5 44L55 92L45 92Z', c.u('wood')) + P('M45 62L55 62L55 88L45 88Z', c.u('grip')) +
      L('M45 67L55 64M45 73L55 70M45 79L55 76M45 85L55 82', INK, 1.3, 0.5) +
      spikes + C(50, 28, 18, c.u('iron')) + HL('M38 22A13 13 0 0 1 50 13A15 15 0 0 0 40 26Z', 0.5) +
      P('M41 42L59 42L57 50L43 50Z', c.u('gold')) + C(50, 95, 5.5, c.u('gold')), 'rotate(38 50 50)');
  });

  F('trident', 'Trident', '#6fe0e6', (c) =>
    P('M46.5 50L53.5 50L53.5 95L46.5 95Z', c.u('goldH')) +
    P('M23 14L23 38C23 50 34 56 50 56C66 56 77 50 77 38L77 14L70.5 14L70.5 36C70.5 44 62 48.5 50 48.5C38 48.5 29.5 44 29.5 36L29.5 14Z', c.u('gold')) +
    P('M46.5 10L53.5 10L53.5 52L46.5 52Z', c.u('goldH')) +
    P('M50 -1L57.5 14L50 11L42.5 14Z', c.u('gold')) + P('M26.2 0L33.5 16L26.2 13L19 16Z', c.u('gold')) + P('M73.8 0L81 16L73.8 13L66.5 16Z', c.u('gold')) +
    C(50, 55, 6.5, c.u('aqua')) + SPK(48, 53, 3) +
    R(44.5, 64, 11, 5, 1.5, c.u('bronze'), { w: 2 }) + R(44.5, 86, 11, 5, 1.5, c.u('bronze'), { w: 2 }) +
    L('M25 18L25 36', '#fff', 1.8, 0.6) + L('M48 16L48 46', '#fff', 1.6, 0.6));

  F('bow', 'Hunter\'s bow', '#9be08a', (c) => G(
    L('M50 6L24 50L50 94', '#6b4a2e', 1.7) +
    TS('M50 6C74 18 79 36 76 50C79 64 74 82 50 94', '#b97a40', 7) + L('M53 10C71 22 74 36 72 46', '#f2c48a', 2, 0.8) +
    R(71, 42, 10, 16, 3, c.u('grip'), { w: 2.2 }) +
    C(50, 6, 3.4, c.u('gold'), { w: 2 }) + C(50, 94, 3.4, c.u('gold'), { w: 2 }) +
    R(24, 48, 62, 4, 1.5, c.u('woodV'), { w: 2 }) +
    P('M22 50L32 50L37 41L27 41Z', c.u('crimson'), { w: 2 }) + P('M22 50L32 50L37 59L27 59Z', c.u('crimson'), { w: 2 }) +
    P('M84 43L98 50L84 57L87 50Z', c.u('silver'), { w: 2.2 }), 'rotate(-45 50 50)'));

  F('staff', 'Magic staff', '#5fd6ff', (c) => G(
    P('M46 92C44 80 48.5 70 45.5 58C43.5 50 46.5 44 45 38L55 38C53.5 46 56.5 52 54.5 60C52.5 70 55.5 80 54 92Q50 96 46 92Z', c.u('wood')) +
    L('M48 50C47 58 50 64 48 72', '#f0bf86', 1.6, 0.6) +
    C(50, 23, 13, c.u('aqua')) + HL('M42 18A9 9 0 0 1 50 13A11 11 0 0 0 44 22Z', 0.75) +
    P('M44 40C36 34 33 22 37 12C38 18 40 24 46 30Z', c.u('wood')) + P('M56 40C64 34 67 22 63 12C62 18 60 24 54 30Z', c.u('wood')) +
    P('M44 37L56 37L55 44L45 44Z', c.u('gold')) +
    SPK(27, 14, 5) + SPK(74, 28, 4) + SPK(70, 8, 3) + SPK(30, 34, 2.6, '#bff6ff'), 'translate(50 52) scale(1.1) translate(-50 -50)'));

  F('scythe', 'Reaper scythe', '#b6f0c8', (c) =>
    TS('M72 95C66 70 52 40 38 8', '#6e4630', 6.5) + L('M70 90C64 68 52 42 40 14', '#a77650', 2, 0.7) +
    P('M37 11C56 1 82 6 95 33C83 22 63 19 44 24Z', c.u('silver')) +
    L('M42 21C60 15 78 18 90 28', '#556078', 1.6, 0.6) + L('M44 10C60 5 78 9 88 20', '#fff', 1.8, 0.7) +
    P('M34 8L44 6L46 16L36 18Z', c.u('ironH'), { w: 2.2 }) +
    TS('M53 52L66 47', '#8a5a3a', 4.5) + C(39, 21, 2.2, c.u('gold'), { w: 1.4 }));

  /* upright crossbow: broad recurved steel prod, taut string drawn back to the nut, loaded bolt, flared rifle stock */
  F('crossbow', 'Crossbow', '#ffc27a', (c) => G(
    L('M11 47L50 61L89 47', INK, 4.2) + L('M11 47L50 61L89 47', '#f6ead0', 1.8) +
    P('M43 24L57 24L58 61C58 69 62 76 67 85L65 95L35 95L33 85C38 76 42 69 42 61Z', c.u('wood')) +
    L('M47 30L47 66C46 74 43 80 40 88', '#f0c08a', 1.6, 0.6) +
    P('M36 86L64 86L65 95L35 95Z', c.u('ironH'), { w: 2.2 }) +
    P('M50 66C45 70 45 77 50 80', 'none', { w: 2.6 }) + P('M48 64L53 64L52 74L49 72Z', c.u('gold'), { w: 1.6 }) +
    TS('M9 47C14 33 32 25 50 25C68 25 86 33 91 47', c.u('silverH'), 6.2) +
    L('M14 38C22 31 34 27.5 46 27M86 38C78 31 66 27.5 54 27', '#ffffff', 1.4, 0.75) +
    C(9.5, 47.5, 3.6, c.u('gold'), { w: 2 }) + C(90.5, 47.5, 3.6, c.u('gold'), { w: 2 }) +
    R(39.5, 19, 21, 13, 3.5, c.u('iron')) + C(44, 25.5, 1.7, c.u('gold'), { w: 1.2 }) + C(56, 25.5, 1.7, c.u('gold'), { w: 1.2 }) +
    R(48.4, 10, 3.2, 52, 1.2, c.u('woodV'), { w: 1.8 }) + P('M50 1L56 13L50 10.5L44 13Z', c.u('silver'), { w: 2.2 }) +
    P('M48.4 50L42.5 60L48.4 58Z', c.u('crimson'), { w: 1.8 }) + P('M51.6 50L57.5 60L51.6 58Z', c.u('crimson'), { w: 1.8 }) +
    SPK(80, 18, 4) + SPK(21, 74, 3), 'translate(50 50) rotate(-18) scale(.95) translate(-50 -50)'));

  /* ================= ARMOUR ================= */
  F('roundshield', 'Round shield', '#f0a070', (c) => {
    let planks = '';
    [-24, -12, 0, 12, 24].forEach((dx) => { const h = Math.sqrt(36 * 36 - dx * dx); planks += L(`M${50 + dx} ${n(50 - h)}L${50 + dx} ${n(50 + h)}`, '#6b3d1c', 1.5, 0.55); });
    let rivets = '';
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4 + Math.PI / 8; rivets += C(50 + Math.cos(a) * 39, 50 + Math.sin(a) * 39, 2, c.u('silver'), { w: 1.2 }); }
    return C(50, 50, 43, c.u('iron')) + C(50, 50, 36, c.u('wood')) + planks +
      P('M50 50L50 14A36 36 0 0 1 86 50Z', '#c8323e', { s: 0, o: 0.85 }) + P('M50 50L50 86A36 36 0 0 1 14 50Z', '#c8323e', { s: 0, o: 0.85 }) +
      C(50, 50, 36, 'none') + rivets + C(50, 50, 12.5, c.u('silver')) + HL('M43 46A8 8 0 0 1 50 41A9 9 0 0 0 45 49Z', 0.8) +
      L('M18 34A35 35 0 0 1 34 17', '#fff', 2.2, 0.5);
  });

  F('heatershield', 'Knight\'s shield', '#7aa6ff', (c) =>
    P('M15 9L85 9L85 44C85 68 71 84 50 95C29 84 15 68 15 44Z', c.u('silver')) +
    P('M22 16L78 16L78 44C78 64 66 77 50 86C34 77 22 64 22 44Z', c.u('royal')) +
    P('M50 24C56 32 57 42 50 52C43 42 44 32 50 24Z', c.u('gold'), { w: 2 }) +
    P('M47 51C38 52 31 46 33 38C35 32 42 33 42 38C39 38 38 43 44 45Z', c.u('gold'), { w: 2 }) +
    P('M53 51C62 52 69 46 67 38C65 32 58 33 58 38C61 38 62 43 56 45Z', c.u('gold'), { w: 2 }) +
    R(38, 50, 24, 6, 2, c.u('gold'), { w: 2 }) + P('M45 56L55 56L52.5 68L47.5 68Z', c.u('gold'), { w: 2 }) +
    HL('M25 19L40 19L40 23C32 24 27 28 25 33Z', 0.35) + L('M18 12L18 44C18 62 28 76 40 84', '#fff', 1.8, 0.6));

  F('knighthelm', 'Knight\'s helm', '#ff9a9a', (c) =>
    P('M52 14C56 0 78 -2 90 10C82 8 74 12 72 20C80 18 86 22 88 30C77 24 64 25 56 22Z', c.u('crimson')) +
    L('M60 14C68 8 78 7 84 9M62 20C70 18 78 20 83 25', '#7a1020', 1.4, 0.6) +
    P('M23 42C23 20 35 9 50 9C65 9 77 20 77 42L77 80C77 88 71 93 63 93L37 93C29 93 23 88 23 80Z', c.u('silver')) +
    L('M50 11L50 92', '#7d889e', 1.8, 0.8) + HL('M29 40C29 24 36 16 46 13C38 20 35 30 34 42Z', 0.6) +
    P('M27 44L73 44L73 52L27 52Z', '#1b1f2b', { w: 2.2 }) +
    [[58, 62], [65, 62], [58, 69], [65, 69], [58, 76], [65, 76]].map(([x, y]) => C(x, y, 1.9, '#1b1f2b', { s: 0 })).join('') +
    [[29, 36], [71, 36], [29, 86], [71, 86]].map(([x, y]) => C(x, y, 2, c.u('gold'), { w: 1.2 })).join(''));

  F('hornedhelm', 'Horned helm', '#e8c58a', (c) =>
    P('M27 50C15 46 7 32 10 10C15 22 22 29 35 34Z', c.u('bone')) + P('M73 50C85 46 93 32 90 10C85 22 78 29 65 34Z', c.u('bone')) +
    L('M14 26L21 22M18 36L26 31M86 26L79 22M82 36L74 31', '#a88b5c', 1.8, 0.8) +
    P('M19 64C19 36 32 21 50 21C68 21 81 36 81 64Z', c.u('iron')) +
    P('M46.5 21L53.5 21L53.5 60L46.5 60Z', c.u('bronze'), { w: 2 }) +
    HL('M27 56C27 40 34 30 44 26C37 34 33 44 33 58Z', 0.45) +
    P('M16 59L84 59L84 70L16 70Z', c.u('bronze')) +
    [24, 36, 64, 76].map((x) => C(x, 64.5, 2, c.u('gold'), { w: 1.2 })).join('') +
    P('M45 66L55 66L54 87L50 92L46 87Z', c.u('bronze')));

  F('gauntlet', 'Gauntlet', '#a9bcd8', (c) => {
    const fingers = [[28, 37.5, 16], [39.5, 49, 9], [51, 60.5, 12], [62.5, 72, 21]];
    let f = '';
    fingers.forEach(([a, b, top]) => {
      const m = (a + b) / 2;
      f += P(`M${a} 42L${a} ${top + 4}C${a} ${top} ${m - 2} ${top - 2} ${m} ${top - 2}C${m + 2} ${top - 2} ${b} ${top} ${b} ${top + 4}L${b} 42Z`, c.u('silverH'), { w: 2.2 });
      for (let y = top + 9; y < 40; y += 8) f += L(`M${a + 1} ${y}L${b - 1} ${y}`, INK, 1.4, 0.6);
      f += L(`M${a + 2.5} ${top + 3}L${a + 2.5} 38`, '#fff', 1.4, 0.6);
    });
    return f +
      P('M30 58C22 55 15 47 12 39C11 34 15 31 19 34C23 39 27 44 32 46Z', c.u('silverH'), { w: 2.2 }) +
      P('M25 40L75 40C78 40 79 42 79 45L79 66C79 72 74 76 68 76L33 76C27 76 23 72 23 66L23 43C23 41 24 40 25 40Z', c.u('silver')) +
      L('M30 50C42 46 58 46 72 50M30 60C42 56 58 56 72 60', INK, 1.5, 0.45) +
      [33, 44.5, 55.5, 67].map((x) => C(x, 44, 2.2, c.u('gold'), { w: 1.2 })).join('') +
      P('M27 74L73 74L79 95L21 95Z', c.u('ironH')) + P('M26 72L74 72L74 79L26 79Z', c.u('gold'), { w: 2 }) +
      HL('M28 46L44 46L44 50L28 52Z', 0.4);
  });

  F('boots', 'Winged boots', '#a8dcff', (c) =>
    P('M33 50C22 40 12 38 5 42C11 43 15 45 17 48C11 49 7 52 5 57C13 56 19 56 23 58C19 60 16 64 15 69C23 66 29 62 33 58Z', c.u('feather'), { w: 2.2 }) +
    L('M9 44L28 50M8 54L28 55M17 65L29 58', '#b9b09c', 1.2, 0.8) +
    P('M32 14L60 14L60 58C68 62 79 66 87 72C92 76 91 86 85 88L32 88Z', c.u('leather')) +
    P('M30 86L88 86C90 90 88 95 83 95L30 95Z', '#4a2a17', { w: 2.4 }) +
    P('M29 10L63 10L63 24L29 24Z', c.u('honey')) + L('M32 20L60 20', '#fff3d6', 1.3, 0.8, { da: '3 2.5' }) +
    P('M58 48L66 48L66 56L58 56Z', c.u('gold'), { w: 2 }) + L('M34 34L60 34M34 42L60 42', '#5b2f14', 1.4, 0.5) +
    HL('M36 28L42 28L42 82L36 82Z', 0.25));

  /* ================= ROYAL & JEWELLERY ================= */
  F('crown', 'Royal crown', '#ffd66b', (c) =>
    P('M24 62C24 40 76 40 76 62Z', c.u('crimson'), { w: 2 }) +
    P('M14 66L9 30L23 46L30 22L40 40L50 10L60 40L70 22L77 46L91 30L86 66Z', c.u('gold')) +
    HL('M16 60L13 38L21 48L22 60Z', 0.45) +
    C(9, 28, 4.4, '#fffaf0') + C(30, 20, 4.4, '#fffaf0') + C(50, 8, 5, '#fffaf0') + C(70, 20, 4.4, '#fffaf0') + C(91, 28, 4.4, '#fffaf0') +
    P('M12 62L88 62L86 85L14 85Z', c.u('goldV')) + L('M14 67L86 67', '#fff2b8', 1.8, 0.8) +
    E(50, 74, 7.5, 6, c.u('ruby'), { w: 2 }) + C(29, 74, 4.5, c.u('sapph'), { w: 2 }) + C(71, 74, 4.5, c.u('sapph'), { w: 2 }) +
    SPK(46, 71, 3) + SPK(26, 30, 3.5));

  F('ring', 'Ruby ring', '#ff7a8f', (c) =>
    P('M19 64A31 25 0 1 0 81 64A31 25 0 1 0 19 64ZM28.5 64A21.5 16 0 1 1 71.5 64A21.5 16 0 1 1 28.5 64Z', c.u('gold'), { fr: 'evenodd' }) +
    L('M24 58A26 20 0 0 1 40 42', '#fff', 2, 0.6) +
    P('M38 44L62 44L58 32L42 32Z', c.u('goldV'), { w: 2.2 }) +
    P('M32 22L41 11L59 11L68 22L50 42Z', c.u('ruby')) +
    L('M32 22L68 22M41 11L45 22L50 42L55 22L59 11M45 22L50 11L55 22', '#ffd1d8', 1.2, 0.7) +
    SPK(42, 16, 4) + SPK(76, 38, 3.5, '#fff6c8'));

  F('sunamulet', 'Sun amulet', '#ffcf5a', (c) => {
    let rays = '';
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6, b = 0.16, p = (r, aa) => n(50 + Math.cos(aa) * r) + ' ' + n(64 + Math.sin(aa) * r);
      rays += `M${p(17, a - b)}L${p(28, a)}L${p(17, a + b)}Z`;
    }
    return L('M12 2Q26 36 50 40Q74 36 88 2', INK, 6) + L('M12 2Q26 36 50 40Q74 36 88 2', '#f4c64e', 3, undefined, { da: '4 2.2' }) +
      C(50, 40, 4.5, 'none', { w: 2.4 }) + P(rays, c.u('gold'), { w: 2 }) + C(50, 64, 17.5, c.u('gold')) +
      C(50, 64, 10.5, c.u('aqua'), { w: 2.2 }) + C(50, 64, 14, 'none', { s: '#a66a14', w: 1.2 }) + SPK(46, 60, 3.6);
  });

  F('mooncharm', 'Moon charm', '#9db4ff', (c) => {
    const d = crescent(48, 54, 36, 64, 43, 29);
    return C(48, 13, 5, 'none', { w: 2.6 }) + L('M48 18L48 20', INK, 2.6) +
      P(d, c.u('moon')) + L(crescent(48, 54, 31, 64, 43, 29), '#ffffff', 1.4, 0.5) +
      P(star(68, 62, 9, 3.8, 4, -90), c.u('gold'), { w: 2 }) + C(35, 76, 5.5, c.u('sapph'), { w: 2 }) +
      SPK(30, 40, 4) + SPK(80, 80, 3.4, '#e8efff');
  });
  function crescent(cx, cy, r, cx2, cy2, r2) {
    const dx = cx2 - cx, dy = cy2 - cy, d = Math.hypot(dx, dy), a = (d * d + r * r - r2 * r2) / (2 * d), h = Math.sqrt(Math.max(0, r * r - a * a));
    const ux = dx / d, uy = dy / d, px = cx + a * ux, py = cy + a * uy;
    const p1 = [px - uy * h, py + ux * h], p2 = [px + uy * h, py - ux * h];
    return `M${n(p1[0])} ${n(p1[1])}A${r} ${r} 0 1 1 ${n(p2[0])} ${n(p2[1])}A${r2} ${r2} 0 0 0 ${n(p1[0])} ${n(p1[1])}Z`;
  }

  F('chalice', 'Golden chalice', '#ffd66b', (c) =>
    P('M21 12L79 12C79 39 67 53 50 55C33 53 21 39 21 12Z', c.u('goldH')) +
    E(50, 12, 29, 5.5, c.u('gold')) + E(50, 12, 24.5, 3.6, '#7c1430', { w: 1.6 }) + HL('M30 11A20 3 0 0 1 56 9.6L56 11Z', 0.35) +
    HL('M27 18C27 32 33 42 41 47C35 40 31 30 31 18Z', 0.5) +
    P('M46 54L54 54L53 78L47 78Z', c.u('goldH')) + E(50, 64, 7.5, 4, c.u('gold'), { w: 2.2 }) +
    P('M28 92C28 83 39 77 50 77C61 77 72 83 72 92Z', c.u('goldV')) + R(26, 90, 48, 5, 2, c.u('gold'), { w: 2.2 }) +
    C(50, 32, 6.5, c.u('ruby'), { w: 2.2 }) + C(33, 25, 3.6, c.u('sapph'), { w: 1.8 }) + C(67, 25, 3.6, c.u('sapph'), { w: 1.8 }) + SPK(47, 29, 2.8));

  /* ================= POTIONS ================= */
  function flask(c, outline, clipId, liquidTop, liq, extras = '') {
    c.clip(clipId, outline);
    return P(outline, c.u('glass'), { s: 0 }) +
      P(`M0 ${liquidTop}Q25 ${liquidTop - 5} 50 ${liquidTop}Q75 ${liquidTop + 5} 100 ${liquidTop}L100 100L0 100Z`, c.u(liq), { s: 0, cp: clipId }) +
      L(`M0 ${liquidTop}Q25 ${liquidTop - 5} 50 ${liquidTop}Q75 ${liquidTop + 5} 100 ${liquidTop}`, '#fff', 2, 0.55, { cp: clipId }) +
      extras + P(outline, 'none');
  }
  F('healthpotion', 'Health potion', '#ff6b7d', (c) =>
    flask(c, 'M42 17L42 35.2A28 28 0 1 0 58 35.2L58 17Z', 'cl', 52, 'redL',
      C(40, 74, 3, '#fff', { s: 0, o: 0.55 }) + C(58, 66, 2.2, '#fff', { s: 0, o: 0.55 }) + C(52, 80, 1.8, '#fff', { s: 0, o: 0.5 }) +
      HL('M29 58C29 47 35 40 43 38C37 44 33 50 33 60Z', 0.75)) +
    R(38.5, 14, 23, 6, 2.5, c.u('glass')) + P('M43 3L57 3L56 15L44 15Z', c.u('cork'), { w: 2.2 }) + SPK(72, 46, 3.5));

  F('manavial', 'Mana vial', '#6aa8ff', (c) =>
    flask(c, 'M44 27L44 34C37 38 34 44 34 52L34 85C34 91 38 95 44 95L56 95C62 95 66 91 66 85L66 52C66 44 63 38 56 34L56 27Z', 'cl', 50, 'blueL',
      C(44, 80, 2.6, '#fff', { s: 0, o: 0.55 }) + C(55, 68, 2, '#fff', { s: 0, o: 0.55 }) + HL('M38 52C38 46 40 42 44 40C42 46 42 70 42 86C39 82 38 70 38 52Z', 0.7)) +
    R(40.5, 23, 19, 6, 2.5, c.u('glass')) + P('M50 1L59 13L55 25L45 25L41 13Z', c.u('aqua'), { w: 2.2 }) +
    L('M41 13L59 13M50 1L47 13L50 25M50 1L53 13', '#e8ffff', 1, 0.7) + SPK(76, 40, 4) + SPK(23, 66, 3));

  F('lovepotion', 'Love potion', '#ff8ccf', (c) =>
    flask(c, 'M50 93C25 77 11 63 11 46C11 33 21 25 31 25C39 25 45 29 50 35C55 29 61 25 69 25C79 25 89 33 89 46C89 63 75 77 50 93Z', 'cl', 55, 'pinkL',
      C(36, 70, 3, '#fff', { s: 0, o: 0.55 }) + C(62, 66, 2.2, '#fff', { s: 0, o: 0.5 }) + HL('M18 46C18 37 24 31 31 31C25 35 22 41 22 50Z', 0.75)) +
    P('M44.5 37L44.5 17L55.5 17L55.5 37', c.u('glass')) + R(41.5, 14, 17, 5, 2, c.u('glass')) +
    P('M45 4L55 4L54.5 15L45.5 15Z', c.u('cork'), { w: 2.2 }) +
    P('M50 22C44 16 36 20 40 25C42 27 47 25 50 22C53 25 58 27 60 25C64 20 56 16 50 22Z', c.u('crimson'), { w: 1.8 }));

  F('antidote', 'Antidote', '#8ff06a', (c) =>
    flask(c, 'M42 14L58 14L58 38L80 82C83 89 79 93 72 93L28 93C21 93 17 89 20 82L42 38Z', 'cl', 62, 'greenL',
      C(38, 80, 3, '#fff', { s: 0, o: 0.5 }) + C(60, 74, 2.4, '#fff', { s: 0, o: 0.5 }) + HL('M26 82L42 50L42 56L30 82Z', 0.7)) +
    R(38.5, 10, 23, 6, 2.5, c.u('glass')) + P('M43 0L57 0L56 11L44 11Z', c.u('cork'), { w: 2.2 }) +
    C(66, 30, 4.5, c.u('greenL'), { w: 2 }) + C(74, 16, 3.2, c.u('greenL'), { w: 1.8 }) + C(30, 24, 3.4, c.u('greenL'), { w: 1.8 }) +
    R(36, 66, 28, 13, 2, c.u('parch'), { w: 2 }) + P('M50 69C55 70 57 74 50 77C43 74 45 70 50 69Z', '#3e9a3c', { s: 0 }));

  /* ================= SCHOLAR ================= */
  F('scroll', 'Sealed scroll', '#e8c27a', (c) => {
    const roll = (y) => P(`M18 ${y}C18 ${y - 4} 22 ${y - 6} 26 ${y - 6}L74 ${y - 6}C78 ${y - 6} 82 ${y - 4} 82 ${y}L82 ${y + 8}C82 ${y + 12} 78 ${y + 14} 74 ${y + 14}L26 ${y + 14}C22 ${y + 14} 18 ${y + 12} 18 ${y + 8}Z`, c.u('parchV')) +
      E(18, y + 4, 4.5, 9.5, c.u('woodV'), { w: 2.2 }) + E(82, y + 4, 4.5, 9.5, c.u('woodV'), { w: 2.2 });
    return P('M24 16L76 16L76 84L24 84Z', c.u('parch')) +
      L('M31 30Q38 27 45 30T59 30T68 30M31 39Q38 36 45 39T59 39M31 48Q38 45 45 48T59 48T68 48M31 57Q38 54 45 57T56 57', '#9a6a36', 2.2, 0.85) +
      roll(12) + roll(80) +
      P('M60 70L55 96L61 91L65 97L68 72Z', c.u('crimson'), { w: 2 }) + P('M70 70L78 94L72 91L69 96L64 73Z', c.u('crimson'), { w: 2 }) +
      C(66, 69, 10, c.u('ruby')) + C(66, 69, 6, 'none', { s: '#ffd0d6', w: 1.4, o: 0.8 }) + P(star(66, 69, 4, 1.8), '#ffd0d6', { s: 0, o: 0.85 });
  });

  F('spellbook', 'Spellbook', '#c08cff', (c) =>
    P('M23 13L81 13C85 13 87 15 87 19L87 87C87 91 85 93 81 93L23 93Z', c.u('parch')) +
    L('M82 18L82 88M84.5 20L84.5 86', '#c9a466', 1.2, 0.8) +
    P('M15 8L75 8C79 8 81 10 81 14L81 84C81 88 79 90 75 90L15 90Z', c.u('violet')) +
    P('M15 8L26 8L26 90L15 90Z', '#3a1670', { w: 2.4 }) + L('M15 22L26 22M15 76L26 76', '#f4c64e', 2.4) +
    P('M66 8L75 8C79 8 81 10 81 14L81 23Z', c.u('gold'), { w: 2 }) + P('M66 90L75 90C79 90 81 88 81 84L81 75Z', c.u('gold'), { w: 2 }) +
    L('M54 31L54 27M54 71L54 75M34 51L30 51M74 51L78 51', '#f4c64e', 3) +
    C(54, 51, 17, 'none', { s: INK, w: 7 }) + C(54, 51, 17, 'none', { s: '#f4c64e', w: 3.4 }) +
    P(star(54, 51, 13, 5.5, 4, -90), c.u('gold'), { w: 1.8 }) + C(54, 51, 6.5, c.u('aqua'), { w: 2 }) + SPK(52, 49, 2.4) +
    R(77, 44, 10, 14, 2, c.u('gold'), { w: 2.2 }) + HL('M29 12L36 12L36 86L29 86Z', 0.18));

  F('quill', 'Quill & ink', '#bfc9ff', (c) => {
    const p0 = [54, 60], p1 = [36, 30], p2 = [14, 4];
    const vane = featherPath(p0, p1, p2, (t) => (t < 0.18 ? 0 : 10.5 * Math.sin(Math.min(1, (t - 0.18) / 0.82) * Math.PI) ** 0.7), 0.35);
    return P(vane, c.u('feather')) + L(`M${p0[0]} ${p0[1]}Q${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`, '#a49a86', 1.6) +
      L('M41 34L50 31M35 26L45 21M30 18L39 13M44 42L36 40M38 32L30 30', '#c9c0ad', 1.1, 0.8) +
      P('M30 70C30 62 36 58 42 58L42 52L58 52L58 58C64 58 70 62 70 70L70 86C70 90 66 93 62 93L38 93C34 93 30 90 30 86Z', c.u('ink')) +
      R(39, 49, 22, 6, 2, c.u('gold'), { w: 2.2 }) + HL('M35 70C35 65 38 62 42 62C40 66 39 74 39 84C36 80 35 76 35 70Z', 0.45) +
      R(36, 72, 28, 12, 2, c.u('parch'), { w: 1.8 }) + L('M40 78L60 78', '#9a6a36', 1.6, 0.8) +
      L('M54 58L57 66', INK, 2.4);
  });

  F('map', 'Treasure map', '#e0b870', (c) =>
    P('M9 19L36 23L64 17L91 21L88 50L92 80L64 84L36 78L8 84L12 50Z', c.u('parch')) +
    P('M36 23L64 17L64 84L36 78Z', '#b07a36', { s: 0, o: 0.16 }) + L('M36 23L36 78M64 17L64 84', '#a57a44', 1.4, 0.7) +
    L('M16 30Q20 27 24 30M74 70Q78 67 82 70M18 72Q22 69 26 72', '#4d8fc4', 1.8, 0.8) +
    P('M47 33C58 27 72 33 74 44C78 56 66 67 56 62C46 67 37 58 40 48C40 40 42 35 47 33Z', '#9fd07a', { s: '#4f7d32', w: 1.8 }) +
    P('M50 44L55 36L60 44Z', '#a8743e', { s: '#5c3a1a', w: 1.2 }) + P('M57 46L61 40L65 46Z', '#a8743e', { s: '#5c3a1a', w: 1.2 }) +
    L('M18 62C26 52 34 58 42 52C47 48 52 51 57 52', '#c42a2a', 2, 0.9, { da: '3.2 3' }) +
    L('M57 47L65 55M65 47L57 55', '#c42a2a', 3.6) + P(star(80, 32, 7, 2.2, 4, -90), '#7a5a30', { s: 0, o: 0.8 }));

  F('compass', 'Brass compass', '#ffd27a', (c) => {
    let ticks = '';
    for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8, r1 = k % 4 ? 24 : 22, r2 = 27; ticks += `M${n(50 + Math.cos(a) * r1)} ${n(56 + Math.sin(a) * r1)}L${n(50 + Math.cos(a) * r2)} ${n(56 + Math.sin(a) * r2)}`; }
    return C(50, 11, 6.5, 'none', { s: INK, w: 7 }) + C(50, 11, 6.5, 'none', { s: '#f2c14e', w: 3.4 }) +
      C(50, 56, 38, c.u('gold')) + C(50, 56, 31, c.u('bronze'), { w: 2 }) + C(50, 56, 28, c.u('dial'), { w: 2 }) +
      L(ticks, '#7a5a30', 1.5) + P('M30 56L50 52L70 56L50 60Z', '#c6ccd8', { w: 1.6 }) +
      P('M50 32L55.5 56L44.5 56Z', '#d9333f', { w: 1.8 }) + P('M50 80L55.5 56L44.5 56Z', '#eef1f6', { w: 1.8 }) +
      C(50, 56, 3.4, c.u('gold'), { w: 1.6 }) + L('M22 40A31 31 0 0 1 38 26', '#fff', 2.2, 0.6);
  });

  F('hourglass', 'Hourglass', '#ffcf7a', (c) =>
    P('M30 18L70 18C70 34 58 44 53 50C58 56 70 66 70 82L30 82C30 66 42 56 47 50C42 44 30 34 30 18Z', c.u('glass')) +
    P('M36 31L64 31C62 39 56 45 50 49C44 45 38 39 36 31Z', c.u('sand'), { s: 0 }) +
    P('M33 82C35 70 44 64 50 64C56 64 65 70 67 82Z', c.u('sand'), { s: 0 }) + L('M50 49L50 66', '#f2b544', 2) +
    P('M30 18L70 18C70 34 58 44 53 50C58 56 70 66 70 82L30 82C30 66 42 56 47 50C42 44 30 34 30 18Z', 'none') +
    HL('M35 22L42 22C40 30 41 36 44 40C38 36 35 30 35 22Z', 0.7) +
    R(20, 18, 6, 64, 2, c.u('wood'), { w: 2.2 }) + R(74, 18, 6, 64, 2, c.u('wood'), { w: 2.2 }) +
    R(13, 8, 74, 11, 4, c.u('woodV')) + R(13, 81, 74, 11, 4, c.u('woodV')) +
    R(10, 10, 8, 7, 2, c.u('gold'), { w: 2 }) + R(82, 10, 8, 7, 2, c.u('gold'), { w: 2 }) +
    R(10, 83, 8, 7, 2, c.u('gold'), { w: 2 }) + R(82, 83, 8, 7, 2, c.u('gold'), { w: 2 }));

  F('lantern', 'Lantern', '#ffd36b', (c) =>
    C(50, 9, 6, 'none', { s: INK, w: 6.5 }) + C(50, 9, 6, 'none', { s: '#8892a6', w: 3 }) +
    P('M38 15L62 15L68 25L32 25Z', c.u('iron')) + R(29, 24, 42, 7, 2.5, c.u('ironH')) +
    R(33, 31, 34, 46, 3, c.u('lamp')) +
    P('M50 42C56 50 58 55 58 59C58 64 54 67 50 67C46 67 42 64 42 59C42 55 44 50 50 42Z', c.u('fire'), { w: 1.8 }) +
    R(46, 66, 8, 10, 1, c.u('wax'), { w: 1.6 }) +
    R(31, 31, 5, 46, 1.5, c.u('ironH'), { w: 2 }) + R(64, 31, 5, 46, 1.5, c.u('ironH'), { w: 2 }) +
    HL('M38 35L43 35L43 72L38 72Z', 0.35) +
    P('M27 76L73 76L68 88L32 88Z', c.u('iron')) + R(30, 88, 8, 5, 1.5, c.u('ironH'), { w: 2 }) + R(62, 88, 8, 5, 1.5, c.u('ironH'), { w: 2 }));

  /* ================= TREASURE ================= */
  F('chest', 'Treasure chest', '#ffcf5a', (c) => {
    const sil = 'M12 48L12 34C12 18 28 11 50 11C72 11 88 18 88 34L88 88C88 90.5 86 92 84 92L16 92C14 92 12 90.5 12 88Z';
    c.clip('ch', sil);
    return P(sil, c.u('woodV'), { s: 0 }) + P('M12 48L12 34C12 18 28 11 50 11C72 11 88 18 88 34L88 48Z', c.u('wood'), { s: 0, o: 0.55 }) +
      L('M12 64L88 64M12 78L88 78M12 26C30 20 70 20 88 26M12 38C30 33 70 33 88 38', '#5a3216', 1.6, 0.6) +
      R(21, 0, 9, 100, 0, c.u('goldV'), { cp: 'ch', w: 2.2 }) + R(70, 0, 9, 100, 0, c.u('goldV'), { cp: 'ch', w: 2.2 }) +
      R(8, 44, 84, 9, 2, c.u('gold')) + P(sil, 'none') +
      P('M41 42L59 42L59 60C59 65 55 68 50 68C45 68 41 65 41 60Z', c.u('gold')) +
      P('M50 50A3.4 3.4 0 0 1 52 56L53 61L47 61L48 56A3.4 3.4 0 0 1 50 50Z', '#2a170c', { s: 0 }) +
      [[25.5, 70], [74.5, 70], [25.5, 86], [74.5, 86]].map(([x, y]) => C(x, y, 2, '#fff6c8', { w: 1.2 })).join('') +
      HL('M18 30C22 20 34 15 46 14C34 18 24 24 20 34Z', 0.4) + SPK(84, 12, 4.5, '#fff6c8') + SPK(14, 8, 3.2, '#fff6c8');
  });

  F('pouch', 'Coin pouch', '#ffcf6a', (c) =>
    C(80, 86, 8, c.u('gold'), { w: 2.2 }) + E(66, 92, 9, 4.5, c.u('gold'), { w: 2.2 }) +
    P('M35 38C17 48 11 66 15 79C19 91 32 95 50 95C68 95 81 91 85 79C89 66 83 48 65 38Z', c.u('leather')) +
    P('M35 38C40 33 60 33 65 38L61 27C56 23 44 23 39 27Z', '#7a4320', { w: 2.4 }) +
    P('M33 25C28 16 34 7 41 11C45 4 55 4 59 11C66 7 72 16 67 25C58 20 42 20 33 25Z', c.u('leather')) +
    L('M33 33C44 38 56 38 67 33', INK, 6) + L('M33 33C44 38 56 38 67 33', '#f2c14e', 3) +
    L('M64 35C68 42 66 48 70 52', INK, 4) + L('M64 35C68 42 66 48 70 52', '#f2c14e', 2) + C(70.5, 53, 3, c.u('gold'), { w: 1.6 }) +
    C(50, 68, 11, c.u('gold'), { w: 2.2 }) + C(50, 68, 7, 'none', { s: '#a66a14', w: 1.4 }) + P(star(50, 68, 4.2, 1.8), '#a66a14', { s: 0 }) +
    HL('M24 66C24 56 30 48 38 44C32 52 29 60 29 72Z', 0.35) + L('M30 84C40 88 60 88 70 84', '#5a2e12', 1.4, 0.6, { da: '2.5 2.5' }) +
    C(22, 90, 6.5, c.u('gold'), { w: 2.2 }) + SPK(80, 80, 3, '#fff8d8'));

  F('coins', 'Gold hoard', '#ffd34a', (c) => {
    const stack = (cx, yb, k) => {
      const rx = 15, ry = 5.2, h = 5.4, yt = yb - k * h, x0 = cx - rx, x1 = cx + rx;
      let s = P(`M${x0} ${yt}L${x0} ${yb}A${rx} ${ry} 0 0 0 ${x1} ${yb}L${x1} ${yt}Z`, c.u('goldH'));
      for (let i = 1; i < k; i++) s += L(`M${x0} ${n(yb - i * h)}A${rx} ${ry} 0 0 0 ${x1} ${n(yb - i * h)}`, '#8a5410', 1.3, 0.75);
      return s + E(cx, yt, rx, ry, c.u('gold')) + E(cx, yt, rx - 5, ry - 1.8, 'none', { s: '#b37718', w: 1.2 });
    };
    return stack(50, 74, 10) + stack(28, 86, 6) + stack(72, 90, 4) +
      G(E(0, 0, 9, 9, c.u('gold')) + E(0, 0, 5.5, 5.5, 'none', { s: '#b37718', w: 1.2 }), 'translate(86 54) rotate(20) scale(.55 1)') +
      SPK(44, 16, 5, '#fff8d8') + SPK(20, 50, 3.6, '#fff8d8') + SPK(80, 66, 3, '#fff8d8');
  });

  F('sapphire', 'Sapphire', '#5f9cff', (c) =>
    P('M27 21L73 21L89 40L50 91L11 40Z', c.u('sapph')) +
    P('M11 40L27 21L36 40Z', '#9cc4ff', { s: 0, o: 0.85 }) + P('M27 21L73 21L64 40L36 40Z', '#6aa2ff', { s: 0, o: 0.6 }) +
    P('M73 21L89 40L64 40Z', '#2552c4', { s: 0, o: 0.8 }) + P('M11 40L36 40L50 91Z', '#4f8af0', { s: 0, o: 0.55 }) +
    P('M64 40L89 40L50 91Z', '#10287a', { s: 0, o: 0.55 }) +
    L('M11 40L89 40M27 21L36 40L50 91L64 40L73 21M36 40L50 21L64 40', '#dbe9ff', 1.3, 0.75) +
    P('M27 21L73 21L89 40L50 91L11 40Z', 'none') + SPK(30, 28, 6) + SPK(76, 60, 3.4));

  F('emerald', 'Emerald', '#4fe08a', (c) =>
    P('M32 9L68 9L81 22L81 78L68 91L32 91L19 78L19 22Z', c.u('emer')) +
    P('M32 9L68 9L62 21L38 21Z', '#a6ffcb', { s: 0, o: 0.7 }) + P('M19 22L32 9L38 21L31 28Z', '#7af0ae', { s: 0, o: 0.7 }) +
    P('M19 22L31 28L31 72L19 78Z', '#5fe39a', { s: 0, o: 0.55 }) + P('M81 22L69 28L69 72L81 78Z', '#0c6a3a', { s: 0, o: 0.6 }) +
    P('M68 91L32 91L38 79L62 79Z', '#08462a', { s: 0, o: 0.6 }) + P('M81 78L68 91L62 79L69 72Z', '#08462a', { s: 0, o: 0.5 }) +
    P('M38 21L62 21L69 28L69 72L62 79L38 79L31 72L31 28Z', 'none', { s: '#c9ffe0', w: 1.3, o: 0.8 }) +
    P('M42 29L58 29L61 33L61 67L58 71L42 71L39 67L39 33Z', 'none', { s: '#c9ffe0', w: 1, o: 0.55 }) +
    P('M32 9L68 9L81 22L81 78L68 91L32 91L19 78L19 22Z', 'none') + SPK(30, 18, 5.5) + SPK(64, 62, 3));

  F('amethyst', 'Amethyst cluster', '#c27cff', (c) => {
    const cry = (x0, x1, yb, ytop, tip) => {
      const m = (x0 + x1) / 2;
      return P(`M${x0} ${yb}L${x0} ${ytop}L${m} ${tip}L${x1} ${ytop}L${x1} ${yb}Z`, c.u('violet')) +
        P(`M${m} ${tip}L${x1} ${ytop}L${x1} ${yb}L${m} ${yb}Z`, '#3c1478', { s: 0, o: 0.35 }) +
        L(`M${m} ${tip}L${m} ${yb}`, '#e2c8ff', 1.2, 0.7) + L(`M${x0 + 2.5} ${ytop + 2}L${x0 + 2.5} ${yb - 3}`, '#fff', 1.6, 0.55);
    };
    return cry(15, 31, 80, 44, 30) + cry(68, 86, 80, 40, 25) + cry(35, 63, 82, 30, 6) + cry(25, 41, 88, 62, 52) + cry(57, 72, 88, 64, 54) +
      P('M8 86C12 76 24 73 36 76C48 71 64 72 74 76C85 75 93 81 91 90C78 95 22 95 9 91Z', c.u('stone')) +
      L('M20 84L30 82M58 82L70 84', '#5a5e6b', 1.4, 0.6) + SPK(44, 22, 5) + SPK(80, 50, 3);
  });

  F('crystalorb', 'Crystal orb', '#e08cff', (c) =>
    P('M27 93C28 82 37 76 50 76C63 76 72 82 73 93Z', c.u('goldV')) +
    P('M30 77C26 70 28 62 33 59C33 66 36 71 41 74Z', c.u('gold'), { w: 2.2 }) + P('M70 77C74 70 72 62 67 59C67 66 64 71 59 74Z', c.u('gold'), { w: 2.2 }) +
    C(50, 44, 31, c.u('orb')) +
    L('M30 50C36 36 52 32 62 40C70 46 64 58 54 54', '#ffd6ff', 2.4, 0.55) + L('M36 62C46 66 60 64 68 52', '#9be8ff', 2, 0.5) +
    E(39, 30, 9, 5.5, '#fff', { s: 0, o: 0.55, t: 'rotate(-35 39 30)' }) +
    SPK(60, 30, 4) + SPK(46, 52, 3, '#ffe6ff') + SPK(64, 58, 2.4) + P('M38 76L62 76L60 82L40 82Z', c.u('gold'), { w: 2.2 }));

  F('dragonegg', 'Dragon egg', '#ff8a5a', (c) => {
    const egg = 'M50 7C71 7 85 36 85 58C85 80 69 94 50 94C31 94 15 80 15 58C15 36 29 7 50 7Z';
    c.clip('eg', egg);
    let sc = '';
    for (let r = 0, y = 16; y < 100; y += 9, r++) for (let x = (r % 2 ? 6 : 0) + 8; x < 96; x += 12) sc += `M${x - 6} ${y}Q${x} ${y + 9} ${x + 6} ${y}`;
    return P(egg, c.u('egg')) + L(sc, '#ffc27a', 1.6, 0.6, { cp: 'eg' }) +
      E(37, 30, 8, 14, '#fff', { s: 0, o: 0.3, t: 'rotate(25 37 30)' }) + P(egg, 'none') +
      P('M14 86C24 97 76 97 86 86C80 92 60 90 50 90C40 90 20 92 14 86Z', c.u('woodV'), { w: 2 }) +
      L('M18 88L30 92M70 92L82 88M40 93L58 93', '#5c3216', 1.4, 0.7) +
      SPK(64, 34, 4, '#ffe9a8') + SPK(30, 62, 3, '#ffe9a8') + SPK(72, 70, 2.6, '#ffe9a8');
  });

  F('runestone', 'Runestone', '#5ce8f0', (c) =>
    P('M29 93L25 40C25 20 37 7 51 7C66 7 76 20 74 40L72 93Z', c.u('slate')) +
    HL('M31 40C31 26 38 15 48 12C40 20 36 30 36 44Z', 0.35) + L('M60 12L56 22L62 30M33 70L40 74', '#262c38', 1.4, 0.8) +
    L('M44 22L44 40M44 27L53 22M44 33L53 28M57 46L57 64M57 50L50 56L57 62M40 50L47 58L40 66M46 72L56 72M51 72L51 84', '#2fe0f0', 7, 0.45) +
    L('M44 22L44 40M44 27L53 22M44 33L53 28M57 46L57 64M57 50L50 56L57 62M40 50L47 58L40 66M46 72L56 72M51 72L51 84', '#b8fbff', 2.6) +
    P('M25 82C33 76 39 83 46 79C52 85 60 77 66 83C70 79 74 83 74 93L27 93Z', c.u('moss'), { w: 2.2 }) +
    P('M12 94C30 90 70 90 88 94Z', '#6f9e3c', { w: 2 }));

  F('mushrooms', 'Glowcap mushrooms', '#55e6d0', (c) =>
    P('M16 90C16 82 18 76 18 70L26 70C26 76 28 82 28 90Z', c.u('stem'), { w: 2.2 }) + P('M8 72C8 60 14 54 22 54C30 54 36 60 36 72C30 74 14 74 8 72Z', c.u('teal')) +
    P('M72 90C72 80 74 72 74 64L84 64C84 72 86 80 86 90Z', c.u('stem'), { w: 2.2 }) + P('M62 66C62 52 70 44 79 44C88 44 96 52 96 66C88 69 70 69 62 66Z', c.u('teal')) +
    P('M41 92C41 76 43 64 44 52L56 52C57 64 59 76 59 92Z', c.u('stem')) + L('M47 56C46 66 46 78 47 88', '#fff', 1.6, 0.7) +
    P('M22 54C22 30 35 16 50 16C65 16 78 30 78 54C67 59 33 59 22 54Z', c.u('teal')) +
    C(38, 32, 4.2, '#e9fffb', { s: 0, o: 0.9 }) + C(58, 26, 3.2, '#e9fffb', { s: 0, o: 0.9 }) + C(65, 42, 3.8, '#e9fffb', { s: 0, o: 0.9 }) + C(46, 46, 2.6, '#e9fffb', { s: 0, o: 0.9 }) +
    C(16, 62, 2.4, '#e9fffb', { s: 0, o: 0.9 }) + C(84, 52, 2.8, '#e9fffb', { s: 0, o: 0.9 }) +
    HL('M30 44C30 32 38 24 46 21C40 28 36 36 35 48Z', 0.4) +
    P('M6 94C14 86 20 90 26 86C32 92 40 86 46 90C54 86 62 92 68 87C76 92 86 86 94 94Z', c.u('forest'), { w: 2.2 }) +
    SPK(30, 14, 3.6, '#d8fff8') + SPK(88, 30, 3, '#d8fff8') + SPK(10, 44, 2.6, '#d8fff8'));

  F('phoenix', 'Phoenix feather', '#ff9a3a', (c) => {
    const p0 = [24, 94], p1 = [30, 40], p2 = [82, 6];
    const vane = featherPath(p0, p1, p2, (t) => (t < 0.14 ? 0 : 15 * Math.sin(Math.min(1, (t - 0.14) / 0.86) * Math.PI) ** 0.6), 0.55, 34);
    return P(vane, c.u('phoenix')) + L(`M${p0[0]} ${p0[1]}Q${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`, '#fff1b8', 2) +
      L('M30 60L44 55M31 50L46 42M35 40L51 31M42 31L58 22M29 68L22 62M30 56L19 48M33 44L22 36', '#ffe08a', 1.3, 0.7) +
      E(62, 22, 9, 5, '#fff7c0', { s: 0, o: 0.55, t: 'rotate(-35 62 22)' }) +
      SPK(76, 34, 4, '#fff1a8') + SPK(16, 30, 3, '#ffd27a') + SPK(56, 52, 2.6, '#fff1a8');
  });

  /* ================= CURIOS ================= */
  F('skullcandle', 'Skull candle', '#ffd27a', (c) =>
    P('M23 62C21 42 33 30 50 30C67 30 79 42 77 62C77 70 73 74 69 76L69 84C69 89 65 93 60 93L40 93C35 93 31 89 31 84L31 76C27 74 23 70 23 62Z', c.u('bone')) +
    E(39, 60, 7.5, 8, '#2b1a12', { w: 1.6 }) + E(61, 60, 7.5, 8, '#2b1a12', { w: 1.6 }) + P('M50 67L54.5 75L45.5 75Z', '#2b1a12', { w: 1.4 }) +
    L('M41 83L41 90M46 83L46 91M50.5 83L50.5 91M55 83L55 91M59.5 83L59.5 90', INK, 1.6, 0.8) +
    P('M42 14L58 14L58 34C58 36 42 36 42 34Z', c.u('wax'), { w: 2.2 }) +
    P('M38 33C40 31 60 31 62 33C62 37 60 41 58 37C57 42 54 46 53 39C51 37 48 37 47 39C46 45 42 43 42 38C40 41 38 38 38 33Z', c.u('wax'), { w: 2 }) +
    L('M50 14L50 10', INK, 2) + P('M50 -1C55 5 57 9 55 12C54 14 52 15 50 15C48 15 46 14 45 12C43 9 45 5 50 -1Z', c.u('fire'), { w: 1.8 }) +
    HL('M30 52C30 42 36 36 44 34C38 40 35 46 35 56Z', 0.5));

  F('horseshoe', 'Lucky horseshoe', '#ffe07a', (c) =>
    P('M17 12L35 12L35 50C35 62 41 70 50 70C59 70 65 62 65 50L65 12L83 12L83 52C83 74 69 89 50 89C31 89 17 74 17 52Z', c.u('silver')) +
    P('M21 14L31 14L31 50C31 66 39 74 50 74C61 74 69 66 69 50L69 14L79 14L79 52C79 71 67 85 50 85C33 85 21 71 21 52Z', 'none', { s: '#7c879c', w: 1.2, o: 0.8 }) +
    [[26, 24], [26, 40], [28.5, 57], [74, 24], [74, 40], [71.5, 57], [40, 79], [60, 79]].map(([x, y]) => R(x - 1.8, y - 2.6, 3.6, 5.2, 1, '#2d3442', { s: 0 })).join('') +
    L('M20 20L20 50C20 60 23 68 28 74', '#fff', 2.2, 0.6) + SPK(50, 34, 5.5, '#fff6c8') + SPK(84, 76, 3.6, '#fff6c8') + SPK(14, 82, 3, '#fff6c8'));

  F('bell', 'Bronze bell', '#ffc06a', (c) =>
    C(50, 11, 5.5, 'none', { s: INK, w: 6 }) + C(50, 11, 5.5, 'none', { s: '#e0a24a', w: 2.8 }) +
    C(50, 88, 7, c.u('bronze')) +
    P('M50 15C34 15 28 29 28 45C28 61 24 70 13 77L87 77C76 70 72 61 72 45C72 29 66 15 50 15Z', c.u('goldH')) +
    R(10, 74, 80, 10, 5, c.u('gold')) + L('M33 40C33 30 38 23 45 20', '#fff', 3, 0.6) +
    L('M30 58L70 58', '#a66a14', 1.6, 0.6) + L('M31 63L69 63', '#a66a14', 1.2, 0.5) +
    P('M50 19C42 9 30 11 32 19C34 25 44 23 50 19C56 23 66 25 68 19C70 11 58 9 50 19Z', c.u('crimson'), { w: 2 }) +
    P('M47 21L40 33L45 31L46 36L51 22Z', c.u('crimson'), { w: 1.8 }) + P('M53 21L60 33L55 31L54 36L49 22Z', c.u('crimson'), { w: 1.8 }) +
    C(50, 20, 3.6, c.u('crimson'), { w: 1.8 }));

  F('banner', 'War banner', '#ff7b6b', (c) =>
    L('M16 11L50 2L84 11', INK, 1.8) +
    P('M22 15L78 15L78 91L50 77L22 91Z', c.u('crimson')) +
    L('M36 18L36 82M64 18L64 82', '#7a1020', 3, 0.25) + P('M27 19L73 19L73 83L50 71L27 83Z', 'none', { s: '#f4c64e', w: 2.2 }) +
    P(star(50, 44, 15, 6, 8, -90), c.u('gold'), { w: 2 }) + C(50, 44, 5, c.u('ruby'), { w: 1.6 }) +
    R(9, 9, 82, 7, 3.5, c.u('goldV')) + C(9, 12.5, 5, c.u('gold')) + C(91, 12.5, 5, c.u('gold')) +
    HL('M24 18L30 18L30 86L24 88Z', 0.25));

  F('rose', 'Enchanted rose', '#ff6f9a', (c) =>
    P('M16 84L84 84L88 95L12 95Z', c.u('woodV')) + R(18, 81, 64, 6, 2, c.u('gold'), { w: 2.2 }) +
    L('M50 81C48 70 52 60 50 46', '#2f7a3a', 3.4) +
    P('M50 66C42 60 34 62 31 68C38 70 45 70 50 66Z', c.u('forest'), { w: 2 }) + P('M51 58C58 52 66 54 69 60C62 62 55 62 51 58Z', c.u('forest'), { w: 2 }) +
    P('M36 36C36 24 44 20 50 22C56 20 64 24 64 36C64 46 57 50 50 50C43 50 36 46 36 36Z', c.u('crimson')) +
    P('M41 32C43 26 50 25 53 29C57 26 61 30 59 35C57 40 50 42 45 40C41 38 40 35 41 32Z', '#e0334e', { w: 1.8 }) +
    L('M46 33C48 30 53 31 53 34C53 37 49 37 48 35', '#8a1028', 1.6) + P('M61 75C64 71 69 72 69 76C66 78 63 78 61 75Z', c.u('crimson'), { w: 1.6 }) +
    P('M24 84L24 40C24 18 36 8 50 8C64 8 76 18 76 40L76 84', '#dff4ff', { o: 0.22, s: 0 }) +
    P('M24 84L24 40C24 18 36 8 50 8C64 8 76 18 76 40L76 84', 'none') + C(50, 7, 3.8, c.u('gold'), { w: 2 }) +
    L('M30 70L30 42C30 28 36 19 44 15', '#fff', 2.6, 0.7) + SPK(66, 26, 3.5) + SPK(34, 58, 2.6, '#ffe0ea'));

  F('wizardhat', 'Wizard hat', '#8c9bff', (c) =>
    P('M7 78C7 70 27 65 50 65C73 65 93 70 93 78C93 87 73 92 50 92C27 92 7 87 7 78Z', c.u('royal')) +
    P('M25 74C31 56 37 36 45 21C51 10 62 4 77 7C68 12 63 18 61 27C65 43 71 60 75 74Z', c.u('violet')) +
    P('M25 70C39 76 61 76 75 70L77 79C61 85 39 85 23 79Z', c.u('gold')) + R(45, 72, 10, 10, 2, c.u('goldV'), { w: 2 }) + R(48, 75, 4, 4, 0, '#4b218c', { s: 0 }) +
    P(star(46, 42, 5.5, 2.3), c.u('gold'), { w: 1.4 }) + P(star(60, 56, 4.2, 1.8), c.u('gold'), { w: 1.4 }) + P(star(55, 26, 3.6, 1.5), c.u('gold'), { w: 1.2 }) +
    P(crescent(36, 58, 6, 39, 55.5, 4.8), c.u('gold'), { w: 1.4 }) + L('M33 66C37 50 42 36 48 26', '#d8b8ff', 2.2, 0.6) + C(77, 8, 3.2, c.u('gold'), { w: 1.6 }));

  F('dice', 'Bone dice', '#f0d9a8', (c) => {
    const cube = (cx, cy, s, pips) => {
      const k = 0.87 * s, h = s / 2;
      const top = `M${cx} ${cy - s}L${cx + k} ${cy - h}L${cx} ${cy}L${cx - k} ${cy - h}Z`;
      const left = `M${cx - k} ${cy - h}L${cx} ${cy}L${cx} ${cy + s}L${cx - k} ${cy + h}Z`;
      const right = `M${cx} ${cy}L${cx + k} ${cy - h}L${cx + k} ${cy + h}L${cx} ${cy + s}Z`;
      const face = (a, b, d, list) => list.map(([u, v]) => C(a[0] + (b[0] - a[0]) * u + (d[0] - a[0]) * v, a[1] + (b[1] - a[1]) * u + (d[1] - a[1]) * v, s * 0.135, '#9c1f2e', { s: 0 })).join('');
      return P(top, '#fffaf0') + P(left, '#efe0bf') + P(right, '#d2bb8e') +
        face([cx - k, cy - h], [cx, cy - s], [cx, cy], [[0.5, 0.5]]) +
        face([cx - k, cy - h], [cx, cy], [cx - k, cy + h], pips[0]) + face([cx, cy], [cx + k, cy - h], [cx, cy + s], pips[1]) +
        P(`M${cx - k} ${cy - h}L${cx} ${cy - s}L${cx + k} ${cy - h}L${cx + k} ${cy + h}L${cx} ${cy + s}L${cx - k} ${cy + h}Z`, 'none');
    };
    return cube(34, 38, 23, [[[0.28, 0.28], [0.72, 0.72]], [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]]]) +
      cube(64, 64, 24, [[[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]], [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]]]) +
      SPK(20, 76, 3.4) + SPK(84, 24, 3);
  });

  F('anvil', 'Anvil', '#ff9a4a', (c) =>
    P('M7 28C19 28 26 32 30 34L80 34L93 28L93 44L81 46C72 48 66 52 64 58L64 66L75 76L75 88L25 88L25 76L36 66L36 58C34 52 28 48 19 46C13 44 9 37 7 28Z', c.u('iron')) +
    P('M30 34L80 34L93 28L93 33L81 38L30 38C26 36 19 33 9 31L7 28C19 28 26 32 30 34Z', '#d9dfe9', { s: 0, o: 0.55 }) +
    R(20, 86, 60, 8, 3, c.u('woodV'), { w: 2.2 }) + L('M40 58L60 58', '#2b3140', 1.6, 0.6) +
    P(star(70, 16, 5.5, 1.8, 4, -90), '#ffd54a', { s: 0 }) + P(star(56, 10, 3.6, 1.2, 4, -90), '#ffb24a', { s: 0 }) +
    P(star(84, 8, 3.2, 1.1, 4, -90), '#ffe07a', { s: 0 }) + C(62, 22, 1.6, '#ff9a3a', { s: 0 }) + C(78, 22, 1.4, '#ffd54a', { s: 0 }));

  F('cauldron', 'Witch\'s cauldron', '#d86bff', (c) =>
    P('M30 94C32 88 38 86 40 82L46 90Z', c.u('fire'), { s: 0 }) + P('M50 98C46 90 50 84 54 80C56 86 60 90 56 96Z', c.u('fire'), { s: 0 }) + P('M70 94C68 88 62 86 60 82L54 90Z', c.u('fire'), { s: 0 }) +
    P('M24 84L20 94L29 94L33 86Z', c.u('ironH'), { w: 2.2 }) + P('M76 84L80 94L71 94L67 86Z', c.u('ironH'), { w: 2.2 }) +
    C(11, 52, 6, 'none', { s: INK, w: 6 }) + C(89, 52, 6, 'none', { s: INK, w: 6 }) + C(11, 52, 6, 'none', { s: '#59627a', w: 2.6 }) + C(89, 52, 6, 'none', { s: '#59627a', w: 2.6 }) +
    P('M13 44C13 72 28 89 50 89C72 89 87 72 87 44Z', c.u('iron')) + HL('M22 52C23 66 30 76 40 82C32 74 28 64 28 52Z', 0.3) +
    E(50, 44, 39, 9.5, c.u('ironH')) + E(50, 44, 33, 6.5, c.u('brew'), { w: 2 }) +
    C(60, 30, 5, c.u('brew'), { w: 2 }) + C(41, 25, 3.6, c.u('brew'), { w: 1.8 }) + C(53, 13, 2.8, c.u('brew'), { w: 1.6 }) +
    C(44, 43, 3, '#ffc8ff', { s: 0, o: 0.8 }) + C(60, 45, 2.2, '#ffc8ff', { s: 0, o: 0.8 }));

  F('lute', 'Bard\'s lute', '#ffc078', (c) => G(
    R(45, -2, 10, 46, 2, c.u('woodV')) + L('M45 8L55 8M45 16L55 16M45 24L55 24M45 32L55 32', '#e8c08a', 1.3, 0.9) +
    P('M44 -2L56 -2L60 -14L48 -16Z', c.u('wood'), { w: 2.2 }) + C(43, -8, 2.2, c.u('gold'), { w: 1.2 }) + C(61, -6, 2.2, c.u('gold'), { w: 1.2 }) +
    P('M50 40C71 40 81 58 81 74C81 91 67 101 50 101C33 101 19 91 19 74C19 58 29 40 50 40Z', c.lg('spruce', 0, 0, 1, 1, [[0, '#fff1c8'], [0.55, '#f0c77c'], [1, '#c98a3e']])) +
    P('M50 40C71 40 81 58 81 74C81 91 67 101 50 101', 'none', { s: '#7a3e14', w: 5, o: 0.55 }) +
    L('M36 48C30 60 30 84 38 96M64 48C70 60 70 84 62 96', '#9a5420', 1.2, 0.5) +
    C(50, 64, 9, '#3b2213', { w: 2.2 }) + C(50, 64, 12, 'none', { s: '#7a3e14', w: 1.6 }) +
    R(41, 84, 18, 5, 1.5, '#5a2e12', { w: 2 }) + L('M47 0L47 86M50 0L50 86M53 0L53 86', '#f6efe0', 0.9, 0.9) +
    HL('M28 66C28 56 34 48 42 45C36 52 33 60 33 70Z', 0.5), 'translate(50 50) scale(.88) rotate(36) translate(-50 -46)'));

  F('tankard', 'Tavern tankard', '#ffd98a', (c) =>
    P('M68 40C86 40 90 48 90 58C90 70 84 76 68 76L68 68C78 68 82 64 82 58C82 52 78 48 68 48Z', c.u('iron')) +
    P('M24 28L68 28L68 86C68 90 64 93 60 93L32 93C28 93 24 90 24 86Z', c.u('wood')) +
    L('M35 30L35 92M46 30L46 93M57 30L57 92', '#6e3e1c', 1.4, 0.6) +
    R(21, 38, 50, 7, 2, c.u('ironH')) + R(21, 76, 50, 7, 2, c.u('ironH')) +
    P('M18 31C13 23 21 14 30 18C32 7 46 5 52 13C58 5 73 9 73 20C81 21 81 33 72 33C71 39 64 38 62 33C60 41 52 41 50 35C46 41 38 39 38 33C32 39 22 37 18 31Z', '#fffaf0') +
    P('M26 36C26 44 30 46 31 40Z', '#fffaf0', { w: 2 }) + C(36, 22, 3, '#fff', { s: 0 }) + C(56, 18, 2.2, '#fff', { s: 0 }) +
    L('M28 32C40 30 60 30 70 32', '#e6dcc4', 1.4, 0.8) + HL('M29 48L33 48L33 74L29 74Z', 0.35));

  F('drumstick', 'Hearty roast', '#ffb46b', (c) =>
    P('M52 58L75 78', 'none', { s: INK, w: 15 }) + P('M52 58L75 78', 'none', { s: '#fffaf0', w: 9.5 }) +
    C(79, 75, 7, '#fffaf0') + C(74, 84, 7, '#fffaf0') + P('M73 76L78 81', 'none', { s: '#fffaf0', w: 8 }) +
    L('M71 72C74 72 78 70 80 69', '#d9cfb8', 1.4, 0.8) +
    P('M30 13C46 5 64 13 67 31C69 45 61 57 53 62L47 66C36 71 21 67 15 56C7 43 13 21 30 13Z', c.u('roast')) +
    E(34, 26, 10, 6, '#fff', { s: 0, o: 0.35, t: 'rotate(-30 34 26)' }) + L('M26 44C30 40 34 40 38 44M40 30C44 26 48 26 52 30M34 56C38 52 42 52 46 56', '#7a2e0a', 1.8, 0.6) +
    C(56, 24, 2, '#ffe0b0', { s: 0, o: 0.8 }) + SPK(22, 74, 3.2, '#fff6d8'));

  F('harp', 'Golden harp', '#ffd86b', (c) => {
    let strings = '';
    for (let x = 32; x <= 70; x += 6.3) {
      const t = (x - 26) / 58, yb = 90 - t * 64;
      const yt = 22 + 8 * Math.sin(((x - 26) / 58) * Math.PI) - 6 * ((x - 26) / 58);
      strings += `M${n(x)} ${n(yt)}L${n(x)} ${n(yb)}`;
    }
    return L(strings, '#fff6d8', 1.4, 0.95) +
      P('M26 92L84 26L90 32L36 94Z', c.u('goldH')) +
      P('M18 92L18 30C18 20 23 13 30 11L36 13C30 19 28 27 28 35L28 92Z', c.u('goldV')) +
      P('M28 12C46 4 60 26 74 20C81 17 84 11 86 6C91 14 88 28 77 32C62 37 48 20 33 23Z', c.u('gold')) +
      R(14, 88, 26, 7, 3, c.u('woodV'), { w: 2.2 }) + C(86, 6, 3.6, c.u('ruby'), { w: 1.6 }) +
      L('M22 86L22 34', '#fff', 1.8, 0.6) + SPK(60, 64, 3.6);
  });

  F('ancientkey', 'Ancient key', '#ffc46a', (c) => G(
    R(30, 45, 58, 10, 3, c.u('bronze')) + L('M33 47.5L84 47.5', '#ffe3b8', 1.6, 0.7) +
    P('M66 54L89 54L89 75L83.5 75L83.5 67L78 67L78 75L72 75L72 67L66 67Z', c.u('bronze')) +
    R(33, 39.5, 6, 21, 2.5, c.u('gold'), { w: 2.2 }) + R(41.5, 42, 4.5, 16, 2, c.u('gold'), { w: 2 }) +
    C(4, 50, 5.5, c.u('bronze'), { w: 2.2 }) + C(18, 34, 5.5, c.u('bronze'), { w: 2.2 }) + C(18, 66, 5.5, c.u('bronze'), { w: 2.2 }) +
    P('M18 34A16 16 0 1 1 17.9 34ZM18 43A7 7 0 1 0 18.1 43Z', c.u('bronze'), { fr: 'evenodd' }) +
    C(18, 50, 7, 'none', { s: '#6c3812', w: 1.4 }) + C(18, 50, 11.5, 'none', { s: '#ffe3b8', w: 1.2, o: 0.6 }) +
    C(30, 50, 3.2, c.u('ruby'), { w: 1.6 }) + SPK(60, 40, 4.5, '#fff6d8'), 'translate(50 50) scale(.95) rotate(-45) translate(-46 -54)'));

  F('warhorn', 'War horn', '#e9c98a', (c) => {
    const p0 = [13, 86], p1 = [19, 30], p2 = [76, 24];
    const wAt = (t) => 6 + 28 * Math.pow(t, 1.4);
    const band = (t, w) => {
      const [x, y] = qpt(p0, p1, p2, t), [tx, ty] = qtan(p0, p1, p2, t), hw = wAt(t) / 2 + 1.6;
      const pt = (a, b) => n(x - ty * a + tx * b) + ' ' + n(y + tx * a + ty * b);
      return P(`M${pt(hw, -w)}L${pt(-hw, -w)}L${pt(-hw, w)}L${pt(hw, w)}Z`, c.u('bronze'), { w: 2.2 });
    };
    const [tx, ty] = qtan(p0, p1, p2, 1), ang = n((Math.atan2(ty, tx) * 180) / Math.PI);
    return P(taper(p0, p1, p2, 6, 34, 1.4, 24), c.lg('hornG', 0, 1, 1, 0, [[0, '#3a200e'], [0.3, '#9a6a3a'], [0.62, '#e8d2a4'], [1, '#fff8ea']])) +
      L(`M${p0[0] - 2} ${p0[1] - 8}Q${p1[0] - 7} ${p1[1] + 2} ${p2[0] - 6} ${p2[1] - 13}`, '#fff', 2, 0.6) +
      TS('M27 48Q74 96 53.4 29', '#a8362a', 3.6) + L('M29 50.5Q70 90 55 34', '#e0806a', 1, 0.7) + R(54, 61, 7.5, 6.5, 1.5, c.u('gold'), { w: 1.6 }) + R(56.2, 63.2, 3.1, 2.1, 0.6, '#7a4a14', { s: 0 }) +
      band(0.42, 3) + band(0.78, 3.4) + band(0.99, 2.6) +
      E(p2[0] + 1, p2[1], 4.8, 17.5, '#4a2a14', { t: `rotate(${ang} ${p2[0] + 1} ${p2[1]})` }) +
      E(p2[0] + 1, p2[1], 2.6, 13.5, '#2a170c', { s: 0, t: `rotate(${ang} ${p2[0] + 1} ${p2[1]})` }) +
      P(`M${p0[0] - 4} ${p0[1] + 2}L${p0[0] + 4} ${p0[1] + 2}L${p0[0] + 3} ${p0[1] + 9}L${p0[0] - 3} ${p0[1] + 9}Z`, c.u('gold'), { w: 2 });
  });

  /* ---------- register ---------- */
  FM.decks.register({
    id: 'fantasy',
    name: 'Fantasy Relics',
    blurb: 'Legendary loot from a storybook realm.',
    accent: '#d9a23a',
    faceBg: 'radial-gradient(circle at 50% 38%, #fffaf0 0%, #f7ecd2 55%, #e9d4a6 100%)',
    fullBleed: false,
    build() { return FACES.map((f) => ({ key: f.key, label: f.label, svg: build(f) })); },
  });
})();
