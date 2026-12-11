/* FlipMatch deck: Painted Vistas - small painterly landscapes, all generated in code (no assets).
   fullBleed: art covers the whole card face; every focal subject stays inside x 15-85.
   build() is deterministic: each scene owns a fixed seed for its seeded PRNG. See DESIGN.md "Deck API". */
window.FM = window.FM || {};
(function () {
  'use strict';

  /* ------------------------------------------------------------------ utils */
  function prng(seed) {
    let s = (seed * 2654435761) >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const N = (v) => Math.round(v * 10) / 10;
  const pt = (x, y) => N(x) + ' ' + N(y);
  const lineD = (pts) => 'M' + pts.map((p) => pt(p[0], p[1])).join('L');
  /* smooth curve: points are control points, the curve runs through their midpoints (and both ends) */
  function smoothD(pts, cont) {
    let d = (cont ? 'L' : 'M') + pt(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      d += 'Q' + pt(pts[i][0], pts[i][1]) + ' ' + pt((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    }
    const l = pts[pts.length - 1];
    return d + 'L' + pt(l[0], l[1]);
  }
  const circD = (x, y, r) => 'M' + pt(x - r, y) + 'a' + N(r) + ' ' + N(r) + ' 0 1 0 ' + N(2 * r) + ' 0a' + N(r) + ' ' + N(r) + ' 0 1 0 ' + N(-2 * r) + ' 0';
  const ellD = (x, y, rx, ry) => 'M' + pt(x - rx, y) + 'a' + N(rx) + ' ' + N(ry) + ' 0 1 0 ' + N(2 * rx) + ' 0a' + N(rx) + ' ' + N(ry) + ' 0 1 0 ' + N(-2 * rx) + ' 0';
  /* y of a polyline at x (linear) */
  function yAt(pts, x) {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1); }
    }
    return pts[pts.length - 1][1];
  }

  /* ------------------------------------------------------------------ scene builder */
  function Scene(seed) {
    const r = prng(seed);
    let n = 0, out = [];
    const defs = [];
    const stops = (st) => st.map((s, i) => {
      if (typeof s === 'string') s = [st.length === 1 ? 0 : i / (st.length - 1), s];
      return '<stop offset="' + (Math.round(s[0] * 1000) / 1000) + '" stop-color="' + s[1] + '"' + (s[2] != null && s[2] !== 1 ? ' stop-opacity="' + (Math.round(s[2] * 1000) / 1000) + '"' : '') + '/>';
    }).join('');
    const S = {
      r,
      rnd: (a, b) => a + (b - a) * r(),
      add(s) { out.push(s); },
      lin(st, x1, y1, x2, y2) {
        const id = 'g' + n++;
        defs.push('<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="' + N(x1) + '" y1="' + N(y1) + '" x2="' + N(x2) + '" y2="' + N(y2) + '">' + stops(st) + '</linearGradient>');
        return 'url(#' + id + ')';
      },
      vg(st, y1, y2) { return S.lin(st, 0, y1, 0, y2); },
      hg(st, x1, x2) { return S.lin(st, x1, 0, x2, 0); },
      rad(st, cx, cy, rr, fx, fy) {
        const id = 'g' + n++;
        defs.push('<radialGradient id="' + id + '" gradientUnits="userSpaceOnUse" cx="' + N(cx) + '" cy="' + N(cy) + '" r="' + N(rr) + '"' + (fx != null ? ' fx="' + N(fx) + '" fy="' + N(fy) + '"' : '') + '>' + stops(st) + '</radialGradient>');
        return 'url(#' + id + ')';
      },
      /* bounding-box gradients: one def shared by many small elements */
      bb(st, x1, y1, x2, y2) {
        const id = 'g' + n++;
        defs.push('<linearGradient id="' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' + stops(st) + '</linearGradient>');
        return 'url(#' + id + ')';
      },
      bbr(st) {
        const id = 'g' + n++;
        defs.push('<radialGradient id="' + id + '">' + stops(st) + '</radialGradient>');
        return 'url(#' + id + ')';
      },
      def(s) { defs.push(s); },
      clip(d) {
        const id = 'c' + n++;
        defs.push('<clipPath id="' + id + '"><path d="' + d + '"/></clipPath>');
        return 'url(#' + id + ')';
      },
      /* run fn, return what it drew as a string instead of adding it */
      cap(fn) { const saved = out; out = []; fn(); const s = out.join(''); out = saved; return s; },
      path(d, fill, extra) { if (d) out.push('<path d="' + d + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'); },
      rect(x, y, w, h, fill, extra) { out.push('<rect x="' + N(x) + '" y="' + N(y) + '" width="' + N(w) + '" height="' + N(h) + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'); },
      circ(x, y, rr, fill, extra) { out.push('<circle cx="' + N(x) + '" cy="' + N(y) + '" r="' + N(rr) + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'); },
      stroke(d, col, w, op, extra) { if (d) out.push('<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '"' + (op != null && op !== 1 ? ' stroke-opacity="' + op + '"' : '') + ' stroke-linecap="round" stroke-linejoin="round"' + (extra ? ' ' + extra : '') + '/>'); },
      svg() { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' + (defs.length ? '<defs>' + defs.join('') + '</defs>' : '') + out.join('') + '</svg>'; },
    };
    return S;
  }

  /* ------------------------------------------------------------------ painting helpers */
  function sky(S, st, y1, y2) { S.rect(-1, -1, 102, 103, S.vg(st, y1 || 0, y2 == null ? 100 : y2)); }
  function glow(S, x, y, rr, col, op) {
    op = op == null ? 0.8 : op;
    S.circ(x, y, rr, S.rad([[0, col, op], [0.35, col, op * 0.5], [1, col, 0]], x, y, rr));
  }
  function sun(S, x, y, rr, core, rim) { S.circ(x, y, rr, S.rad([[0, core], [0.65, core], [1, rim]], x, y, rr)); }
  function moonDisc(S, x, y, rr, col, shade) {
    S.circ(x, y, rr, S.rad([[0, col], [0.75, col], [1, shade]], x - rr * 0.25, y - rr * 0.25, rr * 1.25));
    S.path(circD(x - rr * 0.35, y - rr * 0.1, rr * 0.22) + circD(x + rr * 0.25, y + rr * 0.35, rr * 0.16) + circD(x + rr * 0.3, y - rr * 0.4, rr * 0.1), shade, 'opacity=".35"');
  }
  /* crescent lit on the right; th = thickness 0..1 */
  function crescent(S, x, y, rr, col, th) {
    const k = 1 - 2 * (th == null ? 0.35 : th);
    S.path('M' + pt(x, y - rr) + 'A' + N(rr) + ' ' + N(rr) + ' 0 1 1 ' + pt(x, y + rr) + 'A' + N(Math.abs(rr * k)) + ' ' + N(rr) + ' 0 1 ' + (k > 0 ? 0 : 1) + ' ' + pt(x, y - rr) + 'Z', col);
  }
  function stars(S, count, x0, y0, x1, y1, col, rmax) {
    const r = S.r, ds = ['', '', ''];
    rmax = rmax || 0.5;
    for (let i = 0; i < count; i++) {
      const x = x0 + r() * (x1 - x0), y = y0 + Math.pow(r(), 1.25) * (y1 - y0), k = Math.floor(r() * 3);
      ds[k] += circD(x, y, 0.12 + r() * rmax * (k + 1) / 3);
    }
    S.path(ds[0], col, 'opacity=".4"'); S.path(ds[1], col, 'opacity=".7"'); S.path(ds[2], col);
  }
  function twinkle(S, x, y, s, col) {
    glow(S, x, y, s * 1.8, col, 0.45);
    S.path('M' + pt(x, y - s) + 'Q' + pt(x, y) + ' ' + pt(x + s, y) + 'Q' + pt(x, y) + ' ' + pt(x, y + s) + 'Q' + pt(x, y) + ' ' + pt(x - s, y) + 'Q' + pt(x, y) + ' ' + pt(x, y - s) + 'Z', col);
  }
  /* midpoint-displacement ridge line; segs must be a power of two */
  function ridgeLine(S, x0, x1, y, amp, segs, rough, y0, y1) {
    const pts = new Array(segs + 1), r = S.r;
    pts[0] = y0 != null ? y0 : y + (r() - 0.5) * amp;
    pts[segs] = y1 != null ? y1 : y + (r() - 0.5) * amp;
    let step = segs, a = amp;
    while (step > 1) {
      const h = step / 2;
      for (let i = h; i < segs; i += step) pts[i] = (pts[i - h] + pts[i + h]) / 2 + (r() - 0.5) * a;
      a *= rough; step = h;
    }
    return pts.map((py, i) => [x0 + (x1 - x0) * i / segs, py]);
  }
  /* o: { y, amp, segs, rough, fill, smooth, x0, x1, y0, y1, rim, rimOp, rimW, extra } -> ridge points */
  function ridge(S, o) {
    const x0 = o.x0 == null ? -2 : o.x0, x1 = o.x1 == null ? 102 : o.x1;
    const pts = ridgeLine(S, x0, x1, o.y, o.amp, o.segs || 32, o.rough == null ? 0.55 : o.rough, o.y0, o.y1);
    const top = (o.smooth ? smoothD : lineD)(pts);
    S.path(top + 'L' + pt(x1, 103) + 'L' + pt(x0, 103) + 'Z', o.fill, o.extra);
    if (o.rim) S.stroke(top, o.rim, o.rimW || 0.5, o.rimOp == null ? 0.6 : o.rimOp);
    return pts;
  }
  /* hand-placed smooth hill: control points left->right, closed to the bottom */
  function hill(S, pts, fill, extra) {
    S.path(smoothD(pts) + 'L' + pt(pts[pts.length - 1][0], 103) + 'L' + pt(pts[0][0], 103) + 'Z', fill, extra);
  }
  /* painterly peak with a lit face, a shaded face, a jagged snow cap and an optional rim light.
     o: { x, top, base, wl, wr, lit, shade, shadeSide:'left'|'right', ridgeX, snow, snowLit, snowShade, jag, rim, segs } */
  function mountain(S, o) {
    const r = S.r, h = o.base - o.top, jag = o.jag == null ? 0.05 : o.jag, segs = o.segs || 7;
    const jit = (x0, y0, x1, y1, n, amt) => {
      const a = [];
      for (let i = 1; i < n; i++) { const t = i / n; a.push([x0 + (x1 - x0) * t + (r() - 0.5) * h * amt * 0.7, y0 + (y1 - y0) * t + (r() - 0.5) * h * amt]); }
      return a;
    };
    const B = o.base + 3, L = [o.x - o.wl, B], T = [o.x, o.top], R = [o.x + o.wr, B];
    const left = jit(L[0], L[1], T[0], T[1], segs, jag), right = jit(T[0], T[1], R[0], R[1], segs, jag);
    const outline = [L].concat(left, [T], right, [R]);
    const sl = o.shadeSide === 'left';
    const rx = o.ridgeX != null ? o.ridgeX : o.x + (sl ? -o.wl * 0.12 : o.wr * 0.12);
    const crease = jit(T[0], T[1], rx, B, segs, jag * 0.8);
    const shadow = sl ? [L].concat(left, [T], crease, [[rx, B]]) : [T].concat(right, [R], [[rx, B]], crease.slice().reverse());
    const od = lineD(outline) + 'Z', sd = lineD(shadow) + 'Z';
    S.path(od, o.lit);
    S.path(sd, o.shade);
    if (o.gully) {
      let gd = '';
      for (let i = 0; i < 9; i++) {
        const t = (i + 0.5) / 9, bx = L[0] + (R[0] - L[0]) * t, sy = o.top + h * (0.12 + r() * 0.2);
        const sx = o.x + (bx - o.x) * (sy - o.top) / h;
        gd += 'M' + pt(sx, sy) + 'Q' + pt((sx + bx) / 2 + (r() - 0.5) * h * 0.1, (sy + B) / 2) + ' ' + pt(bx, B - h * (0.1 + r() * 0.3));
      }
      S.add('<g clip-path="' + S.clip(od) + '">' + S.cap(() => S.stroke(gd, o.gully, Math.max(0.35, h * 0.012), 0.35)) + '</g>');
    }
    if (o.snow) {
      const sy = o.top + h * o.snow;
      const i0 = outline.findIndex((p) => p[1] < sy);
      let i1 = outline.length - 1;
      while (i1 > 0 && !(outline[i1][1] < sy)) i1--;
      const cut = (a, b) => { const t = (sy - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, sy]; };
      const cl = cut(outline[i0 - 1], outline[i0]), cr = cut(outline[i1], outline[i1 + 1]);
      const edge = [], k = 9;
      for (let i = 1; i < k; i++) { const t = i / k; edge.push([cr[0] + (cl[0] - cr[0]) * t, sy + (i % 2 ? r() * h * 0.16 : -r() * h * 0.04)]); }
      const cap = lineD([cl].concat(outline.slice(i0, i1 + 1), [cr], edge)) + 'Z';
      S.path(cap, o.snowLit);
      S.path(cap, o.snowShade, 'clip-path="' + S.clip(sd) + '"');
    }
    if (o.rim) S.stroke(lineD(sl ? [T].concat(right) : left.concat([T])), o.rim, o.rimW || 0.45, o.rimOp == null ? 0.75 : o.rimOp);
    return outline;
  }
  function haze(S, y0, y1, col, op0, op1) { S.rect(-1, y0, 102, y1 - y0, S.vg([[0, col, op0], [1, col, op1]], y0, y1)); }
  function fogBand(S, y, h, col, op) { S.rect(-1, y - h, 102, h * 2, S.vg([[0, col, 0], [0.5, col, op], [1, col, 0]], y - h, y + h)); }
  function water(S, y, st) { S.rect(-1, y, 102, 103 - y, S.vg(st, y, 100)); }
  function ripples(S, y0, y1, count, col, op, sw, x0, x1) {
    const r = S.r;
    let d = '';
    x0 = x0 == null ? -2 : x0; x1 = x1 == null ? 102 : x1;
    for (let i = 0; i < count; i++) {
      const t = Math.pow(r(), 1.3), y = y0 + (y1 - y0) * t, len = 1.2 + (1.5 + t * 10) * r();
      d += 'M' + pt(x0 + r() * (x1 - x0), y) + 'h' + N(len);
    }
    S.stroke(d, col, sw || 0.35, op);
  }
  /* glittering light path on water under a light source */
  function glitter(S, x, y0, y1, w0, w1, count, col, op, sw) {
    const r = S.r;
    let d = '';
    for (let i = 0; i < count; i++) {
      const t = Math.pow(r(), 0.9), y = y0 + (y1 - y0) * t, w = w0 + (w1 - w0) * t, len = 0.6 + (1 + t * 5) * r();
      d += 'M' + pt(x + (r() - 0.5) * 2 * w - len / 2, y) + 'h' + N(len);
    }
    S.stroke(d, col, sw || 0.45, op);
  }
  /* mirror everything in `content` across the horizontal line y (clipped below y) */
  function mirror(S, y, content, op) {
    S.add('<g clip-path="' + S.clip('M-2 ' + N(y) + 'H102V103H-2Z') + '"><g transform="matrix(1 0 0 -1 0 ' + N(2 * y) + ')"' + (op != null && op < 1 ? ' opacity="' + op + '"' : '') + '>' + content + '</g></g>');
  }
  function pineD(x, by, h, w) {
    const tiers = h > 7 ? 4 : 3, R = [];
    for (let i = 1; i <= tiers; i++) {
      const y = by - h + h * 0.88 * i / tiers, ww = w * (0.22 + 0.78 * i / tiers);
      R.push([x + ww, y]);
      if (i < tiers) R.push([x + ww * 0.32, y - h * 0.035]);
    }
    const tw = Math.max(0.22, w * 0.1);
    R.push([x + tw, by - h * 0.12], [x + tw, by + 0.5]);
    const Lf = R.map((p) => [2 * x - p[0], p[1]]).reverse();
    return lineD([[x, by - h]].concat(R, Lf)) + 'Z';
  }
  /* row of pines. o: { x0, x1, n, h:[min,max], y (number or fn(x)), yj, w, fill, extra } */
  function pines(S, o) {
    const r = S.r;
    let d = '';
    for (let i = 0; i < o.n; i++) {
      const x = o.x0 + (o.x1 - o.x0) * (i + 0.15 + r() * 0.7) / o.n;
      const h = o.h[0] + (o.h[1] - o.h[0]) * r();
      const by = (typeof o.y === 'function' ? o.y(x) : o.y) + (r() - 0.5) * (o.yj || 0);
      d += pineD(x, by, h, h * (o.w || 0.27));
    }
    S.path(d, o.fill, o.extra);
  }
  /* rounded broadleaf tree: cols = [shade, mid, light] */
  function treeBlob(S, x, by, rr, cols, trunk) {
    const r = S.r;
    if (trunk) S.path(lineD([[x - rr * 0.13, by + 0.3], [x - rr * 0.05, by - rr * 1.3], [x + rr * 0.05, by - rr * 1.3], [x + rr * 0.13, by + 0.3]]) + 'Z', trunk);
    const cy = by - rr * 1.5;
    let d0 = '', d1 = '', d2 = '';
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + r(); d0 += circD(x + Math.cos(a) * rr * 0.5, cy + Math.sin(a) * rr * 0.38, rr * (0.5 + r() * 0.15)); }
    for (let i = 0; i < 4; i++) d1 += circD(x - rr * 0.12 + (r() - 0.5) * rr * 0.7, cy - rr * 0.18 + (r() - 0.6) * rr * 0.45, rr * (0.34 + r() * 0.12));
    for (let i = 0; i < 3; i++) d2 += circD(x - rr * 0.3 + (r() - 0.5) * rr * 0.4, cy - rr * 0.42 + (r() - 0.5) * rr * 0.25, rr * (0.16 + r() * 0.08));
    S.path(d0, cols[0]); S.path(d1, cols[1]); if (cols[2]) S.path(d2, cols[2]);
  }
  function cloud(S, x, y, w, h, top, bot, op) {
    const r = S.r, n = Math.max(3, Math.round(w / h * 1.2));
    let d = ellD(x, y, w / 2, h * 0.26);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), px = x - w * 0.4 + w * 0.8 * t;
      const pr = h * (0.32 + 0.48 * Math.sin(Math.PI * (0.12 + 0.76 * t))) * (0.8 + r() * 0.4);
      d += circD(px, y - pr * 0.42, pr);
    }
    S.path(d, S.vg([top, bot], y - h * 0.9, y + h * 0.3), op != null && op < 1 ? 'opacity="' + op + '"' : '');
  }
  /* long thin sunset cloud streak */
  function streak(S, x, y, w, h, col, op) { S.path(ellD(x, y, w / 2, h / 2) + ellD(x + w * 0.18, y - h * 0.35, w * 0.3, h * 0.45), col, op != null ? 'opacity="' + op + '"' : ''); }
  function palm(S, x, by, h, lean, trunk, frond, hi) {
    const tx = x + lean, ty = by - h, cx = x + lean * 0.1, cy = by - h * 0.5, w = h * 0.045;
    S.path('M' + pt(x - w * 1.3, by + 0.3) + 'Q' + pt(cx - w, cy) + ' ' + pt(tx - w * 0.6, ty) + 'L' + pt(tx + w * 0.6, ty) + 'Q' + pt(cx + w, cy) + ' ' + pt(x + w * 1.3, by + 0.3) + 'Z', trunk);
    const L = h * 0.5;
    let d = '', d2 = '';
    [-172, -146, -118, -88, -58, -30, -6, 16].forEach((a, i) => {
      const ar = (a + (S.r() - 0.5) * 10) * Math.PI / 180, c = Math.cos(ar), s = Math.sin(ar);
      const len = L * (0.8 + S.r() * 0.35);
      const tip = [tx + c * len, ty + s * len + len * 0.42 * Math.abs(c) + len * 0.14];
      const mid = [tx + c * len * 0.5, ty + s * len * 0.5 - len * 0.12];
      const nx = -s, ny = c, ww = len * 0.14;
      const seg = 'M' + pt(tx, ty) + 'Q' + pt(mid[0] + nx * ww, mid[1] + ny * ww) + ' ' + pt(tip[0], tip[1]) + 'Q' + pt(mid[0] - nx * ww * 0.25, mid[1] - ny * ww * 0.25) + ' ' + pt(tx, ty) + 'Z';
      if (i % 2) d2 += seg; else d += seg;
    });
    S.path(d, frond); S.path(d2, hi || frond);
  }
  function birds(S, list, col, sw) {
    let d = '';
    list.forEach((b) => {
      const x = b[0], y = b[1], s = b[2];
      d += 'M' + pt(x - s, y - s * 0.2) + 'Q' + pt(x - s * 0.45, y - s * 0.65) + ' ' + pt(x, y) + 'Q' + pt(x + s * 0.45, y - s * 0.65) + ' ' + pt(x + s, y - s * 0.2);
    });
    S.stroke(d, col, sw || 0.4);
  }
  function rays(S, x, y, list, len, col, op) {
    let d = '';
    list.forEach((a) => {
      const a0 = (a[0] - a[1] / 2) * Math.PI / 180, a1 = (a[0] + a[1] / 2) * Math.PI / 180;
      d += 'M' + pt(x, y) + 'L' + pt(x + Math.cos(a0) * len, y + Math.sin(a0) * len) + 'L' + pt(x + Math.cos(a1) * len, y + Math.sin(a1) * len) + 'Z';
    });
    S.path(d, S.rad([[0, col, op], [1, col, 0]], x, y, len));
  }
  /* aurora curtain above a smooth base line: bright fringe at the bottom fading upward */
  function aurora(S, base, c1, c2, op) {
    const r = S.r;
    [[2.2, 0.85, c1], [5.5, 0.5, c1], [10, 0.32, c1], [17, 0.2, c2], [27, 0.12, c2]].forEach((b) => {
      const top = base.map((p) => [p[0], p[1] - b[0]]).reverse();
      S.path(smoothD(base) + smoothD(top, true) + 'Z', b[2], 'opacity="' + N(b[1] * op * 100) / 100 + '"');
    });
    let d = '';
    for (let i = 0; i < 46; i++) {
      const x = base[0][0] + r() * (base[base.length - 1][0] - base[0][0]), y = yAt(base, x) - 0.5;
      d += 'M' + pt(x, y) + 'v' + N(-(5 + r() * 20));
    }
    S.stroke(d, c1, 0.5, 0.22 * op);
  }
  /* soft painted-canvas texture: a tile of faint light and dark brush strokes over the whole scene */
  function canvasTexture(S) {
    const r = S.r;
    let dl = '', dd = '';
    for (let i = 0; i < 70; i++) {
      const x = r() * 30, y = r() * 30, l = 0.6 + r() * 2.2, a = (-6 + (r() - 0.5) * 50) * Math.PI / 180;
      const seg = 'M' + pt(x, y) + 'l' + N(Math.cos(a) * l) + ' ' + N(Math.sin(a) * l);
      if (i % 2) dl += seg; else dd += seg;
    }
    S.def('<pattern id="tx" width="30" height="30" patternUnits="userSpaceOnUse"><path d="' + dl + '" fill="none" stroke="#ffffff" stroke-width="1.7" stroke-opacity=".04" stroke-linecap="round"/><path d="' + dd + '" fill="none" stroke="#000000" stroke-width="1.7" stroke-opacity=".035" stroke-linecap="round"/></pattern>');
    S.rect(-1, -1, 102, 103, 'url(#tx)');
  }
  function vignette(S, op, col) { S.rect(-1, -1, 102, 103, S.rad([[0.5, col || '#120c1e', 0], [1, col || '#120c1e', op == null ? 0.38 : op]], 50, 46, 74)); }
  /* full-area hazy light bloom to unify a scene */
  function bloom(S, x, y, rr, col, op) { S.rect(-1, -1, 102, 103, S.rad([[0, col, op], [1, col, 0]], x, y, rr)); }
  /* painterly brush dabs: short strokes in a box, several tones, optional clip path d */
  function dabs(S, count, x0, y0, x1, y1, cols, len, sw, op, ang, clipD) {
    const r = S.r, ds = cols.map(() => '');
    for (let i = 0; i < count; i++) {
      const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), l = len * (0.5 + r()), a = (ang + (r() - 0.5) * 24) * Math.PI / 180;
      ds[Math.floor(r() * cols.length)] += 'M' + pt(x, y) + 'l' + N(Math.cos(a) * l) + ' ' + N(Math.sin(a) * l);
    }
    const body = S.cap(() => cols.forEach((c, i) => S.stroke(ds[i], c, sw, op)));
    S.add(clipD ? '<g clip-path="' + S.clip(clipD) + '">' + body + '</g>' : body);
  }
  /* battlement top edge: merlons from x0 to x1 sitting on y */
  function crenels(x0, x1, y, h, w) {
    let d = '';
    for (let x = x0; x + w <= x1 + 0.01; x += w * 2) d += 'M' + pt(x, y + 0.2) + 'v' + N(-h) + 'h' + N(w) + 'v' + N(h) + 'Z';
    return d;
  }
  /* karst / ink-wash peak that fades into mist at its base */
  function karst(S, x, base, top, w, col, fade) {
    const h = base - top;
    S.path(smoothD([[x - w, base], [x - w * 0.8, top + h * 0.3], [x - w * 0.35, top - h * 0.02], [x + w * 0.2, top + h * 0.02], [x + w * 0.75, top + h * 0.35], [x + w, base]]) + 'Z',
      S.vg([[0, col, 1], [fade == null ? 0.55 : fade, col, 0.85], [1, col, 0]], top, base));
  }
  /* hot-air balloon with gores, shading, basket */
  function balloon(S, x, y, rr, c1, c2, op) {
    const env = 'M' + pt(x - rr, y) + 'A' + N(rr) + ' ' + N(rr) + ' 0 0 1 ' + pt(x + rr, y) + 'Q' + pt(x + rr, y + rr * 0.85) + ' ' + pt(x + rr * 0.26, y + rr * 1.42) + 'L' + pt(x - rr * 0.26, y + rr * 1.42) + 'Q' + pt(x - rr, y + rr * 0.85) + ' ' + pt(x - rr, y) + 'Z';
    const g = S.cap(() => {
      S.path(env, c1);
      let sd = '';
      [-0.62, 0, 0.62].forEach((k) => { sd += ellD(x + k * rr, y + rr * 0.2, rr * (k ? 0.17 : 0.22), rr * 1.45); });
      S.add('<g clip-path="' + S.clip(env) + '">');
      S.path(sd, c2);
      S.rect(x - rr, y - rr, rr * 2, rr * 2.6, S.rad([[0, '#ffffff', 0.45], [0.5, '#ffffff', 0], [0.75, '#1a1030', 0.1], [1, '#1a1030', 0.4]], x - rr * 0.35, y - rr * 0.35, rr * 1.7));
      S.add('</g>');
      S.stroke('M' + pt(x - rr * 0.24, y + rr * 1.42) + 'L' + pt(x - rr * 0.16, y + rr * 1.78) + 'M' + pt(x + rr * 0.24, y + rr * 1.42) + 'L' + pt(x + rr * 0.16, y + rr * 1.78), '#4a3a30', Math.max(0.15, rr * 0.035));
      S.rect(x - rr * 0.17, y + rr * 1.76, rr * 0.34, rr * 0.24, '#7a4e30');
    });
    S.add(op != null && op < 1 ? '<g opacity="' + op + '">' + g + '</g>' : g);
  }
  /* sand dune: lit body under a smooth crest + a shadow face falling away after control point k */
  function dune(S, crest, k, sx, lit, shade, rim, bulge) {
    S.path(smoothD(crest) + 'L102 103L-2 103Z', lit);
    const M = [(crest[k][0] + crest[k + 1][0]) / 2, (crest[k][1] + crest[k + 1][1]) / 2];
    const right = sx > M[0];
    const rest = right ? crest.slice(k + 1) : crest.slice(0, k + 1).reverse();
    S.path(smoothD([M].concat(rest)) + 'L' + (right ? 102 : -2) + ' 103L' + pt(sx, 103) + 'Q' + pt((M[0] + sx) / 2 + (bulge == null ? 8 : bulge) * (right ? 1 : -1), (M[1] + 103) / 2) + ' ' + pt(M[0], M[1]) + 'Z', shade);
    if (rim) S.stroke(smoothD(crest), rim, 0.55, 0.8);
  }
  /* broad tropical leaf from (x,y) toward angle a (deg), length L, half-width w */
  function leafD(x, y, a, L, w) {
    const ar = a * Math.PI / 180, c = Math.cos(ar), s = Math.sin(ar), nx = -s, ny = c;
    const tip = [x + c * L, y + s * L], m = [x + c * L * 0.5, y + s * L * 0.5];
    return 'M' + pt(x, y) + 'Q' + pt(m[0] + nx * w * 2, m[1] + ny * w * 2) + ' ' + pt(tip[0], tip[1]) + 'Q' + pt(m[0] - nx * w * 2, m[1] - ny * w * 2) + ' ' + pt(x, y) + 'Z';
  }

  /* ------------------------------------------------------------------ scenes */
  const SCENES = [];
  const scene = (key, label, seed, fn) => SCENES.push({ key, label, seed, fn });

  scene('alpine-sunrise', 'Alpine sunrise', 101, (S) => {
    sky(S, ['#232c5c', '#4f4a8a', '#b4769c', '#f0a98c', '#ffdca2'], 0, 66);
    glow(S, 66, 46, 48, '#ffd49a', 0.75);
    streak(S, 22, 22, 30, 2.6, '#ffc3b0', 0.8);
    streak(S, 80, 14, 22, 2, '#ffcfb8', 0.65);
    sun(S, 66, 46, 5, '#fffbe8', '#ffe6a8');
    ridge(S, { y: 54, amp: 12, fill: S.vg(['#a48cc0', '#d6a8b8'], 42, 70) });
    haze(S, 44, 68, '#ffc8a8', 0, 0.55);
    mountain(S, { x: 42, top: 12, base: 80, wl: 52, wr: 46, lit: '#e0a0a4', shade: '#5a4a8c', snow: 0.42, snowLit: '#ffeadb', snowShade: '#a99ad2', shadeSide: 'left', ridgeX: 37, rim: '#fff3dc', gully: '#6a4a8a', jag: 0.045 });
    haze(S, 60, 82, '#eaa6ae', 0, 0.55);
    const p = ridge(S, { y: 74, amp: 8, smooth: true, fill: S.vg(['#4a3d78', '#2b2452'], 66, 92) });
    pines(S, { x0: -4, x1: 104, n: 30, h: [4, 8], y: (x) => yAt(p, x) + 2.5, fill: '#2b2452' });
    const q = ridge(S, { y: 90, amp: 5, smooth: true, fill: '#1b1636' });
    pines(S, { x0: -4, x1: 104, n: 11, h: [8, 15], y: (x) => yAt(q, x) + 3, fill: '#1b1636' });
    birds(S, [[73, 30, 1.6], [78, 27, 1.2], [69, 25.5, 1]], '#4a3058', 0.4);
  });

  scene('golden-dunes', 'Golden dunes', 102, (S) => {
    sky(S, ['#5068b0', '#b58eb6', '#f4b48c', '#ffe2a6'], 0, 52);
    glow(S, 28, 45, 34, '#ffe6a6', 0.85);
    sun(S, 28, 45, 4.2, '#fffbe6', '#ffeab4');
    streak(S, 64, 26, 34, 2.2, '#ffd2b8', 0.6);
    hill(S, [[-2, 49], [18, 46], [40, 49], [66, 44], [102, 48]], '#e8a576');
    haze(S, 40, 54, '#ffd8b0', 0, 0.6);
    dune(S, [[-2, 60], [14, 55], [30, 51], [44, 53], [62, 58], [80, 62], [102, 60]], 2, 58, S.vg(['#f2a65a', '#e58a45'], 50, 75), S.vg(['#b3606c', '#8c4560'], 52, 75), '#ffd9a0');
    dune(S, [[-2, 80], [20, 74], [46, 66], [62, 63], [78, 68], [102, 76]], 2, 92, S.vg(['#ffb45e', '#f08b3a'], 62, 100), S.vg(['#9a4462', '#6c2d50'], 62, 100), '#ffe0a8');
    dune(S, [[-2, 98], [12, 92], [28, 90], [52, 94], [102, 100]], 1, 64, S.vg(['#ffbf6a', '#f49a48'], 88, 102), S.vg(['#86365a', '#5c2446'], 88, 102), '#ffe6b0');
    // caravan on the middle crest
    let d = '';
    [[50, 63.7, 1], [55, 63.4, 0.95], [59.5, 63.9, 0.9]].forEach((c) => {
      const x = c[0], y = c[1], s = c[2];
      d += ellD(x, y - 2 * s, 1.5 * s, 0.75 * s) + circD(x + 0.2 * s, y - 2.6 * s, 0.6 * s);
      d += 'M' + pt(x - 1.3 * s, y - 2.3 * s) + 'L' + pt(x - 2.2 * s, y - 3.6 * s) + 'L' + pt(x - 2.9 * s, y - 3.5 * s) + 'L' + pt(x - 2.8 * s, y - 3.1 * s) + 'L' + pt(x - 1.6 * s, y - 1.7 * s) + 'Z';
      d += 'M' + pt(x - 1 * s, y - 1.6 * s) + 'h' + N(0.35 * s) + 'v' + N(1.7 * s) + 'h' + N(-0.35 * s) + 'Z' + 'M' + pt(x + 0.8 * s, y - 1.6 * s) + 'h' + N(0.35 * s) + 'v' + N(1.7 * s) + 'h' + N(-0.35 * s) + 'Z';
    });
    S.path(d, '#4a2140');
  });

  scene('aurora-peaks', 'Aurora over snowy peaks', 103, (S) => {
    sky(S, ['#030714', '#091a35', '#11385a', '#1d5a6c'], 0, 70);
    stars(S, 110, 0, 0, 100, 60, '#eaf6ff', 0.42);
    aurora(S, [[-4, 44], [14, 34], [30, 40], [48, 26], [66, 30], [84, 20], [104, 26]], '#58ffb4', '#a070ff', 1);
    aurora(S, [[-4, 30], [20, 22], [40, 28], [64, 16], [104, 14]], '#4af0c8', '#7a6aff', 0.5);
    glow(S, 50, 50, 50, '#3affa0', 0.12);
    mountain(S, { x: 28, top: 38, base: 74, wl: 34, wr: 28, lit: '#8fd2d8', shade: '#29466c', snow: 0.62, snowLit: '#e6fdff', snowShade: '#6f9dc4', shadeSide: 'right', jag: 0.06, gully: '#1c3458' });
    mountain(S, { x: 70, top: 31, base: 74, wl: 30, wr: 38, lit: '#9fe0dc', shade: '#22406a', snow: 0.6, snowLit: '#effffc', snowShade: '#6b98c2', shadeSide: 'right', jag: 0.06, gully: '#1c3458' });
    hill(S, [[-2, 80], [20, 72], [50, 76], [80, 70], [102, 74]], S.vg(['#d4f0f2', '#8fb6cf'], 70, 100));
    const q = ridgeLine(S, -2, 102, 84, 4, 16, 0.5);
    pines(S, { x0: -4, x1: 104, n: 22, h: [6, 13], y: (x) => yAt(q, x), fill: '#0a1828' });
    hill(S, [[-2, 92], [30, 86], [70, 90], [102, 86]], S.vg(['#b8dce8', '#6f94b4'], 84, 102));
  });

  scene('island-dusk', 'Tropical island at dusk', 104, (S) => {
    sky(S, ['#1a3060', '#4c5a9a', '#d88894', '#ff9e7e', '#ffcc8e'], 0, 62);
    glow(S, 30, 60, 42, '#ffc08a', 0.7);
    streak(S, 30, 30, 36, 2.6, '#ffb8b0', 0.55);
    streak(S, 76, 20, 30, 2, '#f6a8b0', 0.45);
    streak(S, 62, 44, 40, 1.8, '#ffb0a0', 0.5);
    sun(S, 30, 59.5, 5.5, '#fff3cc', '#ffcf94');
    const above = S.cap(() => {
      S.path(smoothD([[36, 61], [44, 57.6], [58, 56.6], [72, 58], [82, 61]]) + 'Z', '#0e1a2c');
      palm(S, 50, 58, 19, -6, '#0e1a2c', '#0e1a2c');
      palm(S, 58, 58, 24, 5, '#0e1a2c', '#0e1a2c');
      palm(S, 66, 58.5, 15, 7, '#0e1a2c', '#0e1a2c');
    });
    water(S, 60, ['#f0a08a', '#2e6e80', '#0e2c44']);
    S.add(above);
    mirror(S, 60.2, above, 0.42);
    glitter(S, 30, 60.5, 100, 1.5, 16, 90, '#ffd6a8', 0.75, 0.5);
    ripples(S, 61, 100, 36, '#ffd6b8', 0.3);
    birds(S, [[42, 36, 1.4], [46, 33.5, 1.1]], '#1a2a40', 0.38);
  });

  scene('lighthouse', 'Lighthouse on a cliff', 105, (S) => {
    sky(S, ['#2a80cc', '#6bb4e6', '#cdebf8'], 0, 60);
    cloud(S, 24, 24, 30, 8, '#ffffff', '#cbdcec', 0.95);
    cloud(S, 84, 12, 22, 5.5, '#ffffff', '#d4e4f0', 0.85);
    water(S, 60, ['#5aa8da', '#2274b2', '#124a80']);
    S.path(smoothD([[-2, 61], [4, 56.5], [14, 56], [24, 60.5]]) + 'Z', '#7d9fbc');
    ripples(S, 61, 100, 46, '#e0f4ff', 0.35);
    // cliff
    S.path('M24 103L30 76Q32 62 40 55L102 52L102 103Z', S.vg(['#a89282', '#6c5a52', '#4a3c38'], 52, 100));
    S.stroke('M33 70L60 68M31 80L70 79M35 63L56 61M29 90L80 90', '#3e3230', 0.5, 0.35);
    S.path('M38 57Q42 52.5 50 52L102 49.6L102 54L52 55.6Q44 56.4 38 57Z', S.vg(['#7ccc56', '#3f8f3c'], 49, 57));
    // keeper's cottage
    S.path('M70 50.6h10v-4.5h-10Z', '#f4f0e8'); S.path('M69 46.4L75 42.4L81 46.4Z', '#c8403c'); S.rect(72, 47.6, 1.6, 1.6, '#3a4a6a'); S.rect(76.4, 47.6, 1.6, 1.6, '#3a4a6a');
    // tower
    const x = 58, yb = 51.5, yt = 24.5, wb = 4.4, wt = 2.9;
    const wAt = (y) => wt + (wb - wt) * (y - yt) / (yb - yt);
    for (let i = 0; i < 5; i++) {
      const y0 = yt + (yb - yt) * i / 5, y1 = yt + (yb - yt) * (i + 1) / 5;
      S.path(lineD([[x - wAt(y0), y0], [x + wAt(y0), y0], [x + wAt(y1), y1], [x - wAt(y1), y1]]) + 'Z', i % 2 ? '#f6f2ea' : '#d6343a');
    }
    S.path(lineD([[x + 0.6, yt], [x + wt, yt], [x + wb, yb], [x + 0.9, yb]]) + 'Z', '#2a1830', 'opacity=".22"');
    glow(S, x, 20.5, 14, '#fff6c0', 0.65);
    S.rect(x - 5.2, 23.4, 10.4, 1.4, '#2b2b36');
    S.rect(x - 2.4, 17.6, 4.8, 5.8, '#fff4b8');
    S.stroke('M' + pt(x - 0.8, 17.6) + 'v5.8M' + pt(x + 0.8, 17.6) + 'v5.8', '#c8a860', 0.3);
    S.path('M' + pt(x - 3, 17.8) + 'Q' + pt(x, 12.6) + ' ' + pt(x + 3, 17.8) + 'Z', '#c8323a');
    S.stroke('M' + pt(x, 14.4) + 'v-2.4', '#2b2b36', 0.4);
    // surf
    ripples(S, 72, 86, 26, '#ffffff', 0.85, 0.6, 22, 40);
    glow(S, 30, 80, 10, '#ffffff', 0.4);
    birds(S, [[38, 30, 1.5], [42, 27, 1.1], [83, 32, 1.2]], '#41566e', 0.38);
  });

  scene('blossom-hill', 'Cherry blossom hill', 106, (S) => {
    sky(S, ['#8fcdf0', '#cfe9f6', '#ffe8ef'], 0, 72);
    cloud(S, 18, 18, 26, 6, '#ffffff', '#f2d8e6', 0.9);
    cloud(S, 86, 26, 20, 5, '#ffffff', '#f4dde8', 0.8);
    hill(S, [[-2, 66], [20, 57], [44, 62], [70, 55], [102, 61]], '#b9ddc4');
    haze(S, 54, 70, '#f8e6ee', 0, 0.5);
    hill(S, [[-2, 92], [14, 80], [38, 69], [62, 68], [86, 76], [102, 84]], S.vg(['#97d47e', '#4f9a50'], 66, 100));
    S.path('M62 103Q58 90 52 82Q48 76 50 71', 'none', 'stroke="#efe0c0" stroke-width="2.2" stroke-linecap="round" opacity=".8"');
    // trunk + boughs
    S.path('M47 71Q48 62 45.5 54L48 54Q50.5 61 51.5 64Q54 58 60 53.5L61 54.8Q55.5 60 53.2 66Q53 69 54 71Z', '#5c3a40');
    S.stroke('M46.2 56Q40 50 34 48.5M50 60Q46 52 48 44M57 56Q64 52 69 51', '#5c3a40', 0.9);
    // canopy
    const r = S.r, ds = ['', '', '', ''];
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI * 2, rr = Math.sqrt(r());
      const x = 50 + Math.cos(a) * rr * 25, y = 43 + Math.sin(a) * rr * 13;
      const lvl = Math.max(0, Math.min(3, Math.floor(((50 - x) / 25 * 0.6 + (43 - y) / 13 * 0.9 + 1.2) * 1.6 + (r() - 0.5))));
      ds[lvl] += circD(x, y, 3 + r() * 3.2);
    }
    S.path(ds[0], '#d86d9c'); S.path(ds[1], '#f190b8'); S.path(ds[2], '#ffb4d0'); S.path(ds[3], '#ffdcea');
    let pd = '';
    for (let i = 0; i < 26; i++) pd += ellD(10 + r() * 80, 30 + r() * 64, 0.7, 0.4);
    S.path(pd, '#ffc6dc', 'opacity=".9"');
    let fd = '';
    for (let i = 0; i < 30; i++) { const x = r() * 100, y = 82 + r() * 18; fd += circD(x, y, 0.45); }
    S.path(fd, '#fff4f8', 'opacity=".85"');
  });

  scene('lavender-rows', 'Lavender field', 107, (S) => {
    sky(S, ['#3e4ea6', '#9a6aaa', '#f4906a', '#ffcf72'], 0, 54);
    glow(S, 50, 53, 44, '#ffd27a', 0.85);
    sun(S, 50, 52.4, 5, '#fffbe6', '#ffe09a');
    streak(S, 24, 24, 34, 2.2, '#ffb0a0', 0.55);
    streak(S, 74, 34, 30, 1.6, '#ffc0a0', 0.5);
    hill(S, [[-2, 54], [18, 50.4], [36, 53], [70, 50.6], [102, 53.4]], '#7a5a96');
    treeBlob(S, 77, 53, 3.6, ['#34264a', '#45325e'], '#34264a');
    S.path('M20 52.6V49.4L22.6 47.4L25.2 49.4V52.6Z', '#4a3658');
    S.rect(-1, 53, 102, 50, S.vg(['#5a6a3a', '#34441e'], 53, 100));
    const vx = 50, vy = 53;
    let d = '';
    for (let i = -10; i <= 10; i++) { const xc = vx + i * 13.5; d += 'M' + pt(vx + i * 0.05, vy) + 'L' + pt(xc + 6 + i * 20, 103) + 'L' + pt(xc - 6 + i * 20, 103) + 'Z'; }
    S.path(d, S.vg(['#b49ae0', '#8a5ad0', '#6a2eb4'], 53, 100));
    haze(S, 53, 64, '#e8b8c8', 0.85, 0);
    const r = S.r;
    let sd = '', sd2 = '';
    for (let i = -4; i <= 4; i++) {
      for (let k = 0; k < 12; k++) {
        const t = 0.45 + k * 0.05, y = vy + (103 - vy) * t, x = vx + (i * 33.5) * t + (r() - 0.5) * 9 * t, s = 'M' + pt(x, y) + 'v' + N(-3 * t);
        if (k % 2) sd += s; else sd2 += s;
      }
    }
    S.stroke(sd, '#d6c0ff', 0.8, 0.75); S.stroke(sd2, '#5a2a9a', 0.8, 0.6);
    birds(S, [[62, 30, 1.4], [66, 27.6, 1.1]], '#5a3060', 0.4);
  });

  scene('misty-pines', 'Misty pine forest', 108, (S) => {
    sky(S, ['#c6d6d0', '#e6ede6', '#d2e0da'], 0, 100);
    glow(S, 67, 23, 20, '#fffaf0', 0.95);
    sun(S, 67, 23, 5, '#fffdf8', '#f4f1e4');
    const layers = [[42, '#a8c0b8', [6, 11]], [55, '#86a69e', [8, 14]], [68, '#5f817a', [10, 19]], [83, '#38574f', [14, 24]], [98, '#1c3430', [18, 32]]];
    layers.forEach((L, i) => {
      const q = ridgeLine(S, -2, 102, L[0], 5, 16, 0.5);
      S.path(smoothD(q) + 'L102 103L-2 103Z', L[1]);
      pines(S, { x0: -4, x1: 104, n: 18 - i * 2, h: L[2], y: (x) => yAt(q, x) + 1, w: 0.24, fill: L[1] });
      if (i < 4) fogBand(S, L[0] + 2, 6, '#e8efe8', 0.7);
    });
    birds(S, [[30, 22, 1.5], [35, 19.5, 1.1], [26, 18.5, 0.9]], '#5a706a', 0.38);
  });

  scene('volcano-night', 'Volcano at night', 109, (S) => {
    sky(S, ['#06040e', '#170a1a', '#3e121a', '#6c2216'], 0, 72);
    stars(S, 40, 0, 0, 100, 30, '#ffe6d6', 0.4);
    glow(S, 50, 38, 44, '#ff4a12', 0.45);
    cloud(S, 46, 20, 44, 13, '#2c1218', '#8a3424', 0.95);
    cloud(S, 60, 10, 34, 9, '#22101a', '#5a2020', 0.9);
    cloud(S, 50, 31, 20, 7, '#5a1c16', '#d0521e', 0.95);
    S.path('M-2 103Q24 76 40 41L60 41Q76 76 102 103Z', S.vg(['#3a141a', '#1a0c12', '#0e080c'], 40, 100));
    S.path('M40 41L45 41Q38 70 18 103L-2 103Q24 76 40 41Z', '#58201e', 'opacity=".55"');
    glow(S, 50, 40, 16, '#ffb040', 0.9);
    S.path(ellD(50, 41, 10, 1.8), '#ffcc5a');
    const r = S.r;
    let fd = '';
    for (let i = 0; i < 40; i++) {
      const a = (-90 + (r() - 0.5) * 70) * Math.PI / 180, len = 2 + r() * 13;
      fd += circD(50 + Math.cos(a) * len, 40 + Math.sin(a) * len, 0.3 + r() * 0.6);
    }
    S.path(fd, '#ffd56a');
    const flow = (pts) => { const d = smoothD(pts); S.stroke(d, '#ff6a1a', 2.6, 0.35); S.stroke(d, '#ffa83a', 1, 0.95); };
    flow([[44, 42], [41, 52], [44, 62], [38, 74], [40, 88], [33, 103]]);
    flow([[56, 42], [60, 54], [57, 66], [64, 80], [62, 103]]);
    flow([[48, 42], [49, 50], [47, 58]]);
    hill(S, [[-2, 94], [30, 90], [64, 95], [102, 89]], '#0a0609');
    glow(S, 50, 100, 40, '#ff5a1a', 0.2);
  });

  scene('city-twilight', 'City skyline at twilight', 110, (S) => {
    sky(S, ['#0e1648', '#2a3a88', '#7656a6', '#e48a8c', '#ffc48c'], 0, 64);
    stars(S, 30, 0, 0, 100, 26, '#ffffff', 0.35);
    crescent(S, 22, 14, 3.6, '#fff2cc', 0.32);
    glow(S, 50, 64, 46, '#ff9a8a', 0.4);
    const r = S.r;
    const above = S.cap(() => {
      let bd = '';
      for (let x = -2; x < 102;) { const w = 4 + r() * 6, h = 8 + r() * 14; bd += 'M' + pt(x, 64) + 'v' + N(-h) + 'h' + N(w) + 'v' + N(h) + 'Z'; x += w - 0.5; }
      S.path(bd, '#5a4f92');
      let fd = '', wd = '';
      const tall = [[10, 6, 22], [17, 7, 15], [25, 5, 28], [31, 8, 19], [40, 6, 31], [47, 5, 24], [64, 7, 26], [72, 6, 18], [79, 8, 33], [88, 6, 21], [95, 7, 14], [-1, 7, 13]];
      tall.forEach((b) => {
        const x = b[0], w = b[1], h = b[2];
        fd += 'M' + pt(x, 64.5) + 'v' + N(-h) + 'h' + N(w) + 'v' + N(h) + 'Z';
        for (let cx = x + 1.2; cx < x + w - 0.6; cx += 1.6) {
          wd += 'M' + pt(cx, 64 - h + 1.6) + 'V64';
        }
      });
      // spire tower
      fd += 'M54.5 64.5L55.5 27L57 22L58.5 27L59.5 64.5Z';
      S.path(fd, '#171a3c');
      S.stroke(wd, '#ffd27a', 0.7, 0.85, 'stroke-dasharray=".8 1.1 .8 2.6 .8 1.1"');
      S.stroke('M57 22V12', '#171a3c', 0.5);
      S.circ(57, 12, 0.7, '#ff5a6a');
      glow(S, 57, 12, 3, '#ff5a6a', 0.7);
      S.stroke('M56.4 30V62M57.6 34V62', '#ffd27a', 0.4, 0.7, 'stroke-dasharray=".6 1.2"');
    });
    S.add(above);
    water(S, 64.5, ['#3a3a7a', '#1a1d48', '#0c0e2a']);
    mirror(S, 64.6, above, 0.38);
    let ld = '';
    for (let i = 0; i < 70; i++) { const x = r() * 100, y = 66 + Math.pow(r(), 1.5) * 32; ld += 'M' + pt(x, y) + 'h' + N(0.8 + r() * 2.5); }
    S.stroke(ld, '#ffd27a', 0.45, 0.6);
    ripples(S, 66, 100, 30, '#e8a0c0', 0.3);
  });

  scene('autumn-mirror', 'Autumn lake reflection', 111, (S) => {
    const above = S.cap(() => {
      sky(S, ['#5fa8e0', '#b6dcf2', '#eef3e6'], 0, 58);
      cloud(S, 72, 18, 30, 7, '#ffffff', '#d6e4ee', 0.9);
      ridge(S, { y: 44, amp: 12, fill: '#8ca6c2' });
      haze(S, 40, 56, '#e6eef0', 0, 0.6);
      hill(S, [[-2, 54], [20, 47], [48, 50], [76, 46], [102, 52]], '#58704a');
      const r = S.r;
      const pal = [['#b8401c', '#e2622a', '#ff9e46'], ['#cc7e16', '#f0aa26', '#ffd65e'], ['#86261e', '#bf3826', '#ee6a3a'], ['#2e5638', '#3e7448', '#5a945a']];
      for (let i = 0; i < 16; i++) {
        const x = -4 + i * 7 + r() * 4, rr = 4.2 + r() * 3.2;
        if (i % 5 === 2) pines(S, { x0: x - 2, x1: x + 2, n: 1, h: [12, 15], y: 58, fill: '#24452e' });
        else treeBlob(S, x, 58.5, rr, pal[Math.floor(r() * 3.3) % 4], '#4a2e22');
      }
      S.rect(-1, 57.6, 102, 1.2, '#3a2c22');
    });
    S.add(above);
    mirror(S, 58.4, above, 1);
    water(S, 58.4, [[0, '#2a5a86', 0.35], [1, '#0e2c4a', 0.75]]);
    ripples(S, 60, 100, 50, '#ffffff', 0.35, 0.4);
    ripples(S, 62, 100, 26, '#0e2c4a', 0.4, 0.5);
  });

  scene('starlit-camp', 'Starlit camp under the Milky Way', 112, (S) => {
    sky(S, ['#03050f', '#0a1430', '#172a4c', '#26425c'], 0, 74);
    const ux = 0.773, uy = -0.636, nx = 0.636, ny = 0.773, cx = 50, cy = 36;
    S.rect(-1, -1, 102, 103, S.lin([[0, '#b8a8ff', 0], [0.3, '#9a90e0', 0.25], [0.5, '#ffefe0', 0.42], [0.7, '#9a90e0', 0.25], [1, '#b8a8ff', 0]], cx - nx * 15, cy - ny * 15, cx + nx * 15, cy + ny * 15));
    const r = S.r;
    let dd = '';
    const lane = [];
    for (let i = -6; i <= 6; i++) lane.push([cx + ux * i * 10 + nx * (r() - 0.5) * 3, cy + uy * i * 10 + ny * (r() - 0.5) * 3]);
    dd = smoothD(lane) + smoothD(lane.map((p) => [p[0] + nx * 2.2, p[1] + ny * 2.2]).reverse(), true) + 'Z';
    S.path(dd, '#0a1028', 'opacity=".55"');
    let sd = '';
    for (let i = 0; i < 160; i++) {
      const t = (r() - 0.5) * 130, g = (r() + r() + r() - 1.5) * 9;
      sd += circD(cx + ux * t + nx * g, cy + uy * t + ny * g, 0.12 + r() * 0.22);
    }
    S.path(sd, '#fff8ee', 'opacity=".85"');
    stars(S, 70, 0, 0, 100, 70, '#eef2ff', 0.45);
    twinkle(S, 22, 16, 1.4, '#ffffff'); twinkle(S, 82, 54, 1.1, '#dfe8ff');
    ridge(S, { y: 66, amp: 16, fill: '#0b1426', rim: '#3a5a7c', rimOp: 0.5 });
    const q = ridgeLine(S, -2, 102, 84, 5, 16, 0.5);
    S.path(smoothD(q) + 'L102 103L-2 103Z', '#070d1a');
    pines(S, { x0: -4, x1: 30, n: 5, h: [10, 18], y: (x) => yAt(q, x) + 1, fill: '#070d1a' });
    pines(S, { x0: 74, x1: 104, n: 4, h: [12, 20], y: (x) => yAt(q, x) + 1, fill: '#070d1a' });
    glow(S, 46, 84, 28, '#ff9a3a', 0.5);
    S.path('M35 89L46 70.5L57.5 89Z', S.lin(['#ffe08a', '#ffa040', '#e8702a'], 40, 72, 56, 90));
    S.path('M46 70.5L57.5 89L52 89Z', '#c85a24', 'opacity=".55"');
    S.path('M43 89L46.5 79L50 89Z', '#fff2c0');
    S.stroke('M46 70.5L45.4 68.6M46 70.5L46.8 68.8', '#2a1a10', 0.4);
    glow(S, 64, 87.5, 6, '#ffb040', 0.9);
    S.path('M62.6 88.5Q63 85.6 64 84.4Q64.4 86.4 65.4 86.6Q65.6 87.8 65.2 88.5Z', '#ffd26a');
    S.stroke('M61.8 89L66.4 88.2M62 88.2L66.2 89', '#3a2418', 0.5);
  });

  scene('canyon-falls', 'Canyon waterfall', 113, (S) => {
    sky(S, ['#6fb2e0', '#cfe6ee'], 0, 30);
    S.path('M30 -2L70 -2L68 14L60 18L40 18L32 12Z', S.vg(['#e8a070', '#d07a50'], 0, 20), 'opacity=".9"');
    haze(S, 0, 22, '#f6d6c0', 0.2, 0.5);
    S.path('M36 16L64 16L66 80L34 80Z', S.vg(['#b45a34', '#7a3420'], 16, 80));
    // waterfall
    S.path('M43 16.5L57 16.5Q58 50 60 80L40 80Q42 50 43 16.5Z', S.vg(['#f4fbff', '#d6f0f6', '#bfe6ee'], 16, 80));
    const r = S.r;
    let wd = '';
    for (let i = 0; i < 22; i++) { const x = 43.5 + r() * 13; wd += 'M' + pt(x, 17 + r() * 10) + 'L' + pt(x + (x - 50) * 0.2, 40 + r() * 38); }
    S.stroke(wd, '#9fd2e2', 0.4, 0.7);
    S.stroke('M43.4 17L56.6 17', '#ffffff', 0.8, 0.9);
    // walls
    S.path('M-2 -2L33 -2L35 8L31 18L38 30L34 44L40 58L36 72L42 86L30 103L-2 103Z', S.hg(['#8c3a1e', '#c25a2c', '#ea8040'], -2, 40));
    S.path('M102 -2L67 -2L65 10L69 22L62 34L66 48L60 62L65 74L58 88L70 103L102 103Z', S.hg(['#d06a34', '#a4462a', '#6e2c1a'], 58, 102));
    S.stroke('M-2 20L30 18M-2 34L35 32M-2 50L37 49M-2 66L38 66M-2 82L40 84M102 24L67 22M102 40L64 40M102 56L62 56M102 70L63 72M102 86L60 88', '#5a2412', 0.6, 0.4);
    S.stroke('M2 24L30 22.5M4 54L36 53M104 46L65 45', '#ffb070', 0.5, 0.4);
    let gd = '';
    [[32, 19], [37, 31], [36, 59], [66, 23], [63, 49], [61, 75], [40, 73]].forEach((p) => { gd += ellD(p[0], p[1], 2.6, 1.1) + ellD(p[0] + 1.4, p[1] - 0.7, 1.6, 0.9); });
    S.path(gd, '#5e8a3a');
    // pool + mist
    S.path(ellD(50, 88, 22, 7), S.vg(['#5fd0c8', '#1f8a90'], 81, 95));
    glow(S, 50, 80, 20, '#ffffff', 0.85);
    ripples(S, 84, 94, 16, '#ffffff', 0.6, 0.4, 32, 68);
    S.path('M-2 103L-2 92Q14 88 28 94Q40 98 52 99Q70 96 82 92Q94 90 102 94L102 103Z', '#4a1e12');
  });

  scene('tulip-windmill', 'Windmill and tulip fields', 114, (S) => {
    sky(S, ['#3a94dc', '#88c6ee', '#e6f4fa'], 0, 56);
    cloud(S, 70, 20, 32, 8, '#ffffff', '#cfe2f0', 0.95);
    cloud(S, 12, 30, 18, 4.5, '#ffffff', '#d8e8f2', 0.85);
    const r = S.r;
    let td = '';
    for (let i = 0; i < 22; i++) { const x = r() * 104 - 2; td += circD(x, 55.5 - r() * 1.4, 1.4 + r() * 1.4); }
    S.path(td, '#3c6a3e');
    S.rect(-1, 55.5, 102, 48, S.vg(['#5a9a48', '#2e6a2a'], 55, 100));
    const cols = ['#e8364a', '#ffd23a', '#ff7aaa', '#ff8a2a', '#fbf6ee', '#b44ad0'];
    const vx = 62, vy = 49, c = S.clip('M-2 55.8H102V103H-2Z');
    const g = [], dots = cols.map(() => '');
    for (let k = -12; k <= 12; k++) {
      const xb = vx + k * 9.4, ci = (k + 60) % cols.length;
      g.push('<path d="M' + pt(vx + k * 0.12, vy) + 'L' + pt(xb + 3.2, 103) + 'L' + pt(xb - 3.2, 103) + 'Z" fill="' + cols[ci] + '"/>');
      for (let j = 0; j < 7; j++) { const t = 0.4 + j * 0.09, y = vy + (103 - vy) * t, x = vx + (xb - vx) * t; dots[ci] += circD(x + (r() - 0.5) * 2 * t, y - 0.6 * t, 0.9 * t); }
    }
    S.add('<g clip-path="' + c + '">' + g.join('') + '</g>');
    S.add('<g clip-path="' + c + '">' + S.cap(() => cols.forEach((col, i) => S.path(dots[i], col, 'opacity=".9"'))) + '</g>');
    S.add('<g clip-path="' + c + '"><path d="' + (() => { let d2 = ''; for (let k = -12; k <= 12; k++) { const xb = vx + k * 9.4; d2 += 'M' + pt(vx + k * 0.12, vy) + 'L' + pt(xb - 3.2, 103); } return d2; })() + '" fill="none" stroke="#1e4a1e" stroke-width=".6" stroke-opacity=".5"/></g>');
    haze(S, 55.5, 63, '#e6f2f6', 0.6, 0);
    const x = 30;
    S.path('M24.5 66L26.6 37L33.4 37L35.5 66Z', S.hg(['#7a6252', '#5a463c', '#3e302a'], 24, 36));
    S.path('M25.2 37.4Q30 30 34.8 37.4Z', '#3a2c28');
    S.rect(23.4, 51, 13.2, 1.3, '#2e2420');
    S.path('M28.6 66v-4.4q1.4 -1.6 2.8 0v4.4Z', '#2a201c');
    S.rect(29.2, 42.5, 1.6, 2.2, '#f4e6b8');
    const hx = x, hy = 36.2;
    [22, 112, 202, 292].forEach((a) => {
      const ar = a * Math.PI / 180, ux = Math.cos(ar), uy = Math.sin(ar), nx2 = -uy, ny2 = ux;
      const p = (t, s) => [hx + ux * t + nx2 * s, hy + uy * t + ny2 * s];
      S.path(lineD([p(2, 0), p(19, 0), p(19, 3.4), p(2.5, 3.4)]) + 'Z', '#f4ecdc', 'opacity=".92"');
      let ld = '';
      for (let t = 4; t <= 19; t += 3) ld += 'M' + pt(p(t, 0)[0], p(t, 0)[1]) + 'L' + pt(p(t, 3.4)[0], p(t, 3.4)[1]);
      ld += 'M' + pt(p(1, 1.7)[0], p(1, 1.7)[1]) + 'L' + pt(p(19, 1.7)[0], p(19, 1.7)[1]);
      S.stroke(ld, '#6a5446', 0.35);
      S.stroke(lineD([p(0, 0), p(19.5, 0)]), '#3a2c26', 0.7);
    });
    S.circ(hx, hy, 1.1, '#2a201c');
  });

  scene('hilltop-castle', 'Castle on a hill', 115, (S) => {
    sky(S, ['#18204e', '#3a3878', '#865894', '#e8929a', '#ffc69c'], 0, 76);
    stars(S, 40, 0, 0, 100, 34, '#ffffff', 0.4);
    glow(S, 80, 15, 12, '#fff0c8', 0.35);
    crescent(S, 80, 15, 4, '#fff0c8', 0.3);
    streak(S, 22, 44, 34, 2.2, '#f8a8b0', 0.5);
    streak(S, 78, 52, 30, 1.6, '#ffb8a8', 0.45);
    hill(S, [[-2, 72], [20, 64], [50, 69], [80, 62], [102, 67]], '#5a4a88');
    haze(S, 60, 76, '#eaa2b2', 0, 0.45);
    const hillFill = S.vg(['#404c7c', '#1e2448'], 56, 100);
    hill(S, [[-2, 98], [16, 82], [36, 61], [64, 59], [86, 74], [102, 84]], hillFill);
    S.path('M8 103Q20 90 34 82Q44 76 49 66', 'none', 'stroke="#9a88b8" stroke-width="1.6" stroke-linecap="round" opacity=".55"');
    // castle
    const lit = '#8a7aa8', dk = '#4a4470';
    let d = '';
    d += 'M36 63V50H64V63Z' + crenels(36, 64, 50, 1.6, 1.2);
    d += 'M33 63V39H40.5V63Z' + crenels(32.6, 40.9, 39, 1.8, 1.4);
    d += 'M59.5 63V42H66.5V63Z';
    d += 'M44 52V31H56V52Z' + crenels(43.6, 56.4, 31, 1.8, 1.3);
    d += 'M47.2 31.4V21H51.4V31.4Z';
    S.path(d, S.hg([lit, '#6a5e90', dk], 32, 68));
    S.path('M58.6 42.2L63 32.5L67.4 42.2Z' + 'M46.4 21.4L49.3 12.8L52.2 21.4Z', '#3a3060');
    S.path('M63 32.5L67.4 42.2L63.6 42.2Z' + 'M49.3 12.8L52.2 21.4L49.8 21.4Z', '#241e44');
    S.stroke('M49.3 12.8V9.2', '#2a2448', 0.35);
    S.path('M49.4 9.2h3l-0.8 0.8l0.8 0.8h-3Z', '#ff8a6a');
    S.path('M37.5 63V54H44V63Z' + 'M53.5 63V45H58V63Z' + 'M37.4 63V40.6H40.2V63Z', '#1a163a', 'opacity=".22"');
    S.path('M47.6 63v-4.2q2.4 -2.6 4.8 0v4.2Z', '#1c1834');
    let wd = '';
    [[36.2, 44], [48, 36], [52, 36], [48.6, 24.5], [62.2, 47], [41, 55], [58.6, 55]].forEach((p) => { wd += 'M' + pt(p[0], p[1]) + 'h1v1.6h-1Z'; });
    glow(S, 50, 40, 16, '#ffc870', 0.22);
    S.path(wd, '#ffd27a');
    hill(S, [[28, 66], [50, 61.6], [72, 66]], hillFill);
    treeBlob(S, 10, 84, 6, ['#121838', '#1a2048'], '#121838');
    treeBlob(S, 90, 88, 7, ['#121838', '#1a2048'], '#121838');
    pines(S, { x0: 70, x1: 84, n: 3, h: [8, 12], y: 78, fill: '#141a3c' });
  });

  scene('balloon-morning', 'Hot-air balloons at dawn', 116, (S) => {
    sky(S, ['#78bcea', '#bfe0f4', '#ffe9cc'], 0, 82);
    glow(S, 80, 74, 44, '#fff2cc', 0.6);
    cloud(S, 20, 70, 30, 5, '#ffffff', '#f2dccc', 0.6);
    ridge(S, { y: 74, amp: 8, smooth: true, fill: '#a9bed0' });
    fogBand(S, 77, 5, '#fff4e6', 0.7);
    const q = ridge(S, { y: 84, amp: 7, smooth: true, fill: '#7f9db0' });
    pines(S, { x0: -4, x1: 104, n: 16, h: [3, 6], y: (x) => yAt(q, x) + 1.5, fill: '#6d8ea2' });
    fogBand(S, 88, 4, '#fff1e2', 0.55);
    hill(S, [[-2, 96], [26, 90], [60, 94], [102, 89]], S.vg(['#6a9070', '#4a6e58'], 88, 102));
    balloon(S, 15, 22, 3.4, '#ff6aa0', '#ffffff', 0.85);
    balloon(S, 85, 44, 3, '#ff8a2a', '#2a5ab8', 0.85);
    balloon(S, 69, 54, 4.2, '#9a4ad0', '#ffb43a', 0.92);
    balloon(S, 78, 20, 7, '#2fa65a', '#ffe04a');
    balloon(S, 24, 48, 6, '#2a74d6', '#ffffff');
    balloon(S, 48, 26, 12, '#e3323c', '#ffd23a');
  });

  scene('rice-terraces', 'Rice terraces', 117, (S) => {
    sky(S, ['#cde2d8', '#eef2e0'], 0, 34);
    ridge(S, { y: 16, amp: 10, smooth: true, fill: '#a3c0b0' });
    fogBand(S, 22, 6, '#f2f6ea', 0.85);
    ridge(S, { y: 26, amp: 6, smooth: true, fill: '#7eaa8e' });
    fogBand(S, 30, 5, '#f2f6ea', 0.7);
    const curves = [];
    for (let k = 0; k <= 12; k++) {
      const y0 = 30 + Math.pow(k / 12, 1.35) * 76, a = 1.5 + k * 0.35, pts = [];
      for (let x = -4; x <= 104; x += 9) pts.push([x, y0 + a * Math.sin(x * 0.055 + k * 0.6) + a * 0.6 * Math.sin(x * 0.12 - k)]);
      curves.push(pts);
    }
    for (let k = 0; k < 12; k++) {
      const flooded = k % 4 === 1;
      const top = curves[k], bot = curves[k + 1];
      const yt = Math.min.apply(null, top.map((p) => p[1])), yb = Math.max.apply(null, bot.map((p) => p[1]));
      S.path(smoothD(top) + smoothD(bot.slice().reverse(), true) + 'Z', flooded ? S.vg(['#d6eef0', '#8cc6cc'], yt, yb) : S.vg([k % 2 ? '#c2e65c' : '#aede4c', k % 2 ? '#76b436' : '#5ea22e'], yt, yb));
      S.stroke(smoothD(bot), '#3e7a26', 0.5 + k * 0.06, 0.8);
      S.stroke(smoothD(top.map((p) => [p[0], p[1] + 0.6 + k * 0.05])), '#efffc0', 0.3 + k * 0.03, 0.55);
    }
    // hut
    S.path('M68 47.6h6v-3h-6Z', '#7a5236');
    S.path('M66.6 45L71 41.2L75.4 45Z', '#c8a058');
    treeBlob(S, 14, 40, 3.6, ['#2f6a34', '#3f8a40', '#5aa84a'], '#3a2a1e');
    treeBlob(S, 22, 38, 2.8, ['#2f6a34', '#3f8a40', '#5aa84a'], '#3a2a1e');
    palm(S, 84, 40, 9, 1.5, '#4a3a2a', '#2e6a30', '#3f8a3a');
  });

  scene('savanna-sunset', 'Savanna sunset', 118, (S) => {
    sky(S, ['#5e1c3a', '#bc3c2c', '#ee7628', '#ffb43c', '#ffe28c'], 0, 74);
    glow(S, 50, 60, 54, '#ffcf6a', 0.7);
    sun(S, 50, 58, 17, '#fff5c6', '#ffd66c');
    streak(S, 28, 42, 40, 2.2, '#7a2a3e', 0.55);
    streak(S, 74, 50, 34, 1.6, '#8a2e3a', 0.5);
    streak(S, 60, 30, 30, 1.4, '#8a2840', 0.4);
    const dk = '#200c10';
    hill(S, [[-2, 74], [30, 72.4], [70, 73.4], [102, 71.6]], dk);
    let td = '';
    [[6, 72.6, 1.6], [12, 72.4, 1.2], [88, 71.8, 1.8], [94, 71.6, 1.1]].forEach((t) => { td += ellD(t[0], t[1] - t[2], t[2] * 1.8, t[2] * 0.7) + 'M' + pt(t[0] - 0.2, t[1]) + 'v' + N(-t[2]) + 'h0.4v' + N(t[2]) + 'Z'; });
    S.path(td, dk);
    // acacia
    S.path('M63 74L63.6 60Q61 55 56 51.5L56.8 50.8Q61.4 54 64.4 57.6Q66 53 71 50.4L71.6 51.2Q67 54.4 65.6 59.4L66.4 74Z', dk);
    S.path(ellD(64, 50.4, 15.5, 2.5) + ellD(57.5, 48.8, 8.5, 2.1) + ellD(71, 49, 8.5, 1.9) + ellD(64, 47.6, 7, 1.6), dk);
    // giraffe
    S.path('M27 62Q28 58.6 32 58.6Q36 58.2 37.6 59.6Q38.2 62.6 36 63.6L28.6 63.6Q27 63 27 62Z' + 'M35.6 60L39.5 49.6L41.2 50L38.2 60.6Z' + ellD(41.6, 49.6, 2.1, 0.95), dk);
    S.stroke('M28.6 63L28 73.6M30.2 63L30.4 73.6M35 63L35.6 73.6M36.6 63L37.4 73.6M27.2 61.4L26.2 65.6M40.4 48.8L40.2 47.4M41.4 48.8L41.4 47.4M37.8 55L36.4 54.4', dk, 0.7);
    birds(S, [[30, 30, 1.6], [35, 27.6, 1.3], [26, 26.5, 1.1], [39, 31, 1]], '#401018', 0.42);
    let gd = '';
    for (let i = 0; i < 40; i++) { const x = S.r() * 104 - 2, h = 1 + S.r() * 2.2; gd += 'M' + pt(x, 74) + 'l' + N((S.r() - 0.5) * 1.2) + ' ' + N(-h); }
    S.stroke(gd, dk, 0.4);
  });

  scene('fjord', 'Fjord', 119, (S) => {
    const above = S.cap(() => {
      sky(S, ['#6aa2d6', '#bcdaf2', '#f6f0e0'], 0, 56);
      glow(S, 50, 40, 34, '#fff6dc', 0.6);
      cloud(S, 56, 14, 44, 8, '#ffffff', '#c0d4e6', 0.85);
      ridge(S, { y: 46, amp: 12, fill: '#a2b8cc', rim: '#ffffff', rimOp: 0.6 });
      haze(S, 40, 62, '#e6eef2', 0, 0.55);
      S.path('M28 63L35 46L42 40L47 50L47 63Z', '#6b8a86');
      S.path('M73 63L66 44L59 41L53 52L53 63Z', '#5c7a78');
      haze(S, 44, 63, '#dfe9ee', 0, 0.4);
      S.path('M-2 103L-2 16Q8 12 16 19L25 29Q31 40 35 58L37 64L37 103Z', S.hg(['#6e9a5e', '#4a7a4a', '#2e5440'], -2, 38));
      S.path('M102 103L102 11Q92 9 86 17L76 31Q68 43 64 58L62.5 64L62.5 103Z', S.hg(['#1e3a2c', '#2e4c3a', '#46684e'], 62, 102));
      S.stroke('M4 18L8 40M12 21L18 46M20 28L26 54M90 16L84 40M80 26L76 50M72 38L68 56', '#9ab8a0', 0.45, 0.35);
      S.stroke('M17 21Q16.4 34 18 46M27 34Q26.6 44 28.6 56', '#f4fbff', 0.5, 0.9);
      S.stroke('M2 15Q8 13 14 18M88 13Q94 10 100 12', '#ffffff', 0.9, 0.85);
    });
    S.add(above);
    water(S, 63.5, ['#4a7a98', '#1e4a66', '#0e2c44']);
    mirror(S, 63.6, above, 0.55);
    ripples(S, 65, 100, 44, '#dff0ff', 0.32);
    S.path('M45 76.4L55 76.4L53.4 78.8L46.4 78.8Z', '#c8302a');
    S.path('M48 76.5v-1.8h3.2v1.8Z', '#f4f0e8');
    S.stroke('M44.6 78.8L32 92M55.4 78.8L68 92', '#ffffff', 0.5, 0.6);
  });

  scene('moonlit-sea', 'Moonlit ocean', 120, (S) => {
    sky(S, ['#020a18', '#0a2240', '#16405c', '#235268'], 0, 62);
    stars(S, 70, 0, 0, 100, 50, '#e6f2ff', 0.4);
    glow(S, 50, 30, 40, '#cfe6ff', 0.32);
    moonDisc(S, 50, 30, 10, '#fbf6e2', '#c2bea8');
    streak(S, 36, 40, 44, 2.2, '#1c3a56', 0.9);
    S.stroke('M24 39.2Q36 38.2 52 39', '#b8d4ec', 0.35, 0.6);
    streak(S, 72, 22, 30, 1.6, '#1a3654', 0.8);
    S.path('M-2 62.6L6 60.8L14 61.6L18 62.6Z' + 'M78 62.6L86 61L96 61.4L102 62.6Z', '#081624');
    water(S, 62.5, ['#123852', '#0a2234', '#040e1a']);
    glitter(S, 50, 63, 100, 1.2, 20, 170, '#fff6dc', 0.85, 0.5);
    let wd = '';
    for (let i = 0; i < 26; i++) { const y = 66 + Math.pow(S.r(), 1.2) * 34, x = S.r() * 100, w = 3 + (y - 62) * 0.25; wd += 'M' + pt(x - w, y) + 'Q' + pt(x, y - 0.4 - (y - 62) * 0.03) + ' ' + pt(x + w, y); }
    S.stroke(wd, '#5a8aa8', 0.45, 0.45);
  });

  scene('stone-arch', 'Red rock arch at sunset', 121, (S) => {
    sky(S, ['#24326e', '#5652a0', '#d0849a', '#ffca92'], 0, 70);
    stars(S, 18, 0, 0, 100, 22, '#ffffff', 0.35);
    crescent(S, 20, 14, 3, '#fff2d0', 0.3);
    glow(S, 50, 64, 44, '#ffd6a0', 0.65);
    ridge(S, { y: 62, amp: 9, fill: S.vg(['#a07ab0', '#7a6098'], 54, 70), rim: '#ffd8e0', rimOp: 0.8 });
    haze(S, 56, 72, '#f6b0a0', 0, 0.5);
    hill(S, [[-2, 82], [20, 73], [50, 70.6], [80, 73], [102, 79]], S.vg(['#d8784a', '#a8482a', '#6a2a1a'], 70, 100));
    S.stroke(smoothD([[-2, 88], [24, 80], [52, 78], [80, 81], [102, 86]]) + smoothD([[-2, 96], [30, 88], [60, 87], [102, 92]]), '#5a2014', 0.6, 0.45);
    S.stroke(smoothD([[-2, 84], [24, 76], [52, 74], [80, 77], [102, 82]]), '#ffb478', 0.5, 0.5);
    const arch = 'M29.6 73.4L31 52Q30.4 29 50 25.4Q69.6 29 69.2 50L71 73.4L63.8 73.4L62.8 53Q62.4 36 50 34Q37.6 36 37.4 54L36.6 73.4Z';
    S.path(arch, S.vg(['#ff9e5e', '#e2683a', '#a83e26', '#7a2c1c'], 25, 74));
    S.add('<g clip-path="' + S.clip(arch) + '">' + S.cap(() => {
      S.rect(56, 20, 20, 56, '#4a1612', 'opacity=".3"');
      S.stroke('M20 40Q50 22 80 40M20 48Q50 30 80 48M20 62H80', '#6a2414', 0.5, 0.45);
    }) + '</g>');
    S.stroke('M31 52Q30.4 29 50 25.4Q62 27.6 66.6 36', '#ffd6a8', 0.7, 0.75);
    S.path(ellD(50, 74.4, 24, 2), '#4a160e', 'opacity=".35"');
    S.path(circD(50.4, 69.2, 0.55) + 'M49.8 69.8h1.2l0.2 3.4h-1.6Z', '#24100c');
  });

  scene('bamboo-grove', 'Bamboo grove', 122, (S) => {
    sky(S, ['#f0f8d8', '#bfe090', '#78b452'], 0, 100);
    glow(S, 32, 6, 60, '#fffde6', 0.75);
    rays(S, 30, -6, [[62, 5], [76, 4], [92, 6], [108, 4]], 120, '#ffffe8', 0.4);
    const r = S.r;
    const layer = (n, w, col, hi, nodeCol, leafCol) => {
      let d = '', hd = '', nd = '', ld = '';
      for (let i = 0; i < n; i++) {
        const x = -4 + (i + r() * 0.8) * 108 / n, ww = w * (0.85 + r() * 0.3), lean = (r() - 0.5) * 4;
        d += 'M' + pt(x, 103) + 'L' + pt(x + lean, -2) + 'h' + N(ww) + 'L' + pt(x + ww, 103) + 'Z';
        hd += 'M' + pt(x + ww * 0.25, 103) + 'L' + pt(x + lean + ww * 0.25, -2);
        for (let y = 4 + r() * 8; y < 100; y += 9 + r() * 5) {
          const xo = x + lean * (1 - (y + 2) / 105);
          nd += 'M' + pt(xo - 0.2, y) + 'h' + N(ww + 0.4);
          if (r() < 0.35) { const s = r() < 0.5 ? 1 : -1; ld += leafD(xo + (s > 0 ? ww : 0), y, s > 0 ? 18 + r() * 30 : 162 - r() * 30, 5 + w * 0.8, 0.5 + w * 0.08) + leafD(xo + (s > 0 ? ww : 0), y, s > 0 ? 48 + r() * 20 : 132 - r() * 20, 4 + w * 0.7, 0.45 + w * 0.07); }
        }
      }
      S.path(d, col); S.stroke(hd, hi, w * 0.22, 0.6); S.stroke(nd, nodeCol, 0.5, 0.9); S.path(ld, leafCol);
    };
    layer(16, 1.4, '#a6d27c', '#d8f0b0', '#7aa858', '#9ccc70');
    fogBand(S, 60, 30, '#f2fadc', 0.35);
    layer(10, 2.8, '#5f9e3c', '#a6d46e', '#3a6a24', '#4f8f34');
    layer(5, 5.2, '#2f6a28', '#6aa848', '#1a3e16', '#2a5a22');
    S.path(smoothD([[-2, 96], [30, 93], [70, 95], [102, 92]]) + 'L102 103L-2 103Z', '#3a5a2a');
  });

  scene('pagoda-mist', 'Pagoda in the mist', 123, (S) => {
    sky(S, ['#f6eadc', '#f0d8bc', '#e6c4a6'], 0, 100);
    glow(S, 72, 24, 16, '#ff9a6a', 0.4);
    sun(S, 72, 24, 6, '#e85c3c', '#d8462c');
    karst(S, 14, 70, 30, 16, '#c6b2ac');
    karst(S, 86, 66, 22, 14, '#beaaa6');
    karst(S, 58, 72, 40, 12, '#b8a6a6');
    fogBand(S, 62, 10, '#f6eadc', 0.7);
    karst(S, 76, 92, 46, 16, '#7e7c8c', 0.6);
    karst(S, 4, 96, 50, 18, '#6e6c7c', 0.6);
    fogBand(S, 82, 10, '#f6eadc', 0.65);
    // rock + pagoda
    S.path(smoothD([[20, 103], [26, 86], [32, 74], [40, 70.6], [50, 72], [56, 84], [62, 103]]) + 'Z', S.vg(['#3e3c4a', '#2a2834', '#f0e0cc'], 70, 103));
    const x = 41, dk = '#2a2832', red = '#a8382e';
    let roofs = '', bodies = '';
    for (let i = 0; i < 5; i++) {
      const y = 70.8 - i * 6.4, w = 9 - i * 1.25, bw = w * 0.55;
      bodies += 'M' + pt(x - bw, y) + 'v-3.6h' + N(bw * 2) + 'v3.6Z';
      const ry = y - 3.4;
      roofs += 'M' + pt(x - w, ry - 1.3) + 'Q' + pt(x - w * 0.6, ry + 0.3) + ' ' + pt(x, ry + 0.2) + 'Q' + pt(x + w * 0.6, ry + 0.3) + ' ' + pt(x + w, ry - 1.3) + 'Q' + pt(x + w * 0.62, ry - 1) + ' ' + pt(x + w * 0.45, ry - 2.6) + 'L' + pt(x - w * 0.45, ry - 2.6) + 'Q' + pt(x - w * 0.62, ry - 1) + ' ' + pt(x - w, ry - 1.3) + 'Z';
    }
    S.path(bodies, red);
    S.path(roofs, dk);
    S.stroke('M' + pt(x, 38.2) + 'V31.6', dk, 0.5);
    S.path(circD(x, 33.6, 0.6) + circD(x, 35.4, 0.6), dk);
    let wd = '';
    for (let i = 0; i < 5; i++) wd += 'M' + pt(x - 0.6, 70.8 - i * 6.4 - 2.6) + 'h1.2v1.8h-1.2Z';
    S.path(wd, '#ffcf80');
    // pine bough
    S.stroke('M104 8Q90 10 80 6Q72 4 66 7M86 8.6Q82 13 76 14', '#2a2626', 1.1);
    let nd = '';
    [[94, 9.6, 4.6], [84, 7.6, 4], [74, 5.6, 3.6], [79, 13.4, 3], [68, 7.4, 2.6]].forEach((c) => { nd += ellD(c[0], c[1] + 1, c[2], 1.6) + ellD(c[0] + 1, c[1] - 0.4, c[2] * 0.7, 1.2); });
    S.path(nd, '#2e3a32');
    birds(S, [[58, 30, 1.4], [62, 27.5, 1.1], [54, 27, 0.9]], '#3a3438', 0.4);
  });

  scene('snowy-cabin', 'Snowy cabin', 124, (S) => {
    sky(S, ['#16265a', '#36569c', '#8696cc', '#e6b6c8'], 0, 64);
    stars(S, 36, 0, 0, 100, 30, '#ffffff', 0.4);
    ridge(S, { y: 50, amp: 14, fill: S.vg(['#b6c4ea', '#8a9cd0'], 38, 66), rim: '#ffffff', rimOp: 0.8 });
    haze(S, 48, 66, '#d8c0d8', 0, 0.5);
    hill(S, [[-2, 66], [30, 60], [62, 64], [102, 58]], S.vg(['#e2eafa', '#a8b8dc'], 58, 80));
    const snowPine = (x, by, h) => {
      S.path(pineD(x, by, h, h * 0.3), '#1c3848');
      let d = '';
      for (let i = 1; i <= 4; i++) { const y = by - h + h * 0.88 * i / 4, ww = h * 0.3 * (0.22 + 0.78 * i / 4); d += 'M' + pt(x - ww, y) + 'Q' + pt(x - ww * 0.4, y - h * 0.1) + ' ' + pt(x, y - h * 0.2); }
      S.stroke(d, '#f2f6ff', h * 0.06, 0.95);
    };
    [[12, 70, 16], [22, 68, 11], [80, 69, 15], [90, 72, 19], [70, 66, 9]].forEach((p) => snowPine(p[0], p[1], p[2]));
    glow(S, 50, 74, 26, '#ffb860', 0.35);
    // cabin
    S.path('M39.5 76V64.6H60.5V76Z', S.hg(['#8a5236', '#6a3a26'], 40, 60));
    S.stroke('M39.5 67.4H60.5M39.5 70.4H60.5M39.5 73.4H60.5', '#4a2618', 0.35, 0.8);
    S.path('M56 60V55h2.6v5Z', '#5a3a30');
    S.path('M35.6 65.4L50 54.6L64.4 65.4Q50 67.4 35.6 65.4Z', '#f6f9ff');
    S.path('M50 54.6L64.4 65.4Q57 66.6 52 66.4Z', '#b8c6e4');
    S.path('M55.6 55.2h3.4v-1h-3.4Z', '#ffffff');
    S.path('M57.4 52Q55 48 58.6 45Q61.6 42 59 38', 'none', 'stroke="#c8d0e8" stroke-width="1.6" stroke-linecap="round" opacity=".45"');
    glow(S, 44, 70.4, 5, '#ffc460', 0.8); glow(S, 56, 70.4, 5, '#ffc460', 0.8);
    S.path('M42.6 68.6h3v3.2h-3Z' + 'M54.4 68.6h3v3.2h-3Z', '#ffd27a');
    S.path('M48.4 76v-5.6h3.2V76Z', '#3a2016');
    hill(S, [[-2, 92], [40, 78], [70, 82], [102, 88]], S.vg(['#f2f6ff', '#bccbe8'], 76, 100));
    S.path(ellD(50, 79, 12, 2.2), '#ffcf80', 'opacity=".3"');
    let fd = '';
    for (let i = 0; i < 10; i++) fd += ellD(50 + Math.sin(i) * 2 + (i % 2 ? 1 : -1), 80 + i * 2.2, 0.5, 0.3);
    S.path(fd, '#9aaad0');
    let sd = '';
    for (let i = 0; i < 60; i++) sd += circD(S.r() * 100, S.r() * 100, 0.2 + S.r() * 0.35);
    S.path(sd, '#ffffff', 'opacity=".8"');
  });

  scene('golden-sail', 'Sailboat at golden hour', 125, (S) => {
    sky(S, ['#e0902e', '#f8b440', '#ffd870', '#fff2bc'], 0, 58);
    glow(S, 60, 54, 52, '#fff0b0', 0.8);
    sun(S, 60, 53, 6, '#fffef0', '#fff0b8');
    streak(S, 26, 30, 40, 2.4, '#ffd890', 0.6);
    streak(S, 76, 40, 34, 1.8, '#c86a30', 0.5);
    streak(S, 40, 46, 30, 1.4, '#ffe2a0', 0.55);
    const boat = S.cap(() => {
      const dk = '#3a1a14';
      S.path('M27 70.2L49 70.2Q47 73.2 42.6 73.6L32.4 73.6Q29 72.8 27 70.2Z', dk);
      S.stroke('M38 70.4V33', dk, 0.6);
      S.path('M38.7 35L38.7 68.8L50 68.8Q47 52 38.7 35Z', dk);
      S.path('M37.3 37.4L37.3 68.8L28.6 68.8Q31.6 54 37.3 37.4Z', dk);
      S.stroke('M38.9 35.6Q46.6 51 49.6 68.4', '#ffd890', 0.4, 0.8);
    });
    water(S, 56, ['#f8c460', '#d08a34', '#7a4420']);
    glitter(S, 60, 56.5, 100, 2, 22, 160, '#fff4c0', 0.9, 0.55);
    S.add(boat);
    mirror(S, 72.6, boat, 0.45);
    ripples(S, 57, 100, 30, '#5a2a1a', 0.35);
    birds(S, [[70, 28, 1.6], [75, 25, 1.2], [80, 30, 1]], '#6a2a1a', 0.42);
  });

  scene('rainbow-hills', 'Rainbow over green hills', 126, (S) => {
    sky(S, ['#525e7c', '#8a98b0', '#cde2ec', '#eef6f2'], 0, 72);
    cloud(S, 24, 10, 54, 14, '#8a94a8', '#4e566c', 0.95);
    cloud(S, 80, 6, 44, 11, '#9aa4b6', '#5a6278', 0.9);
    rays(S, 92, -4, [[110, 6], [124, 5], [138, 7]], 110, '#fffbe0', 0.35);
    const cols = ['#ff4a4a', '#ff9a2a', '#ffe23a', '#4ad04a', '#3aa8ff', '#5a5aff', '#a04aff'];
    cols.forEach((c, i) => { const rr = 40 - i * 1.6; S.stroke('M' + pt(50 - rr, 84) + 'A' + N(rr) + ' ' + N(rr) + ' 0 0 1 ' + pt(50 + rr, 84), c, 1.7, 0.6); });
    S.stroke('M' + pt(50 - 29.5, 84) + 'A29.5 29.5 0 0 1 ' + pt(50 + 29.5, 84), '#ffffff', 3, 0.15);
    hill(S, [[-2, 70], [22, 62], [48, 68], [74, 60], [102, 66]], '#8cba72');
    haze(S, 58, 72, '#e8f2ea', 0, 0.45);
    hill(S, [[-2, 80], [26, 70], [56, 76], [84, 68], [102, 72]], S.vg(['#6cbc4a', '#4a9a3a'], 66, 90));
    S.path('M70 70.6h4.4v-3h-4.4Z', '#f6f2ea'); S.path('M69.4 67.8L72.2 65.6L75 67.8Z', '#c8403a');
    hill(S, [[-2, 92], [30, 80], [60, 86], [102, 78]], S.vg(['#9ad85a', '#3f9a3a'], 76, 100));
    S.stroke(smoothD([[-2, 88], [30, 82], [60, 88], [102, 80]]), '#2e6a26', 1, 0.6, 'stroke-dasharray="1.6 .8"');
    let sh = '';
    [[24, 90], [28, 91.4], [34, 89.6], [46, 92]].forEach((p) => { sh += ellD(p[0], p[1], 0.9, 0.6); });
    S.path(sh, '#ffffff');
    hill(S, [[-2, 100], [40, 94], [102, 98]], '#2e7a30');
  });

  scene('iceberg-bay', 'Iceberg bay', 127, (S) => {
    const above = S.cap(() => {
      sky(S, ['#b0c2ea', '#d8d6f0', '#f4e8f0'], 0, 60);
      ridge(S, { y: 52, amp: 10, fill: S.vg(['#e6eefa', '#b4c6e6'], 44, 60), rim: '#ffffff', rimOp: 0.9 });
      haze(S, 50, 60, '#f0eaf4', 0, 0.6);
      const berg = (pts, shadePts, lit, shade) => { S.path(lineD(pts) + 'Z', lit); S.path(lineD(shadePts) + 'Z', shade); };
      berg([[24, 60.4], [29, 49], [36, 45], [42, 30], [48, 34.6], [54, 25.6], [60, 38], [66, 40.4], [73, 51], [78, 60.4]],
        [[54, 25.6], [60, 38], [66, 40.4], [73, 51], [78, 60.4], [56, 60.4], [52, 44]], '#ffffff', '#9ccdea');
      S.stroke('M42 31L44 44M48 35L46.6 48M36 46L38 56', '#bfe2f4', 0.6, 0.9);
      berg([[4, 60.4], [7, 55], [11, 54], [15, 56.6], [18, 60.4]], [[11, 54], [15, 56.6], [18, 60.4], [12, 60.4]], '#f6fbff', '#a8d4ec');
      berg([[82, 60.4], [86, 54.6], [92, 52], [96, 56], [99, 60.4]], [[92, 52], [96, 56], [99, 60.4], [93, 60.4]], '#f6fbff', '#a8d4ec');
    });
    S.add(above);
    water(S, 60.4, ['#1a8494', '#0e5868', '#083a48']);
    mirror(S, 60.5, above, 0.42);
    S.path('M27 60.6L76 60.6Q72 68 60 70Q44 71 32 66Z', '#5ad8e0', 'opacity=".4"');
    ripples(S, 61, 100, 40, '#d8f6ff', 0.4);
    birds(S, [[30, 22, 1.4], [35, 20, 1.1]], '#5a6a8a', 0.38);
  });

  scene('jungle-temple', 'Jungle temple', 128, (S) => {
    sky(S, ['#d4e4bc', '#eef0d2'], 0, 50);
    glow(S, 78, 12, 30, '#fffbe0', 0.8);
    const canopy = (y, col, rmin, rmax) => {
      let d = 'M-2 103';
      const r = S.r;
      for (let x = -4; x < 106; x += rmin) { const rr = rmin + r() * (rmax - rmin); d += circD(x, y + (r() - 0.5) * 3, rr); }
      S.path(d + 'M-2 ' + N(y) + 'H102V103H-2Z', col);
    };
    canopy(40, '#a2bf92', 4, 7);
    fogBand(S, 46, 6, '#eef2dc', 0.7);
    canopy(54, '#72a060', 4, 8);
    fogBand(S, 60, 5, '#eef2dc', 0.5);
    // temple
    const x = 50, base = 80;
    for (let i = 0; i < 5; i++) {
      const y = base - i * 7.4, w = 24 - i * 4.2;
      S.path('M' + pt(x - w, y) + 'L' + pt(x - w + 1.6, y - 7.4) + 'H' + N(x + w - 1.6) + 'L' + pt(x + w, y) + 'Z', S.hg(['#c4b48e', '#a2926e', '#6e624a'], x - w, x + w));
      S.stroke('M' + pt(x - w + 0.8, y - 3.7) + 'H' + N(x + w - 0.8), '#5a503c', 0.35, 0.6);
    }
    S.path('M44.6 80L47 44H53L55.4 80Z', '#d8ccaa');
    let st = '';
    for (let y = 46; y < 80; y += 1.6) st += 'M' + pt(x - 3 - (y - 44) * 0.065, y) + 'H' + N(x + 3 + (y - 44) * 0.065);
    S.stroke(st, '#8a7e62', 0.35, 0.8);
    S.path('M44.4 43V35.6H55.6V43Z', S.hg(['#c4b48e', '#6e624a'], 44, 56));
    S.path('M43.4 36L50 31.6L56.6 36Z', '#8a7c5e');
    S.path('M48.4 43v-4q1.6 -1.6 3.2 0v4Z', '#2a2418');
    let md = '';
    [[32, 77], [64, 70], [38, 62], [60, 56], [44, 49], [69, 78]].forEach((p) => { md += ellD(p[0], p[1], 2.4, 0.9); });
    S.path(md, '#4f7a3a', 'opacity=".85"');
    fogBand(S, 82, 5, '#eef2dc', 0.65);
    // foreground leaves
    let ld = '', ld2 = '';
    [[-2, 100, -40, 26, 4], [0, 104, -18, 30, 4.4], [-4, 92, -62, 20, 3.2], [102, 100, -140, 26, 4], [104, 96, -118, 22, 3.6], [100, 104, -160, 28, 4]].forEach((l, i) => { const s = leafD(l[0], l[1], l[2], l[3], l[4]); if (i % 2) ld2 += s; else ld += s; });
    S.path(ld, '#2a5a2a'); S.path(ld2, '#1e4620');
    S.stroke('M-2 100L18 83M0 104L28 95M102 100L82 83M100 104L74 94', '#5a8a4a', 0.4, 0.7);
  });

  scene('sunflower-field', 'Sunflower field', 129, (S) => {
    sky(S, ['#2482d6', '#68b4ec', '#d2ecfa'], 0, 62);
    cloud(S, 26, 24, 36, 9, '#ffffff', '#cadcee');
    cloud(S, 82, 36, 22, 5.5, '#ffffff', '#d6e6f2', 0.9);
    hill(S, [[-2, 62], [30, 55.6], [64, 60], [102, 54.6]], '#6aa04a');
    let td = '';
    for (let i = 0; i < 18; i++) { const x = S.r() * 104 - 2; td += circD(x, 58 - S.r() * 2 + (x > 50 ? -1.5 : 0), 1.4 + S.r() * 1.6); }
    S.path(td, '#3a6e34');
    S.rect(-1, 59.5, 102, 44, S.vg(['#5e8e2c', '#3a6a22', '#24461a'], 60, 100));
    const r = S.r;
    let lf = '', fy = '', fy2 = '', fc = '';
    for (let i = 0; i < 150; i++) {
      const t = Math.pow(r(), 1.5), y = 60.6 + t * 24, x = r() * 104 - 2, s = 0.5 + t * 2.2;
      lf += ellD(x + s * 0.8, y + s * 0.9, s * 0.9, s * 0.45);
      if (i % 3) fy += ellD(x, y, s, s * 0.78); else fy2 += ellD(x, y, s, s * 0.78);
      if (t > 0.35) fc += ellD(x + s * 0.12, y + s * 0.08, s * 0.32, s * 0.26);
    }
    S.path(lf, '#3e7a2a'); S.path(fy2, '#f0a818'); S.path(fy, '#ffd23a'); S.path(fc, '#6a3e16');
    const flower = (x, y, rr) => {
      S.stroke('M' + pt(x, y) + 'Q' + pt(x - rr * 0.3, y + rr * 1.6) + ' ' + pt(x + rr * 0.1, 104), '#3a7a28', rr * 0.18);
      S.path(leafD(x - rr * 0.1, y + rr * 1.5, 200, rr * 1.4, rr * 0.25) + leafD(x, y + rr * 1.2, -20, rr * 1.2, rr * 0.22), '#4a8a30');
      let p1 = '', p2 = '';
      for (let i = 0; i < 18; i++) {
        const a = i * 20 + (i % 2) * 10, ar = a * Math.PI / 180;
        const s = leafD(x + Math.cos(ar) * rr * 0.36, y + Math.sin(ar) * rr * 0.36, a, rr * 0.7, rr * 0.1);
        if (i % 2) p1 += s; else p2 += s;
      }
      S.path(p1, '#f2a414'); S.path(p2, '#ffd636');
      S.circ(x, y, rr * 0.44, S.rad([[0, '#8a5a24'], [0.7, '#5a3412'], [1, '#3a200a']], x - rr * 0.1, y - rr * 0.1, rr * 0.5));
      S.circ(x, y, rr * 0.3, 'none', 'stroke="#a8743a" stroke-width="' + N(rr * 0.05) + '" stroke-dasharray="' + N(rr * 0.06) + ' ' + N(rr * 0.08) + '" opacity=".8"');
    };
    flower(72, 78, 5.2);
    flower(25, 84, 7.4);
    flower(52, 91, 8.6);
  });

  scene('desert-oasis', 'Desert oasis', 130, (S) => {
    sky(S, ['#86c6e6', '#cfe8f0', '#f8ecd4'], 0, 58);
    glow(S, 82, 14, 22, '#fffbe6', 0.85);
    sun(S, 82, 14, 4, '#fffff4', '#fff6d6');
    hill(S, [[-2, 58], [20, 51], [44, 56], [70, 49.6], [102, 55]], '#e6c290');
    haze(S, 46, 60, '#fbf0dc', 0, 0.55);
    dune(S, [[-2, 70], [18, 62], [36, 60], [60, 63], [84, 60], [102, 62]], 2, 70, S.vg(['#f4d49a', '#e8bc7a'], 58, 80), S.vg(['#d0a06a', '#b88050'], 58, 80), '#fff0c8');
    S.path(ellD(50, 74, 28, 7.6), '#6e9a34');
    S.path(ellD(50, 74.5, 22, 5.2), S.vg(['#bff0f0', '#4ac0c8', '#1a8a9a'], 69, 80));
    ripples(S, 71, 78.5, 12, '#ffffff', 0.6, 0.35, 32, 68);
    palm(S, 30, 73, 22, -5, '#7a5634', '#2f7a34', '#4c9e40');
    palm(S, 40, 71.6, 29, 3, '#7a5634', '#2f7a34', '#4c9e40');
    palm(S, 63, 72, 25, 6, '#6a4a2e', '#2a6e30', '#46963c');
    palm(S, 71, 74, 16, -2, '#6a4a2e', '#2a6e30', '#46963c');
    S.path('M80 77.6L84.6 72.4L89.2 77.6Z', '#f4ece0'); S.path('M84.6 72.4L89.2 77.6L86.4 77.6Z', '#c8b8a0');
    dune(S, [[-2, 90], [24, 84], [50, 88], [76, 83], [102, 88]], 2, 90, S.vg(['#f8dca4', '#eec484'], 82, 102), S.vg(['#d8a870', '#c08c58'], 82, 102), '#fff4d4', 4);
  });

  scene('star-trails', 'Lone tree under star trails', 131, (S) => {
    sky(S, ['#060820', '#14143c', '#2c1e50', '#5a3a6c'], 0, 84);
    const r = S.r, cx = 70, cy = 10, cols = ['#ffffff', '#cfe0ff', '#ffe6c4', '#b4c4ff'];
    const ds = ['', '', '', ''];
    for (let i = 0; i < 90; i++) {
      const rr = 3 + Math.pow(r(), 0.8) * 100, a0 = r() * Math.PI * 2, a1 = a0 + (22 + r() * 26) * Math.PI / 180;
      ds[i % 4] += 'M' + pt(cx + rr * Math.cos(a0), cy + rr * Math.sin(a0)) + 'A' + N(rr) + ' ' + N(rr) + ' 0 0 1 ' + pt(cx + rr * Math.cos(a1), cy + rr * Math.sin(a1));
    }
    ds.forEach((d, i) => S.stroke(d, cols[i], 0.32 + i * 0.05, 0.75 - i * 0.08));
    twinkle(S, cx, cy, 1.2, '#ffffff');
    glow(S, 40, 96, 50, '#b0508a', 0.35);
    const dk = '#0a0818';
    hill(S, [[-2, 94], [18, 82], [42, 75], [62, 77], [86, 86], [102, 90]], dk);
    // lone tree
    S.path('M38.6 77L39.6 64Q36 58 30 55L30.6 54Q36.4 56.4 40.4 60.6Q41 55 38 49L39 48.6Q42.6 54 42.4 60Q46 56 52 54.4L52.4 55.4Q46.6 57.6 43.4 63L44 77Z', dk);
    let cd = '';
    [[30, 51, 6], [38, 46, 7.4], [47, 47, 7], [54, 52, 5.4], [26, 55, 4], [43, 41, 5], [34, 42, 4.4], [58, 56, 3.4]].forEach((c) => { cd += circD(c[0], c[1], c[2]); });
    S.path(cd, dk);
  });

  scene('cactus-dusk', 'Desert cactus at dusk', 132, (S) => {
    sky(S, ['#2c1450', '#76286c', '#d0467a', '#ff8a5c', '#ffd27c'], 0, 72);
    glow(S, 66, 70, 44, '#ffb072', 0.75);
    sun(S, 66, 69, 7, '#fff2c4', '#ffc276');
    streak(S, 30, 44, 40, 2.2, '#ff8aa8', 0.55);
    streak(S, 74, 34, 30, 1.6, '#f070a0', 0.45);
    streak(S, 46, 56, 34, 1.4, '#ffb090', 0.5);
    S.path('M-2 72L-2 63L10 62L14 66L26 66L30 72Z' + 'M60 72L64 64.6L80 64L84 72Z', '#7a3478');
    haze(S, 60, 74, '#ff8a9a', 0, 0.35);
    S.rect(-1, 71.5, 102, 32, S.vg(['#4a1a4c', '#2a0e2e', '#1a0820'], 72, 100));
    const dk = '#1c0820';
    const saguaro = (x, by, h, w, arms) => {
      let d = 'M' + pt(x, by + 1) + 'V' + N(by - h);
      arms.forEach((a) => { d += 'M' + pt(x, by - h * a[0]) + 'h' + N(a[1]) + 'v' + N(-h * a[2]); });
      S.stroke(d, dk, w);
    };
    saguaro(46, 96, 44, 4.6, [[0.42, -7.4, 0.3], [0.56, 6.6, 0.32]]);
    saguaro(80, 86, 22, 2.6, [[0.45, 4, 0.25]]);
    saguaro(16, 82, 15, 2, [[0.5, -3, 0.22], [0.36, 3, 0.2]]);
    let bd = '';
    [[28, 92, 2.2], [62, 96, 3], [90, 95, 2], [8, 98, 2.6]].forEach((b) => { bd += ellD(b[0], b[1], b[2] * 1.3, b[2] * 0.7) + ellD(b[0] + b[2], b[1] - b[2] * 0.5, b[2] * 0.6, b[2] * 0.8); });
    S.path(bd, dk);
  });

  scene('river-valley', 'Golden river valley', 133, (S) => {
    sky(S, ['#34468a', '#8a76aa', '#f0a07a', '#ffd892'], 0, 50);
    glow(S, 52, 47, 40, '#ffe0a0', 0.75);
    sun(S, 52, 46.6, 4.6, '#fffbe6', '#ffe8b0');
    streak(S, 24, 26, 34, 2, '#f8b0a0', 0.5);
    ridge(S, { y: 44, amp: 12, fill: '#77709e' });
    haze(S, 38, 52, '#f2b09a', 0, 0.6);
    ridge(S, { y: 51, amp: 8, smooth: true, fill: '#4c5080' });
    haze(S, 48, 58, '#e8a0a0', 0, 0.45);
    hill(S, [[-2, 56], [22, 53], [46, 55], [70, 53], [102, 56]], S.vg(['#3a5050', '#26363a'], 52, 100));
    const L = [[49.4, 53.6], [46, 58], [56, 63.6], [38, 72], [28, 86], [16, 103]];
    const R = [[50.6, 53.6], [53, 58], [62, 64.4], [52, 75], [62, 88], [84, 103]];
    S.path(smoothD(L) + smoothD(R.slice().reverse(), true) + 'Z', S.vg(['#ffe6a8', '#ffb878', '#ee8a62'], 53, 103));
    const r = S.r;
    let gl = '';
    for (let i = 0; i < 40; i++) { const t = r(), y = 56 + t * 46, x = yAt(L.map((p) => [p[1], p[0]]), y) + (yAt(R.map((p) => [p[1], p[0]]), y) - yAt(L.map((p) => [p[1], p[0]]), y)) * r(); gl += 'M' + pt(x - 0.8 - t * 2, y) + 'h' + N(1.6 + t * 4); }
    S.stroke(gl, '#fff4d0', 0.4, 0.7);
    pines(S, { x0: -4, x1: 40, n: 12, h: [3, 8], y: (x) => 58 + (40 - x) * 0.22, w: 0.25, fill: '#1e2e30' });
    pines(S, { x0: 62, x1: 104, n: 12, h: [3, 9], y: (x) => 60 + (x - 62) * 0.25, w: 0.25, fill: '#1e2e30' });
    S.path('M-2 103L-2 80Q8 84 16 100L17 103Z' + 'M102 103L102 76Q92 82 84 100L83 103Z', '#141e22');
    fogBand(S, 60, 4, '#ffe0c0', 0.45);
    birds(S, [[64, 32, 1.4], [68, 29.6, 1.1]], '#4a3050', 0.4);
  });

  scene('valley-viaduct', 'Stone viaduct over a misty valley', 134, (S) => {
    sky(S, ['#8ebce2', '#e0eaec', '#fbe4c0'], 0, 64);
    glow(S, 74, 54, 36, '#fff2d0', 0.75);
    ridge(S, { y: 46, amp: 12, fill: '#9cb2c6' });
    fogBand(S, 54, 8, '#f6f0e4', 0.8);
    const q = ridge(S, { y: 60, amp: 8, smooth: true, fill: '#6e9a88' });
    pines(S, { x0: -4, x1: 104, n: 30, h: [4, 8], y: (x) => yAt(q, x) + 1.5, fill: '#5a8a78' });
    fogBand(S, 70, 10, '#f8f4ea', 0.85);
    // viaduct
    let d = 'M-2 37H102V90H-2Z';
    const span = 17.4;
    for (let i = 0; i < 7; i++) { const x0 = -6 + i * span + 2.4, x1 = -6 + (i + 1) * span - 2.4, rr = (x1 - x0) / 2; d += 'M' + pt(x0, 90) + 'V' + N(50 + rr) + 'A' + N(rr) + ' ' + N(rr) + ' 0 0 1 ' + pt(x1, 50 + rr) + 'V90Z'; }
    S.path(d, S.vg(['#a08a74', '#7a6654', '#5a4a3e'], 37, 90), 'fill-rule="evenodd"');
    S.rect(-1, 36, 102, 2, '#5a4a3e');
    S.stroke('M-2 43H102', '#5a4a3e', 0.4, 0.6);
    let ps = '';
    for (let i = 0; i < 8; i++) { const x = -6 + i * span; ps += 'M' + pt(x + 1.6, 44) + 'V90'; }
    S.stroke(ps, '#4a3c32', 1.2, 0.45);
    fogBand(S, 84, 12, '#f8f4ea', 0.95);
    // steam train
    S.path('M22 36.2V31.4H34V36.2Z', '#26262e');
    S.path('M30 31.6V28.6H34V31.6Z', '#26262e');
    S.path('M24 31.6V29H25.6V31.6Z', '#26262e');
    S.rect(21, 35.4, 14, 0.8, '#b8302a');
    let car = '';
    for (let i = 0; i < 3; i++) car += 'M' + pt(35.6 + i * 10.4, 36.2) + 'V30.6H' + N(45.2 + i * 10.4) + 'V36.2Z';
    S.path(car, '#7a2a26');
    let cw = '';
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) cw += 'M' + pt(36.8 + i * 10.4 + k * 2.2, 31.8) + 'h1.2v1.6h-1.2Z';
    S.path(cw, '#ffe0a0');
    let sm = '';
    [[25, 26.4, 2], [28.6, 23.4, 2.8], [33.6, 21, 3.4], [40, 19.6, 3.8], [47, 19.4, 4], [54, 20.4, 3.6]].forEach((c) => { sm += circD(c[0], c[1], c[2]); });
    S.path(sm, '#ffffff', 'opacity=".88"');
    treeBlob(S, 6, 100, 8, ['#24402e', '#2e5238', '#3e6a44'], '#24402e');
    treeBlob(S, 95, 102, 9, ['#24402e', '#2e5238', '#3e6a44'], '#24402e');
    birds(S, [[64, 24, 1.3], [68, 22, 1]], '#5a6a7a', 0.38);
  });

  scene('harbor-town', 'Colourful harbor town', 135, (S) => {
    const above = S.cap(() => {
      sky(S, ['#62b0e4', '#b4daf2', '#eef6f6'], 0, 50);
      cloud(S, 70, 12, 30, 7, '#ffffff', '#d4e4f0', 0.9);
      hill(S, [[-2, 42], [26, 30], [60, 36], [102, 28]], S.vg(['#78a860', '#4e8048'], 28, 60));
      let hd = '';
      for (let i = 0; i < 9; i++) { const x = 6 + i * 11 + S.r() * 4, y = 36 + S.r() * 6 - (x > 80 ? 4 : 0); hd += 'M' + pt(x, y) + 'h2.4v-1.6l-1.2 -1l-1.2 1Z'; }
      S.path(hd, '#f4ece0');
      const cols = ['#d8423a', '#f0b030', '#2a8a8a', '#f4efe6', '#e87aa0', '#3a6ab4', '#5aa04a', '#e8783a', '#8a4ab0', '#f2d45a'];
      let x = -3, i = 0;
      while (x < 102) {
        const w = 8.6 + S.r() * 3, h = 15 + S.r() * 9, c = cols[i % cols.length], top = 62 - h;
        S.path('M' + pt(x, 62) + 'V' + N(top) + 'L' + pt(x + w / 2, top - w * 0.5) + 'L' + pt(x + w, top) + 'V62Z', c);
        S.path('M' + pt(x + w / 2, top - w * 0.5) + 'L' + pt(x + w, top) + 'V62H' + N(x + w * 0.62) + 'Z', '#1a1430', 'opacity=".14"');
        S.path('M' + pt(x - 0.4, top + 0.3) + 'L' + pt(x + w / 2, top - w * 0.5 - 0.4) + 'L' + pt(x + w + 0.4, top + 0.3), 'none', 'stroke="#3a2a2a" stroke-width=".7" stroke-linejoin="round"');
        let wd = '';
        for (let rr = 0; rr < 3; rr++) for (let cc = 0; cc < 2; cc++) wd += 'M' + pt(x + w * (0.22 + cc * 0.4), top + 2 + rr * (h - 6) / 3) + 'h' + N(w * 0.18) + 'v1.8h' + N(-w * 0.18) + 'Z';
        S.path(wd, c === '#f4efe6' ? '#5a7a9a' : '#fbf6ea');
        x += w; i += 3;
      }
      S.rect(-1, 61.6, 102, 2.2, '#4a4038');
    });
    S.add(above);
    water(S, 63.8, ['#3a7aa8', '#1e5a86', '#103e64']);
    mirror(S, 63.8, above, 0.55);
    ripples(S, 65, 100, 50, '#e6f4ff', 0.4);
    S.path('M24 73.4h10l-1.4 2.2h-7.2Z', '#f4efe6'); S.stroke('M29 73.4V64.8', '#3a2a2a', 0.4);
    S.path('M60 80h12l-1.8 2.6h-8.4Z', '#c8302a'); S.stroke('M66 80V69', '#3a2a2a', 0.45);
    S.path('M66.4 70.4L66.4 78.4L71 78.4Z', '#fbf6ea');
  });

  scene('lake-dock', 'Summer lake dock', 136, (S) => {
    const above = S.cap(() => {
      sky(S, ['#4aa6e6', '#a2d4f4', '#eef6ee'], 0, 54);
      cloud(S, 28, 20, 34, 8, '#ffffff', '#d2e2ee');
      cloud(S, 80, 30, 22, 5, '#ffffff', '#dae8f2', 0.9);
      ridge(S, { y: 42, amp: 12, fill: '#86a8c4' });
      haze(S, 36, 54, '#eef4f2', 0, 0.5);
      const q = ridge(S, { y: 52, amp: 5, smooth: true, fill: '#2e5a3e' });
      pines(S, { x0: -4, x1: 104, n: 32, h: [5, 11], y: (x) => yAt(q, x) + 2, fill: '#2a5238' });
      S.rect(-1, 53.6, 102, 1.6, '#2a5238');
    });
    S.add(above);
    water(S, 55, ['#3ab0b4', '#1a8296', '#0e5672']);
    mirror(S, 55, above, 0.62);
    ripples(S, 56, 100, 40, '#ffffff', 0.4);
    S.path('M38 103L62 103L53.6 66L46.4 66Z', S.vg(['#a87a52', '#c8925e', '#d8a46c'], 66, 103));
    let pd = '';
    for (let k = 0; k < 14; k++) { const t = Math.pow(k / 14, 1.6), y = 66 + t * 37, hw = 3.6 + t * 8.4; pd += 'M' + pt(50 - hw, y) + 'H' + N(50 + hw); }
    S.stroke(pd, '#6a4428', 0.3, 0.8);
    let po = '';
    [0.08, 0.3, 0.62].forEach((p) => { const y = 66 + p * 37, hw = 3.6 + p * 8.4, s = 0.5 + p * 1.6; po += 'M' + pt(50 - hw - s, y - s * 2.2) + 'h' + N(s) + 'v' + N(s * 5) + 'h' + N(-s) + 'Z' + 'M' + pt(50 + hw, y - s * 2.2) + 'h' + N(s) + 'v' + N(s * 5) + 'h' + N(-s) + 'Z'; });
    S.path(po, '#5a3a22');
    S.path('M60 84.6Q68 82 78 82.4Q70 86.4 60 84.6Z', '#d8382e');
    S.stroke('M61 84.4Q69 82.6 77 82.6', '#7a1a14', 0.4);
    S.stroke('M58.4 80.4L62 84', '#4a3020', 0.3);
    let lp = '';
    [[16, 88, 3], [22, 92, 2.2], [86, 92, 3.4], [12, 96, 2.6]].forEach((l) => { lp += 'M' + pt(l[0], l[1]) + 'l' + N(l[2]) + ' ' + N(-l[2] * 0.15) + 'A' + N(l[2]) + ' ' + N(l[2] * 0.36) + ' 0 1 1 ' + pt(l[0] + l[2] * 0.9, l[1] + l[2] * 0.2) + 'Z'; });
    S.path(lp, '#4e9a4a');
    S.path(circD(17.5, 87.2, 0.8) + circD(87.6, 91.4, 0.7), '#ffffff');
  });

  scene('alpine-meadow', 'Alpine meadow', 137, (S) => {
    sky(S, ['#2674ca', '#6ab2ea', '#c8e6f8'], 0, 52);
    cloud(S, 16, 18, 22, 5, '#ffffff', '#d8e8f4', 0.9);
    mountain(S, { x: 20, top: 24, base: 60, wl: 26, wr: 22, lit: '#8a96ae', shade: '#5a6480', snow: 0.5, snowLit: '#ffffff', snowShade: '#b2c2de', shadeSide: 'right', jag: 0.06, gully: '#3e4660' });
    mountain(S, { x: 82, top: 22, base: 60, wl: 22, wr: 26, lit: '#8a96ae', shade: '#5a6480', snow: 0.5, snowLit: '#ffffff', snowShade: '#b2c2de', shadeSide: 'right', jag: 0.06, gully: '#3e4660' });
    mountain(S, { x: 50, top: 9, base: 62, wl: 30, wr: 32, lit: '#9aa4ba', shade: '#5e6884', snow: 0.6, snowLit: '#ffffff', snowShade: '#adbedc', shadeSide: 'right', jag: 0.045, rim: '#ffffff', gully: '#3e4660' });
    haze(S, 48, 64, '#e8f2fa', 0, 0.5);
    const q = ridgeLine(S, -2, 102, 62, 3, 16, 0.5);
    S.path(smoothD(q) + 'L102 103L-2 103Z', '#2c5a3c');
    pines(S, { x0: -4, x1: 104, n: 34, h: [4, 9], y: (x) => yAt(q, x) + 1, fill: '#24503a' });
    hill(S, [[-2, 76], [30, 64], [64, 69], [102, 62]], S.vg(['#9ada66', '#62b244'], 62, 90));
    S.path('M66 70.4V66.4H74V70.4Z', '#8a5a3a');
    S.path('M65 66.8L70 63.2L75 66.8Z', '#5a3426');
    S.stroke('M66 68.2H74', '#f4efe6', 0.5);
    S.path('M67.4 67.6h1.4v1.4h-1.4ZM71.2 67.6h1.4v1.4h-1.4Z', '#ffe9a8');
    hill(S, [[-2, 92], [36, 80], [70, 84], [102, 78]], S.vg(['#7cca50', '#3f8e34'], 78, 102));
    const r = S.r, cols = ['#fff27a', '#ffffff', '#c890ff', '#ff8ab8'], fd = ['', '', '', ''];
    for (let i = 0; i < 110; i++) { const t = Math.pow(r(), 0.7), y = 70 + t * 32, x = r() * 104 - 2; if (y < 66 + (x > 40 ? 0 : 6)) continue; fd[i % 4] += circD(x, y, 0.25 + t * 0.7); }
    fd.forEach((d, i) => S.path(d, cols[i]));
  });

  scene('mesa-road', 'Road through mesa country', 138, (S) => {
    sky(S, ['#1868c6', '#58aae6', '#c2e4f6'], 0, 62);
    cloud(S, 34, 20, 30, 6, '#ffffff', '#d2e4f2', 0.9);
    const rock = S.vg(['#e87444', '#b4482a', '#8a3420'], 30, 62);
    S.path('M-2 62.4L-2 39L3 37.6L22 37.6L25 44L27.6 56L31 62.4Z', rock);
    S.path('M58 62.4L60.6 48L61.6 33.6L70.6 33L72 48L75 62.4Z', rock);
    S.path('M79 62.4L82 46L83 42.6L97 42.4L99 50L102 62.4Z', rock);
    S.path('M18 37.6L22 37.6L25 44L27.6 56L31 62.4L24 62.4Q21 48 18 37.6ZM67 33.2L70.6 33L72 48L75 62.4L70 62.4Z', '#5a1e14', 'opacity=".4"');
    S.stroke('M-2 40.6H22.6M61.4 36.4H70.8M82.8 45.4H97.6', '#7a2c1a', 0.8, 0.6);
    S.path('M-2 62.4L-2 54L8 56L28 62.4ZM55 62.4L61 52L72 52L78 62.4ZM76 62.4L84 55L100 54L102 62.4Z', '#c66a3a');
    haze(S, 48, 63, '#f6d8c4', 0, 0.45);
    S.rect(-1, 62, 102, 42, S.vg(['#eab070', '#c87a44', '#9a5832'], 62, 100));
    S.path('M28 103L49.3 62.2L50.7 62.2L72 103Z', S.vg(['#6a6a72', '#3a3a44'], 62, 103));
    S.stroke('M28.6 103L49.4 62.4M71.4 103L50.6 62.4', '#f4f0e8', 0.5, 0.85);
    let cd = '';
    for (let k = 0; k < 9; k++) { const t0 = Math.pow(k / 9, 1.8), t1 = Math.pow((k + 0.5) / 9, 1.8); cd += 'M' + pt(50, 62.4 + t0 * 41) + 'V' + N(62.4 + t1 * 41); }
    S.stroke(cd, '#ffd23a', 0.9, 0.95);
    let sd = '';
    for (let i = 0; i < 40; i++) { const t = Math.pow(S.r(), 1.4), y = 64 + t * 38, x = S.r() * 104 - 2; if (Math.abs(x - 50) < 3 + t * 22) continue; sd += ellD(x, y, 0.4 + t * 1.6, 0.25 + t * 0.8); }
    S.path(sd, '#6a7a3a');
  });

  scene('thunderstorm', 'Lightning storm over the plains', 139, (S) => {
    sky(S, ['#121228', '#262646', '#464664', '#6a6a7e'], 0, 76);
    glow(S, 52, 40, 50, '#a898ff', 0.3);
    cloud(S, 26, 24, 72, 22, '#4a4a6a', '#1c1c32', 0.97);
    cloud(S, 80, 16, 60, 18, '#3e3e5c', '#18182c', 0.97);
    cloud(S, 52, 30, 40, 10, '#6a62a0', '#2a2848', 0.9);
    let rd = '';
    for (let i = 0; i < 26; i++) { const x = -10 + S.r() * 40; rd += 'M' + pt(x, 34) + 'l-4 44'; }
    S.stroke(rd, '#8890b0', 0.8, 0.18);
    const bolt = [[54, 30], [51, 39], [55.4, 42], [49, 54], [53, 56], [47, 76]];
    const br = [[51, 39], [45.6, 45], [47, 48], [42, 56]];
    const d = lineD(bolt) + lineD(br) + 'M53 56L59 63L58 66L62 72';
    S.stroke(d, '#c8b8ff', 3.2, 0.3);
    S.stroke(d, '#f4f0ff', 0.9);
    glow(S, 47, 76, 10, '#d8d0ff', 0.6);
    hill(S, [[-2, 77], [40, 75.6], [70, 76.6], [102, 75.4]], S.vg(['#2e3a30', '#161c18'], 75, 100));
    S.path('M74 76.2V72.6L76.8 70.4L79.6 72.6V76.2Z', '#14181a');
    S.rect(75.8, 73.4, 1.2, 1.2, '#ffcc66');
    glow(S, 76.4, 74, 3, '#ffcc66', 0.6);
    let fd = 'M-2 86.6L102 82.6';
    for (let x = 2; x < 102; x += 7) fd += 'M' + pt(x, 86.4 - x * 0.04) + 'v-3';
    S.stroke(fd, '#0e1210', 0.5);
    let wr = '';
    for (let i = 0; i < 70; i++) { const x = S.r() * 110 - 5, y = S.r() * 100; wr += 'M' + pt(x, y) + 'l-1 5'; }
    S.stroke(wr, '#b8c0e0', 0.25, 0.3);
  });

  scene('morning-fog', 'Red rowboat in morning fog', 140, (S) => {
    const above = S.cap(() => {
      sky(S, ['#7f9bba', '#b8cadc', '#e4ebf1'], 0, 58);
      glow(S, 62, 30, 34, '#fff1cc', 0.9);
      sun(S, 62, 30, 5.2, '#fffdf2', '#fff0cc');
      streak(S, 30, 22, 40, 2, '#eef2f6', 0.55);
      const q = ridgeLine(S, -2, 102, 53, 4, 16, 0.5);
      S.path(smoothD(q) + 'L102 58L-2 58Z', '#a9bccf');
      pines(S, { x0: -4, x1: 104, n: 24, h: [5, 11], y: (x) => yAt(q, x) + 2, w: 0.22, fill: '#a3b7cb' });
      fogBand(S, 53, 6, '#eef3f7', 0.65);
      const q2 = ridgeLine(S, -2, 46, 56.4, 3, 16, 0.5);
      pines(S, { x0: -4, x1: 42, n: 11, h: [8, 17], y: (x) => yAt(q2, x) + 2, w: 0.23, fill: '#6e86a0' });
      S.rect(-1, 56.4, 46, 1.8, '#6e86a0');
      fogBand(S, 57, 3, '#eef3f7', 0.5);
    });
    S.add(above);
    water(S, 58, ['#d6e0ea', '#a4b8cc', '#5c7894', '#3e5874']);
    mirror(S, 58, above, 0.45);
    fogBand(S, 59.4, 3.6, '#f2f6f9', 0.75);
    glitter(S, 62, 59, 72, 1.2, 7, 46, '#fff4d6', 0.7, 0.45);
    ripples(S, 62, 100, 30, '#eef4fa', 0.45);
    // mooring post + rope
    S.path('M73.4 79V60.6Q74.6 59.6 75.8 60.6V79Z', '#4a3a36');
    S.path('M73.4 62.4h2.4v1.2h-2.4Z', '#7a6458');
    S.stroke('M74.6 64.4Q70 70 66.6 71.4', '#e8dcc8', 0.45, 0.9);
    const boat = S.cap(() => {
      // oars resting in the water
      S.stroke('M37 71.6L22.6 78.4M58 71.6L63.4 79.6', '#6a4a36', 0.75);
      S.path(ellD(21.6, 78.9, 2.6, 0.8) + ellD(64, 80.2, 2.4, 0.8), '#7a5a42');
      // hull: side, inside, gunwale, thwarts
      S.path('M26 70.2Q47 77.6 69 70.2L65.2 76.2Q47 82.4 30 76.2Z', S.vg(['#e2483a', '#b22c24', '#7e1c18'], 70, 82));
      S.path('M26 70.2Q47 77.6 69 70.2Q47 73.6 26 70.2Z', '#5a2a24');
      S.path('M34 71.4L35.4 73.4H38.4L37.4 71.6ZM55.6 71.6L54.6 73.6H57.6L58.8 71.4Z', '#c99a68');
      S.stroke('M26.2 70.3Q47 77.4 68.8 70.3', '#f6ecde', 0.6);
      S.stroke('M28.6 74Q47 80.6 66.8 73.8', '#ff8a72', 0.4, 0.5);
    });
    S.add(boat);
    mirror(S, 77.6, boat, 0.3);
    S.stroke('M24 80.6Q47 85 70 80.4M30 83.6Q47 87 64 83.4', '#e6eef6', 0.5, 0.55);
    // reeds framing the near corners
    let rd = '';
    for (let i = 0; i < 16; i++) { const x = 1 + i * 0.9 + S.r() * 1.4, h = 14 + S.r() * 20; rd += 'M' + pt(x, 103) + 'Q' + pt(x + 0.4, 103 - h * 0.6) + ' ' + pt(x + 1 + S.r() * 2, 103 - h); }
    for (let i = 0; i < 12; i++) { const x = 99 - i * 0.9 - S.r() * 1.4, h = 10 + S.r() * 16; rd += 'M' + pt(x, 103) + 'Q' + pt(x - 0.4, 103 - h * 0.6) + ' ' + pt(x - 1 - S.r() * 2, 103 - h); }
    S.stroke(rd, '#3e4a5a', 0.5, 0.9);
    let cat = '';
    [[5, 78], [8.6, 82.6], [3, 85], [11.4, 87.4], [95, 84], [92, 88]].forEach((c) => { cat += ellD(c[0], c[1], 0.6, 1.8); });
    S.path(cat, '#4a3830');
    birds(S, [[30, 30, 1.5], [34.6, 27.8, 1.1], [27, 27, 0.9]], '#5c6e84', 0.38);
  });

  scene('lantern-night', 'Floating lantern festival', 141, (S) => {
    const above = S.cap(() => {
      sky(S, ['#110b2e', '#281646', '#58244e', '#a2425a'], 0, 66);
      stars(S, 40, 0, 0, 100, 40, '#ffffff', 0.35);
      ridge(S, { y: 60, amp: 10, smooth: true, fill: '#22143a' });
      ridge(S, { y: 64, amp: 5, smooth: true, fill: '#160c28' });
    });
    S.add(above);
    water(S, 66, ['#2e1c3e', '#160e26', '#0a0614']);
    mirror(S, 66, above, 0.5);
    const r = S.r, body = S.bb(['#fff6b8', '#ffb048', '#e86a2a'], 0, 0, 0, 1), gl = S.bbr([[0, '#ffb04a', 0.7], [0.4, '#ff9a3a', 0.25], [1, '#ff8a2a', 0]]);
    const L = [];
    for (let i = 0; i < 34; i++) { const t = r(); L.push([4 + r() * 92, 6 + t * 56, 0.7 + t * 2.3]); }
    L.push([50, 50, 3.6], [36, 40, 2.8], [64, 34, 2.6]);
    L.sort((a, b) => a[2] - b[2]);
    L.forEach((l) => {
      const x = l[0], y = l[1], s = l[2];
      S.circ(x, y, s * 3.2, gl);
      S.path('M' + pt(x - s * 0.62, y - s) + 'h' + N(s * 1.24) + 'l' + N(-s * 0.18) + ' ' + N(s * 1.9) + 'h' + N(-s * 0.88) + 'Z', body);
      if (y > 30) S.path(ellD(x, 66 + (66 - y) * 0.35 + 2, s * 0.5, s * 1.6), gl);
    });
    ripples(S, 67, 100, 30, '#ffb04a', 0.3);
  });

  scene('palm-hammock', 'Palm hammock beach', 142, (S) => {
    sky(S, ['#22a0e4', '#74ccf0', '#d2f4fa'], 0, 58);
    cloud(S, 50, 22, 30, 7, '#ffffff', '#cfe8f4', 0.95);
    cloud(S, 90, 34, 18, 4, '#ffffff', '#d8ecf4', 0.85);
    water(S, 57.6, ['#1470c4', '#1ea2d0', '#40d4d4', '#8af0dc']);
    ripples(S, 58.5, 76, 40, '#ffffff', 0.55, 0.35);
    S.path(smoothD([[-2, 77], [16, 75], [34, 77.6], [56, 75.4], [80, 77.4], [102, 75.6]]) + 'L102 103L-2 103Z', S.vg(['#e6d2a8', '#fbe8c2', '#f2d49e'], 75, 100));
    S.stroke(smoothD([[-2, 76.4], [16, 74.6], [34, 77], [56, 74.8], [80, 76.8], [102, 75]]), '#ffffff', 0.9, 0.9);
    S.path(ellD(52, 92, 26, 3.4), '#c8a878', 'opacity=".45"');
    // hammock
    S.stroke('M26 66L33 72.6M78 66.6L70 73', '#8a6a4a', 0.4);
    S.path('M33 72.4Q52 86 70 72.8Q52 90.4 33 72.4Z', '#e8503a');
    S.stroke('M33.6 73.2Q52 87.6 69.4 73.6M34.8 74.2Q52 89 68.4 74.4', '#ffd23a', 0.6, 0.9);
    palm(S, 18, 96, 54, 12, '#8a6a46', '#2c8a3a', '#4cae46');
    palm(S, 86, 97, 48, -12, '#7a5c3c', '#28803a', '#46a444');
    let sd = '';
    [[42, 96, 1], [60, 98, 0.8]].forEach((p) => { sd += circD(p[0], p[1], p[2]); });
    S.path(sd, '#ff9a8a');
  });

  scene('pier-wheel', 'Seaside Ferris wheel at dusk', 143, (S) => {
    const above = S.cap(() => {
      sky(S, ['#0c2c4e', '#18607e', '#4aa6aa', '#f6cc9a'], 0, 64);
      stars(S, 26, 0, 0, 100, 26, '#ffffff', 0.35);
      glow(S, 50, 64, 46, '#ffd8a8', 0.45);
      streak(S, 80, 30, 34, 1.8, '#7ac8c0', 0.5);
      ridge(S, { y: 61, amp: 5, smooth: true, fill: '#1e4a5e' });
      const cx = 50, cy = 36, R = 22;
      S.stroke('M' + pt(cx, cy) + 'L38 63M' + pt(cx, cy) + 'L62 63M40 56H60', '#16283a', 1.1);
      let sp = '';
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; sp += 'M' + pt(cx, cy) + 'L' + pt(cx + Math.cos(a) * R, cy + Math.sin(a) * R); }
      S.stroke(sp, '#26405a', 0.35);
      S.circ(cx, cy, R, 'none', 'stroke="#ffd27a" stroke-width="2.6" stroke-opacity=".22"');
      S.circ(cx, cy, R, 'none', 'stroke="#26405a" stroke-width=".9"');
      S.circ(cx, cy, R - 2.2, 'none', 'stroke="#26405a" stroke-width=".5"');
      S.circ(cx, cy, R, 'none', 'stroke="#ffe8a0" stroke-width=".7" stroke-dasharray=".5 1.2"');
      const gc = ['#ff5a6a', '#ffd23a', '#4ad0c8', '#ff8a3a', '#b46aff', '#5aa0ff'];
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + 0.2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; S.path('M' + pt(x - 1.3, y + 0.6) + 'h2.6v2.2q-1.3 1 -2.6 0Z', gc[i % gc.length]); }
      S.circ(cx, cy, 2, '#ffe08a'); glow(S, cx, cy, 6, '#ffe08a', 0.6);
      S.rect(-1, 62.6, 102, 1.6, '#16283a');
      let pd = '';
      for (let x = 2; x < 102; x += 6) pd += 'M' + pt(x, 64) + 'V68';
      S.stroke(pd, '#16283a', 0.7);
      let lb = '';
      for (let x = 4; x < 100; x += 4) lb += circD(x, 61.8, 0.35);
      S.path(lb, '#ffe08a');
      S.path('M78 62.6V54h8v8.6ZM86 62.6V50.6h7v12Z', '#1c3246');
      S.path('M80 56h1.4v1.4H80ZM83 56h1.4v1.4H83ZM88 53h1.4v1.4H88ZM88 57h1.4v1.4H88Z', '#ffd27a');
    });
    S.add(above);
    water(S, 68, ['#1e4e66', '#103650', '#08223a']);
    mirror(S, 66, above, 0.45);
    ripples(S, 69, 100, 40, '#ffd8a0', 0.35);
  });

  scene('seaside-village', 'White cliffside village', 144, (S) => {
    sky(S, ['#0f6ed2', '#4aa6ec', '#c2e8ff'], 0, 42);
    S.rect(-1, 41, 102, 63, S.vg(['#2a86d8', '#0e4ea8', '#0a3482'], 41, 100));
    ripples(S, 42, 100, 60, '#ffffff', 0.45, 0.4);
    glitter(S, 84, 42, 100, 3, 12, 40, '#ffffff', 0.55, 0.45);
    const surf = [[-2, 30], [14, 32], [30, 38], [46, 46], [60, 56], [72, 70], [80, 86], [86, 103]];
    S.path(smoothD(surf) + 'L-2 103Z', S.vg(['#d8b898', '#a87a5a', '#6e4630'], 30, 100));
    S.path('M62 103Q70 84 74 74Q80 88 86 103Z', '#5a3626', 'opacity=".6"');
    const top = (x) => yAt(surf, x);
    const r = S.r;
    let wh = '', sh = '', wn = '', dr = '';
    for (let k = 0; k < 9; k++) {
      let x = -3 + r() * 3;
      const xmax = 70 - k * 3.2;
      while (x < xmax) {
        const w = 4.6 + r() * 3, hh = 4.4 + r() * 2.2, yb = top(x + w / 2) + 4.6 + k * 6.6;
        if (yb > 104) break;
        if (r() < 0.12) { x += w * 0.6; continue; }
        wh += 'M' + pt(x, yb) + 'v' + N(-hh) + 'h' + N(w) + 'v' + N(hh) + 'Z';
        sh += 'M' + pt(x + w * 0.74, yb) + 'v' + N(-hh) + 'h' + N(w * 0.26) + 'v' + N(hh) + 'Z';
        wn += 'M' + pt(x + w * 0.2, yb - hh * 0.66) + 'h0.9v1.1h-0.9Z';
        if (r() < 0.5) dr += 'M' + pt(x + w * 0.46, yb - 2.2) + 'h1v2.2h-1Z';
        x += w - 0.2;
      }
    }
    S.path(wh, '#fbfbf7'); S.path(sh, '#c4cfe4'); S.path(wn, '#2456b8'); S.path(dr, '#1e7ad0');
    const dome = (x, by, rr) => {
      S.path('M' + pt(x - rr - 1, by) + 'V' + N(by - rr * 1.3) + 'h' + N(rr * 2 + 2) + 'V' + N(by) + 'Z', '#fbfbf7');
      S.path('M' + pt(x + rr * 0.4, by) + 'V' + N(by - rr * 1.3) + 'h' + N(rr * 0.6 + 1) + 'V' + N(by) + 'Z', '#c4cfe4');
      S.path('M' + pt(x - rr, by - rr * 1.3) + 'A' + N(rr) + ' ' + N(rr) + ' 0 0 1 ' + pt(x + rr, by - rr * 1.3) + 'Z', S.lin(['#6aa6ff', '#1e5ad0', '#0e3488'], x - rr, by - rr * 2.3, x + rr * 0.6, by - rr * 1.3));
      S.stroke('M' + pt(x, by - rr * 2.3) + 'v-1.4', '#fbfbf7', 0.45);
    };
    dome(36, top(36) + 5.4, 4.6);
    dome(18, top(18) + 18, 3.2);
    dome(50, top(50) + 24, 3.4);
    let bg = '';
    [[8, 44], [26, 52], [42, 62], [56, 74], [12, 66], [30, 76], [46, 88], [20, 90]].forEach((p) => { bg += circD(p[0], p[1], 1.3) + circD(p[0] + 1.1, p[1] + 0.5, 0.9); });
    S.path(bg, '#e8509a');
    S.stroke('M72 72Q78 84 82 100', '#ffffff', 1, 0.6);
    birds(S, [[70, 18, 1.4], [74, 15.6, 1.1]], '#ffffff', 0.4);
  });

  scene('mountain-pass', 'Winding mountain pass', 145, (S) => {
    sky(S, ['#36468e', '#8676ae', '#f2a678', '#ffd898'], 0, 46);
    glow(S, 70, 40, 34, '#ffd08a', 0.7);
    sun(S, 70, 40, 4.2, '#fffbe6', '#ffe6a8');
    mountain(S, { x: 28, top: 12, base: 56, wl: 34, wr: 26, lit: '#5e5a7e', shade: '#34324e', snow: 0.22, snowLit: '#f6e8e8', snowShade: '#9a94b8', shadeSide: 'left', rim: '#ffb878', jag: 0.06, gully: '#24223a' });
    mountain(S, { x: 80, top: 20, base: 56, wl: 24, wr: 28, lit: '#5a5678', shade: '#32304a', snow: 0.2, snowLit: '#f6e8e8', snowShade: '#9a94b8', shadeSide: 'left', rim: '#ffb878', jag: 0.06, gully: '#24223a' });
    haze(S, 36, 56, '#f6b08a', 0, 0.45);
    hill(S, [[-2, 62], [20, 48], [52, 41], [80, 48], [102, 56]], S.vg(['#b8c066', '#7a9a3e', '#3e6230'], 41, 100));
    const road = [[42, 104], [70, 93], [32, 82], [64, 71.6], [40, 62.6], [59, 55], [46, 48.4], [52.6, 42.4]];
    for (let i = 0; i < road.length - 1; i++) {
      const w = 3.6 - i * 0.42, d = lineD([road[i], road[i + 1]]);
      S.stroke(d, '#4a3a2a', w + 0.9, 0.6);
    }
    for (let i = 0; i < road.length - 1; i++) S.stroke(lineD([road[i], road[i + 1]]), '#e2d8c6', 3.6 - i * 0.42);
    S.stroke(lineD(road), '#ffffff', 0.25, 0.7, 'stroke-dasharray="1 1.2"');
    S.path('M60.6 87.4h3.2l0.6 1.4h-4.4Z', '#d03a30');
    pines(S, { x0: 72, x1: 104, n: 6, h: [5, 10], y: (x) => 60 + (x - 72) * 0.3, fill: '#2e4a2e' });
    pines(S, { x0: -4, x1: 24, n: 5, h: [6, 12], y: (x) => 66 - x * 0.2, fill: '#2e4a2e' });
  });

  scene('harvest-barn', 'Red barn and wheat field', 146, (S) => {
    sky(S, ['#5a9edc', '#a8d0ec', '#f6ecd0'], 0, 62);
    glow(S, 14, 46, 40, '#fff2c8', 0.6);
    cloud(S, 34, 22, 30, 7, '#ffffff', '#d8e4ee', 0.9);
    hill(S, [[-2, 60], [26, 54], [60, 58], [102, 52]], '#9ab87a');
    treeBlob(S, 86, 60, 6, ['#2e5a2e', '#3e743a', '#5a9048'], '#3a2a1e');
    treeBlob(S, 94, 60, 5, ['#2e5a2e', '#3e743a', '#5a9048'], '#3a2a1e');
    treeBlob(S, 46, 60, 4.4, ['#2e5a2e', '#3e743a', '#5a9048'], '#3a2a1e');
    S.rect(-1, 59.6, 102, 44, S.vg(['#f2cc64', '#e2aa3c', '#b87a24'], 60, 100));
    let wd = '', wl = '';
    for (let k = 0; k < 16; k++) {
      const t = Math.pow(k / 16, 1.5), y = 62 + t * 40, a = 0.4 + t * 1.6;
      let d = 'M-2 ' + N(y);
      for (let x = -2; x < 104; x += 6) d += 'Q' + pt(x + 1.5, y - a) + ' ' + pt(x + 3, y) + 'T' + pt(x + 6, y);
      if (k % 2) wd += d; else wl += d;
    }
    S.stroke(wd, '#a86a1e', 0.4, 0.5); S.stroke(wl, '#fff0a0', 0.4, 0.55);
    // barn + silo
    S.path('M74 64V41.6Q76.5 39.6 79 41.6V64Z', S.hg(['#e2dcd0', '#b8b0a2', '#8a8478'], 74, 79));
    S.path('M73.8 41.8Q76.5 37.4 79.2 41.8Z', '#8a8a96');
    S.path('M52 64V51L55.6 45.6L62 42.6L68.4 45.6L72 51V64Z', S.hg(['#d63a2e', '#c03028', '#8a2018'], 52, 72));
    S.stroke('M51.4 51.4L55.6 45.4L62 42.2L68.4 45.4L72.6 51.4', '#4a2420', 1.1);
    S.path('M57.6 64V55.6H66.4V64Z', '#8a2018');
    S.stroke('M57.6 55.6H66.4V64H57.6ZM57.6 55.6L66.4 64M66.4 55.6L57.6 64M60.4 47.6h3.2v3h-3.2Z', '#f6f0e4', 0.55);
    const bale = (x, y, rr) => {
      S.path(ellD(x + rr * 0.15, y + rr * 0.85, rr * 1.1, rr * 0.25), '#7a5a1a', 'opacity=".4"');
      S.circ(x, y, rr, S.rad([[0, '#ffe08a'], [0.8, '#e8b448'], [1, '#b8862a']], x - rr * 0.3, y - rr * 0.3, rr * 1.2));
      S.stroke('M' + pt(x, y) + 'm' + N(-rr * 0.2) + ' 0a' + N(rr * 0.25) + ' ' + N(rr * 0.25) + ' 0 1 1 ' + N(rr * 0.45) + ' 0a' + N(rr * 0.5) + ' ' + N(rr * 0.5) + ' 0 1 1 ' + N(-rr * 0.9) + ' 0a' + N(rr * 0.72) + ' ' + N(rr * 0.72) + ' 0 1 1 ' + N(rr * 1.35) + ' 0', '#a8761e', rr * 0.07, 0.8);
    };
    bale(26, 74, 3.6); bale(40, 82, 5); bale(14, 92, 6.4);
  });

  scene('vineyard-hills', 'Vineyard hills', 147, (S) => {
    sky(S, ['#5a8ad0', '#a6c0e0', '#ffd8a4', '#ffecc4'], 0, 56);
    glow(S, 84, 48, 44, '#ffe2a0', 0.75);
    sun(S, 84, 47, 4, '#fffbe8', '#ffe8b0');
    hill(S, [[-2, 54], [30, 48], [70, 50], [102, 46]], '#8ea6a4');
    haze(S, 44, 58, '#ffe2bc', 0, 0.55);
    const H = [[-2, 66], [24, 50], [58, 40], [86, 46], [102, 50]];
    hill(S, H, S.vg(['#c4cc66', '#86a844', '#4e7c2c'], 40, 90));
    let vd = '';
    for (let k = 1; k < 12; k++) {
      const off = Math.pow(k / 12, 1.3) * 50;
      vd += smoothD(H.map((p) => [p[0], p[1] + off + (p[0] - 58) * 0.02 * k]));
    }
    S.stroke(vd, '#2a5a1c', 1.5, 0.9, 'stroke-dasharray="1.4 .5"');
    // villa
    S.path('M54 41V35.4H64V41Z', '#f2e2c2');
    S.path('M53.2 35.6L59 32.6L64.8 35.6Z', '#c8643a');
    S.path('M60.6 35.4V30.4H63.4V35.4Z', '#f2e2c2');
    S.path('M60.2 30.6L62 29L63.8 30.6Z', '#c8643a');
    S.path('M55.6 37.2h1.4v1.8h-1.4ZM58.4 37.2h1.4v1.8h-1.4Z', '#6a4a3a');
    S.path('M56 41Q50 50 44 58Q40 66 46 74', 'none', 'stroke="#e8d8a8" stroke-width="1.4" stroke-linecap="round" opacity=".9"');
    let cy = '';
    [[52, 44, 8], [49.4, 49, 9], [46.6, 54, 10], [44, 60, 11.5], [42.8, 67, 13]].forEach((c) => {
      const x = c[0], by = c[1], h = c[2], w = h * 0.16;
      cy += 'M' + pt(x, by) + 'Q' + pt(x - w * 1.8, by - h * 0.55) + ' ' + pt(x, by - h) + 'Q' + pt(x + w * 1.8, by - h * 0.55) + ' ' + pt(x, by) + 'Z';
    });
    S.path(cy, '#24401e');
    const F = [[30, 104], [56, 78], [80, 68], [102, 64]];
    S.path(smoothD(F) + 'L102 104Z', S.vg(['#b4cc58', '#5a8a2e'], 64, 104));
    let fd = '';
    for (let k = 0; k < 9; k++) { const x = 46 + k * 7; fd += 'M' + pt(x, 104) + 'Q' + pt(x + 10, 86) + ' ' + pt(x + 28 - k * 1.2, 70 - k * 0.4); }
    S.stroke(fd, '#234c16', 1.7, 0.9, 'stroke-dasharray="1.8 .6"');
  });

  scene('birch-woods', 'Autumn birch woods', 148, (S) => {
    sky(S, ['#fff0b8', '#f8cc72', '#ec9c4a'], 0, 100);
    glow(S, 52, 46, 44, '#fffbe0', 0.8);
    const r = S.r;
    let far = '';
    for (let i = 0; i < 16; i++) { const x = r() * 100; far += 'M' + pt(x, 104) + 'V-2h' + N(0.8 + r() * 0.6) + 'V104Z'; }
    S.path(far, '#fbf0dc', 'opacity=".5"');
    let fb = '';
    for (let i = 0; i < 26; i++) fb += circD(r() * 104 - 2, 8 + r() * 30, 4 + r() * 5);
    S.path(fb, '#f8c040', 'opacity=".55"');
    fogBand(S, 60, 16, '#fff2c8', 0.4);
    const trunk = (x, w, lean, marks) => {
      const d = 'M' + pt(x, 104) + 'L' + pt(x + lean, -2) + 'h' + N(w) + 'L' + pt(x + w, 104) + 'Z';
      S.path(d, S.hg(['#ffffff', '#f2ece2', '#c8bcae'], x, x + w));
      let md = '';
      for (let y = 4 + r() * 6; y < 98; y += marks * (0.6 + r() * 0.8)) { const xo = x + lean * (1 - (y + 2) / 106), mw = w * (0.3 + r() * 0.5), mx = xo + r() * (w - mw); md += 'M' + pt(mx, y) + 'h' + N(mw); }
      S.stroke(md, '#2a2420', Math.max(0.4, w * 0.12), 0.85);
    };
    [[14, 1.8, 1], [30, 2, -0.5], [62, 1.8, 0.5], [86, 2.2, -1], [44, 1.6, 0]].forEach((t) => trunk(t[0], t[1], t[2], 4));
    let cl = '', cm = '';
    for (let i = 0; i < 34; i++) { const x = r() * 104 - 2, y = r() * 26, rr = 3 + r() * 4; if (i % 2) cl += circD(x, y, rr); else cm += circD(x, y, rr); }
    S.path(cm, '#f2a020'); S.path(cl, '#ffd040');
    S.rect(-1, 84, 102, 20, S.vg(['#d8862a', '#a85a1a'], 84, 100));
    S.path('M40 104Q48 94 52 88Q56 84 60 84L64 84Q60 90 60 104Z', '#f2c070', 'opacity=".75"');
    [[6, 4.6, 1.5, 6], [22, 3.6, -1, 5], [74, 5.6, 1.2, 6], [94, 4, -0.8, 5]].forEach((t) => trunk(t[0], t[1], t[2], t[3]));
    let ld = '';
    for (let i = 0; i < 26; i++) ld += ellD(r() * 100, 30 + r() * 70, 0.7, 0.35);
    S.path(ld, '#ffc030');
    let ld2 = '';
    for (let i = 0; i < 20; i++) ld2 += ellD(r() * 100, 86 + r() * 16, 1, 0.45);
    S.path(ld2, '#ffb02a', 'opacity=".8"');
  });

  scene('violet-aurora', 'Violet aurora over a lake', 149, (S) => {
    const above = S.cap(() => {
      sky(S, ['#060316', '#130930', '#241248', '#3a1c58'], 0, 60);
      stars(S, 46, 0, 0, 100, 50, '#f4eaff', 0.4);
      aurora(S, [[-4, 42], [16, 30], [34, 38], [52, 24], [70, 32], [88, 20], [104, 28]], '#ff5ad0', '#7a5aff', 1);
      aurora(S, [[-4, 26], [24, 18], [50, 24], [80, 12], [104, 16]], '#c26aff', '#5a7aff', 0.55);
      ridge(S, { y: 54, amp: 10, fill: '#120a26', rim: '#c870ff', rimOp: 0.35 });
      const q = ridgeLine(S, -2, 102, 59, 2, 16, 0.5);
      pines(S, { x0: -4, x1: 104, n: 30, h: [4, 10], y: (x) => yAt(q, x) + 1, fill: '#08041a' });
      S.rect(-1, 59, 102, 2, '#08041a');
    });
    S.add(above);
    water(S, 60.6, ['#1a0c34', '#0c0620']);
    mirror(S, 60.6, above, 0.62);
    ripples(S, 62, 100, 40, '#ff9ae0', 0.25);
  });

  scene('coral-shallows', 'Turtle over coral shallows', 150, (S) => {
    S.rect(-1, -1, 102, 103, S.rad([[0, '#80f4e2'], [0.45, '#2cc4d2'], [1, '#0a74a6']], 50, 44, 74));
    const r = S.r;
    let sp = '';
    [[30, 30, 14, 8], [70, 64, 12, 9], [56, 26, 9, 5]].forEach((s) => { sp += ellD(s[0], s[1], s[2], s[3]); });
    S.path(sp, '#e8fff0', 'opacity=".3"');
    let cd = '';
    for (let i = 0; i < 26; i++) { const x = r() * 100, y = r() * 100; cd += 'M' + pt(x, y) + 'q' + N(3 + r() * 4) + ' ' + N(-2 + r() * 4) + ' ' + N(7 + r() * 5) + ' ' + N(-1 + r() * 2) + 't' + N(6 + r() * 4) + ' ' + N(r() * 2 - 1); }
    S.stroke(cd, '#ffffff', 0.4, 0.3);
    // coral
    const brain = (x, y, rr, c, c2) => { S.circ(x, y, rr, c); S.stroke('M' + pt(x - rr * 0.7, y) + 'q' + N(rr * 0.35) + ' ' + N(-rr * 0.5) + ' ' + N(rr * 0.7) + ' 0t' + N(rr * 0.7) + ' 0M' + pt(x - rr * 0.5, y - rr * 0.45) + 'q' + N(rr * 0.25) + ' ' + N(-rr * 0.3) + ' ' + N(rr * 0.5) + ' 0t' + N(rr * 0.5) + ' 0M' + pt(x - rr * 0.5, y + rr * 0.45) + 'q' + N(rr * 0.25) + ' ' + N(-rr * 0.3) + ' ' + N(rr * 0.5) + ' 0t' + N(rr * 0.5) + ' 0', c2, rr * 0.08, 0.8); };
    const branch = (x, y, s, c) => { let d = ''; for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + r(); d += 'M' + pt(x, y) + 'q' + N(Math.cos(a) * s * 0.6 + (r() - 0.5) * s * 0.4) + ' ' + N(Math.sin(a) * s * 0.6) + ' ' + N(Math.cos(a) * s) + ' ' + N(Math.sin(a) * s); } S.stroke(d, c, s * 0.18); };
    S.path(ellD(8, 88, 16, 12) + ellD(92, 10, 14, 12) + ellD(94, 92, 12, 10) + ellD(6, 8, 12, 9), '#1a8a9a', 'opacity=".45"');
    brain(10, 84, 7, '#ff7a9a', '#c84a6a'); brain(88, 14, 6, '#ffb84a', '#c8862a'); brain(90, 90, 5, '#b46ae0', '#7a3aa8');
    branch(22, 94, 7, '#ff8a3a'); branch(80, 80, 5, '#ff6a8a'); branch(12, 14, 6, '#ffd23a'); branch(96, 52, 5, '#ff8a3a'); branch(4, 50, 5, '#c86ae0');
    S.path(circD(26, 84, 2) + circD(74, 92, 2.4) + circD(18, 26, 1.8) + circD(84, 30, 1.6), '#ffe0a0');
    // turtle (seen from above)
    S.path(ellD(54, 57, 12, 14), '#043a56', 'opacity=".28"');
    let fl = '';
    fl += leafD(42, 40, -150, 12, 1.9) + leafD(58, 40, -30, 12, 1.9) + leafD(43, 60, 150, 7, 1.5) + leafD(57, 60, 30, 7, 1.5);
    S.path(fl, '#7a9a4a');
    S.path(ellD(50, 31.6, 3.2, 4.2), '#8aaa58');
    S.path(circD(48.8, 30.4, 0.5) + circD(51.2, 30.4, 0.5), '#1a2a10');
    S.path(ellD(50, 49, 10, 12.6), S.rad([[0, '#a8a050'], [0.7, '#7a7a3a'], [1, '#4a522a']], 47, 45, 13));
    S.stroke('M50 37.6L50 60.4M44 41L56 41M42 49H58M43 56.4L57 56.4M44 41L42 49L43 56.4M56 41L58 49L57 56.4', '#3e4420', 0.5, 0.85);
    S.path(ellD(46.6, 44, 2.4, 1.4), '#ffffff', 'opacity=".25"');
    // fish
    let fd = '';
    [[24, 54, 1], [28, 58, 0.8], [22, 60, 0.9], [76, 40, 1.1], [80, 44, 0.9]].forEach((f) => { const x = f[0], y = f[1], s = f[2]; fd += ellD(x, y, 1.6 * s, 0.8 * s) + 'M' + pt(x + 1.4 * s, y) + 'l' + N(1.2 * s) + ' ' + N(-0.8 * s) + 'v' + N(1.6 * s) + 'Z'; });
    S.path(fd, '#ffb02a');
    let gl = '';
    for (let i = 0; i < 14; i++) gl += circD(r() * 100, r() * 100, 0.3);
    S.path(gl, '#ffffff', 'opacity=".9"');
  });

  scene('moonrise-dunes', 'Moonrise over the dunes', 151, (S) => {
    sky(S, ['#1e1c4a', '#544684', '#a476a6', '#eca6b2'], 0, 64);
    stars(S, 40, 0, 0, 100, 34, '#ffffff', 0.4);
    glow(S, 54, 54, 44, '#ffc8a0', 0.5);
    moonDisc(S, 54, 52, 15, '#ffe0bc', '#e8a88a');
    streak(S, 30, 46, 36, 1.8, '#c890b8', 0.55);
    dune(S, [[-2, 62], [20, 58], [40, 61], [66, 57], [86, 60], [102, 58]], 2, 66, S.vg(['#a886be', '#7a5a9c'], 56, 72), S.vg(['#5a4486', '#44336c'], 56, 72), '#f0c8d8');
    dune(S, [[-2, 82], [18, 74], [38, 68], [56, 70], [80, 77], [102, 74]], 2, 86, S.vg(['#b890c6', '#8a64a8'], 66, 100), S.vg(['#4a3878', '#33275a'], 66, 100), '#ffd8e2');
    dune(S, [[-2, 98], [30, 90], [60, 94], [102, 88]], 2, 40, S.vg(['#c49ccc', '#9a72b4'], 86, 103), S.vg(['#3e2e6a', '#2a1e4e'], 86, 103), '#ffe0ea', 4);
  });

  scene('rainbow-falls', 'Waterfall with a rainbow', 152, (S) => {
    sky(S, ['#9ed6ee', '#e2f4f6'], 0, 26);
    S.path('M-2 103V12Q20 8 36 10L40 8H60L64 10Q80 8 102 12V103Z', S.vg(['#356a44', '#24503a', '#183a2a'], 8, 100));
    S.path('M42 8.6H58Q60 40 62 78H38Q40 40 42 8.6Z', S.vg(['#ffffff', '#e0f6fc', '#c2ecf6'], 8, 78));
    const r = S.r;
    let wd = '';
    for (let i = 0; i < 22; i++) { const x = 42.5 + r() * 15; wd += 'M' + pt(x, 9 + r() * 12) + 'L' + pt(x + (x - 50) * 0.25, 40 + r() * 36); }
    S.stroke(wd, '#9cd6e8', 0.4, 0.7);
    S.stroke('M42.4 9H57.6', '#ffffff', 0.8, 0.9);
    S.stroke('M34 14Q30 30 33 46Q35 60 31 76M66 14Q70 30 67 46Q65 60 69 76', '#16301e', 3, 0.7);
    let f0 = '', f1 = '', f2 = '', f3 = '';
    for (let i = 0; i < 64; i++) {
      const left = i % 2, x = left ? -4 + Math.pow(r(), 0.7) * 37 : 104 - Math.pow(r(), 0.7) * 37, y = 4 + r() * 86, rr = 2 + r() * 2.8;
      f3 += circD(x + rr * 0.3, y + rr * 0.35, rr * 1.05); f0 += circD(x, y, rr); f1 += circD(x - rr * 0.22, y - rr * 0.24, rr * 0.7); if (i % 3) f2 += circD(x - rr * 0.4, y - rr * 0.42, rr * 0.3);
    }
    S.path(f3, '#102a18'); S.path(f0, '#245a32'); S.path(f1, '#3f8a44'); S.path(f2, '#86c868');
    let fl = '';
    for (let i = 0; i < 14; i++) { const left = i % 2; fl += circD(left ? r() * 30 : 70 + r() * 30, 10 + r() * 76, 0.7); }
    S.path(fl, '#ff8ab0');
    glow(S, 50, 80, 26, '#ffffff', 0.85);
    const cols = ['#ff5a5a', '#ffa03a', '#ffe84a', '#5ad85a', '#4ab0ff', '#7a6aff'];
    const c = S.clip('M-2 -2H102V84H-2Z');
    S.add('<g clip-path="' + c + '" opacity=".62">' + S.cap(() => cols.forEach((col, i) => { const rr = 22 - i * 1.2; S.stroke('M' + pt(50 - rr, 86) + 'A' + N(rr) + ' ' + N(rr) + ' 0 0 1 ' + pt(50 + rr, 86), col, 1.2); })) + '</g>');
    S.path(ellD(50, 89, 26, 6), S.vg(['#6ad8d0', '#2a9a9c'], 83, 95));
    ripples(S, 85, 94, 14, '#ffffff', 0.6, 0.4, 28, 72);
    S.path('M-2 103V90Q10 86 20 92Q30 98 40 97Q46 102 54 99Q64 96 74 98Q86 92 102 90V103Z', '#22302a');
    let fern = '', fern2 = '';
    [[6, 100, -60], [10, 102, -30], [92, 100, -120], [88, 102, -150], [14, 104, -80], [86, 104, -100]].forEach((f, i) => { const s = leafD(f[0], f[1], f[2], 16, 2.4); if (i % 2) fern2 += s; else fern += s; });
    S.path(fern, '#2e6a34'); S.path(fern2, '#3f8a40');
  });

  scene('sea-stacks', 'Sea stacks at dawn', 153, (S) => {
    sky(S, ['#86acd6', '#d2d0e6', '#f8dccb'], 0, 60);
    glow(S, 24, 54, 36, '#fff2e0', 0.8);
    sun(S, 24, 54, 4, '#fffef6', '#fff0de');
    streak(S, 70, 30, 36, 2, '#f6d6d6', 0.6);
    water(S, 58.6, ['#a6bed4', '#587e9c', '#284a68']);
    glitter(S, 24, 59, 100, 1.4, 16, 110, '#fff6e6', 0.8, 0.45);
    S.path('M74 59L75 44L77.4 32L82 30L84 40L86 59Z', '#98a2b8');
    fogBand(S, 52, 8, '#f2e8ee', 0.6);
    S.path('M56 59.4L57 40L59.4 26L65 23.6L68 32L68.6 46L71 59.4Z', '#5a5e74');
    S.path('M59.4 26L65 23.6L66 26Q62 27 59.6 27.6Z', '#7a9a6a');
    fogBand(S, 58, 4, '#f2e8ee', 0.55);
    const st = 'M22 61L24 40L27 22L31 14.6L41 13.6L44 22L45 38L47 61Z';
    S.path(st, S.hg(['#5a5060', '#3a3446', '#262230'], 22, 47));
    S.path('M29 61L29.6 50Q30.4 44 35 43.4Q39.4 44 40 50L40.4 61Z', '#c4d0e0');
    S.path('M31 14.6L41 13.6L43 17Q36 15.4 30.4 17Z', '#6a8a5a');
    S.stroke('M27 30L28 50M43 26L44 46', '#7a7080', 0.5, 0.5);
    S.path(ellD(34.6, 61.2, 14, 1.6) + ellD(63.6, 59.8, 8, 1) + ellD(80, 59.4, 6, 0.8), '#ffffff', 'opacity=".75"');
    ripples(S, 61, 100, 36, '#ffffff', 0.35);
    birds(S, [[52, 16, 1.6], [57, 13.6, 1.2], [48, 12.6, 1]], '#4a4656', 0.42);
  });

  scene('poppy-meadow', 'Poppy meadow', 154, (S) => {
    sky(S, ['#469ee4', '#98ccf0', '#e6f4f8'], 0, 58);
    cloud(S, 30, 20, 34, 9, '#ffffff', '#cfe0ee');
    cloud(S, 80, 30, 24, 6, '#ffffff', '#d6e6f2', 0.9);
    hill(S, [[-2, 56], [30, 50], [64, 54], [102, 48]], '#8cba7a');
    let td = '';
    for (let i = 0; i < 14; i++) { const x = 40 + S.r() * 62; td += circD(x, 52 - (x - 40) * 0.05 - S.r() * 1.4, 1.4 + S.r() * 1.4); }
    S.path(td, '#4a7a44');
    hill(S, [[-2, 66], [36, 56], [70, 61], [102, 54]], S.vg(['#76b452', '#4e9036'], 54, 80));
    hill(S, [[-2, 80], [30, 70], [64, 74], [102, 66]], S.vg(['#5ea43c', '#2e6a24'], 64, 103));
    const r = S.r;
    let red = '', dark = '', far = '';
    for (let i = 0; i < 70; i++) { const t = r(), y = 64 + t * 16, x = r() * 104 - 2; far += circD(x, y + (102 - x) * 0.05, 0.4 + t * 0.6); }
    S.path(far, '#e8302a');
    let stem = '';
    for (let i = 0; i < 46; i++) {
      const t = Math.pow(r(), 0.8), y = 78 + t * 24, x = r() * 104 - 2, s = 0.8 + t * 3.2;
      stem += 'M' + pt(x, y + s * 0.6) + 'q' + N(s * 0.2) + ' ' + N(s * 1.4) + ' 0 ' + N(s * 3);
      red += circD(x - s * 0.35, y, s * 0.62) + circD(x + s * 0.35, y, s * 0.62) + circD(x, y - s * 0.3, s * 0.6);
      dark += circD(x, y + s * 0.05, s * 0.2);
    }
    S.stroke(stem, '#2e5a22', 0.35);
    S.path(red, '#e8302a'); S.path(dark, '#2a1010');
    let hl = '';
    for (let i = 0; i < 16; i++) { const x = r() * 100, y = 84 + r() * 18; hl += circD(x, y, 0.9); }
    S.path(hl, '#ff7a5a', 'opacity=".8"');
  });

  scene('mirror-flats', 'Mirror salt flats', 155, (S) => {
    const above = S.cap(() => {
      sky(S, ['#86ace6', '#c2c6ee', '#f6c8da', '#ffe4c8'], 0, 52);
      cloud(S, 28, 26, 36, 11, '#fff6f6', '#e8aec8');
      cloud(S, 76, 16, 30, 8, '#fff6f6', '#e6b2cc', 0.95);
      cloud(S, 64, 40, 20, 5, '#fff6f0', '#f0bcc8', 0.9);
      S.path('M-2 52.4L-2 50.6L8 49.4L16 50.4L28 50L40 51.2L56 50.4L70 49.2L84 50.2L102 49.6L102 52.4Z', '#a49ac2');
      S.path(circD(50, 46.6, 0.75) + 'M49.2 47.4h1.6l0.3 5h-2.2Z', '#2a2040');
    });
    S.add(above);
    mirror(S, 52.4, above, 0.9);
    S.rect(-1, 52.2, 102, 0.6, '#ffffff', 'opacity=".6"');
    haze(S, 52.4, 70, '#ffe8e0', 0.35, 0);
    ripples(S, 56, 100, 16, '#ffffff', 0.2, 0.3);
  });

  scene('standing-stones', 'Standing stones at sunrise', 156, (S) => {
    sky(S, ['#262a68', '#5e4a92', '#c8708e', '#ffa86a', '#ffe0a0'], 0, 66);
    glow(S, 50, 58, 54, '#ffd49a', 0.85);
    rays(S, 50, 58, [[-168, 7], [-142, 6], [-116, 7], [-64, 7], [-38, 6], [-12, 7]], 64, '#fff0c8', 0.32);
    streak(S, 26, 22, 38, 2.4, '#f0a0b6', 0.55);
    streak(S, 78, 30, 30, 1.8, '#f6b0a8', 0.5);
    streak(S, 62, 14, 26, 1.4, '#b88ab8', 0.45);
    birds(S, [[24, 34, 1.5], [28.6, 31.6, 1.1], [20.6, 31, 0.9]], '#3a2a50', 0.4);
    hill(S, [[-2, 63], [24, 59.6], [52, 61], [80, 58.6], [102, 62]], '#4c3c6c');
    haze(S, 54, 66, '#ffd8a0', 0, 0.5);
    sun(S, 50, 58.4, 7.4, '#fffbea', '#ffd27a');
    glow(S, 50, 58.4, 16, '#fff6d8', 0.7);
    hill(S, [[-2, 70], [26, 64.6], [56, 64], [84, 65.4], [102, 69]], S.vg(['#9ec060', '#5a9440', '#2e6228', '#1a3c18'], 63, 103));
    // long shadows falling toward the viewer (the sun is behind the stones)
    S.path('M33 77L41 77L46 103L24 103Z' + 'M59 77L67 77L76 103L54 103Z' + 'M17.4 74.4L22.6 74.4L20 103L8 103Z' + 'M77.4 74.8L82.6 74.8L92 103L80 103Z', '#16301a', 'opacity=".38"');
    const dark = S.hg(['#2c2638', '#423a52', '#2a2434'], 0, 100);
    // weathered megalith: slightly bulging, tapering sides and a chipped, uneven top
    const stone = (x, by, w, h, lean) => {
      const j = () => (S.r() - 0.5) * w * 0.12;
      const top = [[x - w / 2 + lean + 0.2, by - h * 0.93], [x - w * 0.18 + lean, by - h * (1 + S.r() * 0.04)], [x + w * 0.12 + lean, by - h * (0.97 + S.r() * 0.04)], [x + w / 2 + lean - 0.2, by - h * 0.9]];
      S.path(lineD([[x - w / 2, by], [x - w * 0.55 + lean * 0.5 + j(), by - h * 0.45], top[0], top[1], top[2], top[3], [x + w * 0.54 + lean * 0.5 + j(), by - h * 0.5], [x + w / 2, by]]) + 'Z', dark);
      S.stroke(lineD(top), '#ffc27a', 0.6, 0.85);
      S.stroke('M' + pt(x - w * 0.12 + lean * 0.6, by - h * 0.8) + 'l' + N(-w * 0.04) + ' ' + N(h * 0.3) + 'M' + pt(x + w * 0.2 + lean * 0.4, by - h * 0.55) + 'l' + N(w * 0.03) + ' ' + N(h * 0.22), '#5a5068', 0.5, 0.7);
    };
    [[10, 72.4, 4.6, 11, 0.4], [90, 72.6, 4.6, 12, -0.4], [21, 74.4, 5.4, 17, 0.3], [79, 74.8, 5.4, 16, -0.3]].forEach((t) => stone(t[0], t[1], t[2], t[3], t[4]));
    S.path('M26 84.4Q25 81.6 28 81Q38 80.4 41 81.6Q42.4 83.6 40 85Q32 86 26 84.4Z', dark);
    S.stroke('M27 81.4Q34 80.4 40.6 81.6', '#ffc27a', 0.5, 0.7);
    // the trilithon framing the sun
    stone(37, 77, 9, 34, 0); stone(63, 77, 9, 34, 0);
    S.path('M30.4 44.6L30 40L31.6 36.8L40 35.6L47 36L52.6 35.2L61 35.8L68.4 36.4L69.8 39.6L69.2 44.6L60 43.6L50 44L40 43.4Z', dark);
    S.stroke('M31.6 36.8L40 35.6L47 36L52.6 35.2L61 35.8L68.4 36.4', '#ffd08a', 0.7, 0.9);
    S.stroke('M41.4 46V76M58.6 46V76', '#ffcf86', 0.6, 0.75);
    glow(S, 50, 60, 10, '#fff2c8', 0.45);
    dabs(S, 90, -2, 70, 102, 102, ['#b8d878', '#6aa448', '#2e6a2c'], 2.2, 0.45, 0.6, -80);
    let dew = '';
    for (let i = 0; i < 24; i++) { const x = 28 + S.r() * 44, y = 70 + S.r() * 14; dew += circD(x, y, 0.3 + S.r() * 0.35); }
    S.path(dew, '#fff2c0', 'opacity=".85"');
  });

  /* ------------------------------------------------------------------ deck */
  FM.decks.register({
    id: 'vistas',
    name: 'Painted Vistas',
    blurb: 'Tiny hand-painted landscapes from around the world.',
    accent: '#f0a868',
    faceBg: '#1b2030',
    fullBleed: true,
    build() {
      return SCENES.map((sc) => {
        const S = Scene(sc.seed);
        sc.fn(S);
        canvasTexture(S);
        vignette(S, 0.34);
        return { key: sc.key, label: sc.label, svg: S.svg() };
      });
    },
  });
})();
