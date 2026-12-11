/* FlipMatch - audio. Every sound is synthesized at runtime with the Web Audio API: no audio files, no samples, original compositions.
   API: DESIGN.md "Audio API". Dev audition / measurement page: tools/audio-test.html (uses FM.audio._debug).
   Layout of this file:
     1. helpers (notes, chords, voicing, prng, small DSP)
     2. instrument notes pre-rendered into AudioBuffers (24 kHz mono, LRU-cached by note)
     3. mixer graph (music + sfx buses -> compressor -> limiter), generated reverb impulse
     4. track player (look-ahead scheduler, any BaseAudioContext so it can render offline too)
     5. the six compositions
     6. sound effects (7 card flips, match, mismatch, win, ui ticks)
     7. public API + debug hooks */
window.FM = window.FM || {};
(function () {
  'use strict';

  /* ------------------------------------------------------------------ 1. helpers */
  const AC = window.AudioContext || window.webkitAudioContext;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const INST_SR = 24000;             // instrument notes are soft and dark: 24 kHz halves the memory and render time; resampled on playback
  const TAU = Math.PI * 2;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const volCurve = (v) => Math.pow(clamp(+v || 0, 0, 1), 1.5);   // slider 0..1 -> gain (perceptually even)
  /* sine lookup with linear interpolation: ~4x cheaper than Math.sin when pre-rendering notes on phones */
  const SIN_N = 4096, SIN_T = new Float32Array(SIN_N + 1);
  for (let i = 0; i <= SIN_N; i++) SIN_T[i] = Math.sin(TAU * i / SIN_N);
  function fsin(ph) {
    let x = ph / TAU; x -= Math.floor(x);
    if (x >= 1) x = 0;                 // ph = -1e-17 gives x = 1.0 after rounding: would read past the table (NaN)
    const p = x * SIN_N, i = p | 0;
    return SIN_T[i] + (SIN_T[i + 1] - SIN_T[i]) * (p - i);
  }

  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const acc = (s) => (s === '#' ? 1 : s === 'b' ? -1 : 0);
  function noteNum(s) {
    const m = /^([A-G])([#b]?)(\d)$/.exec(s);
    if (!m) throw new Error('bad note ' + s);
    return 12 * (+m[3] + 1) + PC[m[1]] + acc(m[2]);
  }
  /* melody string: "E5:1 D5:.5 r:1 G4:1/3 | ..." (note:beats, r = rest, | = bar line, checked) -> [{b, m, d, a}] */
  function parseMel(str, meter, errs) {
    const out = []; let b = 0;
    for (const tok of str.trim().split(/\s+/)) {
      if (tok === '|') { if (Math.abs(b / meter - Math.round(b / meter)) > 1e-6) errs.push('bar line at beat ' + b); continue; }
      const p = tok.split(':'); let n = p[0], a = 1;
      const d = p[1].indexOf('/') >= 0 ? +p[1].split('/')[0] / +p[1].split('/')[1] : +p[1];
      if (!(d > 0)) { errs.push('bad duration ' + tok); continue; }
      if (n.endsWith('!')) { a = 1.15; n = n.slice(0, -1); } else if (n.endsWith('~')) { a = 0.72; n = n.slice(0, -1); }
      if (n !== 'r') out.push({ b, m: noteNum(n), d, a });
      b += d;
    }
    out.total = b;
    return out;
  }
  const QUAL = {
    '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9],
    add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], sus2: [0, 2, 7], sus4: [0, 5, 7], '7sus4': [0, 5, 7, 10], 9: [0, 4, 7, 10, 14],
    maj9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], 69: [0, 4, 7, 9, 14], 13: [0, 4, 10, 14, 21], dim: [0, 3, 6], m7b5: [0, 3, 6, 10],
  };
  function parseChord(sym) {
    const m = /^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?))?$/.exec(sym);
    const pc = (s) => (PC[s[0]] + acc(s[1] || '') + 12) % 12;
    if (!m || !QUAL[m[2]]) throw new Error('bad chord ' + sym);
    const root = pc(m[1]);
    const iv = QUAL[m[2]];
    return { sym, q: m[2], root, bass: m[3] ? pc(m[3]) : root, iv, pcs: iv.map((x) => (root + x) % 12) };
  }
  const NN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  function shiftChord(c, tp) {        // transpose a parsed chord by tp semitones (track-level `transpose`)
    if (!tp) return c;
    const root = (c.root + tp + 120) % 12, bass = (c.bass + tp + 120) % 12;
    return { sym: NN[root] + c.q + (bass !== root ? '/' + NN[bass] : ''), q: c.q, root, bass, iv: c.iv, pcs: c.iv.map((x) => (root + x) % 12) };
  }
  /* close-position voicing whose average pitch is nearest `center`; 5+ note chords drop the root (the bass plays it) */
  function voice(ch, center) {
    const key = ch.sym + '@' + center;
    if (voice.cache[key]) return voice.cache[key];
    const pcs = (ch.iv.length >= 5 ? ch.iv.slice(1) : ch.iv).map((x) => (ch.root + x) % 12);
    let best = null, bestD = 1e9;
    for (let r = 0; r < pcs.length; r++) {
      for (let o = 2; o <= 7; o++) {
        const v = [pcs[r] + 12 * o];
        for (let k = 1; k < pcs.length; k++) { const p = pcs[(r + k) % pcs.length], prev = v[k - 1]; v.push(prev + (((p - prev) % 12 + 12) % 12 || 12)); }
        const d = Math.abs(v.reduce((s, x) => s + x, 0) / v.length - center) + (v[v.length - 1] - v[0]) * 0.05;
        if (d < bestD) { bestD = d; best = v; }
      }
    }
    voice.cache[key] = best;
    return best;
  }
  voice.cache = {};
  const inRange = (pc, lo) => lo + ((pc - lo) % 12 + 12) % 12;   // pitch class -> note in [lo, lo+12)

  /* RBJ biquad over a Float32Array in place (used to shape pre-rendered percussion) */
  function biquad(x, sr, type, f, q) {
    const w = TAU * f / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * q);
    let b0, b1, b2;
    if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; } else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; } else { b0 = al; b1 = 0; b2 = -al; }
    const a0 = 1 + al, a1 = -2 * cs, a2 = 1 - al;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const y = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
      x2 = x1; x1 = x[i]; y2 = y1; y1 = y; x[i] = y;
    }
    return x;
  }
  function finish(x, peak, att, rel) {       // attack ramp, click-free tail, peak normalise
    const sr = INST_SR, na = Math.max(1, Math.floor(att * sr)), nr = Math.floor((rel || 0.03) * sr);
    for (let i = 0; i < na && i < x.length; i++) x[i] *= i / na;
    for (let i = 0; i < nr; i++) x[x.length - 1 - i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / nr);   // smooth damper-like tail
    // peak scan doubles as a sanitiser: one NaN in a cached note would latch every filter downstream and silence the mix
    let pk = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > pk) pk = a; else if (!(a === a)) x[i] = 0; }
    if (pk > 0) for (let i = 0; i < x.length; i++) x[i] *= peak / pk;
    return x;
  }

  /* ------------------------------------------------------------------ 2. pre-rendered instruments */
  /* additive partials: [ratio, amp, decaySeconds]; recursive sine oscillators (cheap) */
  function additive(f, dur, partials, extra) {
    const sr = INST_SR, n = Math.ceil(dur * sr), x = new Float32Array(n);
    for (const [ratio, amp, dec] of partials) {
      const fr = f * ratio; if (fr > sr * 0.44) continue;
      const w = TAU * fr / sr, c2 = 2 * Math.cos(w), k = Math.exp(-1 / (dec * sr));
      let y1 = 0, y2 = -Math.sin(w), e = amp;              // y[n] = 2cos(w) y[n-1] - y[n-2], starts at phase 0
      for (let i = 0; i < n; i++) { const y = c2 * y1 - y2; y2 = y1; y1 = y; x[i] += y * e; e *= k; }
    }
    if (extra) extra(x, sr);
    return x;
  }
  /* Karplus-Strong string with an allpass for exact tuning; excitation = lowpassed noise with a pick-position comb */
  function ks(f, dur, bright, t60, pick, seed) {
    const sr = INST_SR, n = Math.ceil(dur * sr), x = new Float32Array(n);
    const P = sr / f, N = Math.max(2, Math.floor(P - 0.5)), fr = P - 0.5 - N, C = (1 - fr) / (1 + fr);
    const rnd = mulberry32(seed), buf = new Float32Array(N);
    let lp = 0, mean = 0;
    for (let i = 0; i < N; i++) { lp += ((rnd() * 2 - 1) - lp) * bright; buf[i] = lp; mean += lp; }
    mean /= N; for (let i = 0; i < N; i++) buf[i] -= mean;
    const pp = Math.max(1, Math.round(pick * N)), tmp = buf.slice();
    for (let i = 0; i < N; i++) buf[i] = tmp[i] - 0.85 * tmp[(i + pp) % N];
    const g = Math.pow(10, -3 / (t60 * f));
    let idx = 0, prev = 0, apx = 0, apy = 0;
    for (let i = 0; i < n; i++) {
      const s = buf[idx], avg = g * 0.5 * (s + prev); prev = s;
      const ap = C * avg + apx - C * apy; apx = avg; apy = ap;
      buf[idx] = ap; x[i] = s; idx = idx + 1 === N ? 0 : idx + 1;
    }
    return x;
  }
  const INST = {
    mbox(m) {         // music box: pure tine with a faint high "plink" mode
      const f = mtof(m), s = clamp(1.5 - (m - 72) * 0.025, 0.8, 1.6);
      return finish(additive(f, 2.6 * s, [[1, 1, 1.25 * s], [2, 0.16, 0.55 * s], [3, 0.05, 0.3], [5.93, 0.07, 0.09], [1.0028, 0.22, 1.1 * s]]), 0.7, 0.002, 0.9);
    },
    celesta(m) {      // softer hammered bell plate
      const f = mtof(m);
      return finish(additive(f, 2.2, [[1, 1, 0.9], [2, 0.22, 0.4], [3, 0.06, 0.18], [4.02, 0.03, 0.08]]), 0.7, 0.003, 0.6);
    },
    bell(m) {         // glassy soft bell with slow shimmer
      const f = mtof(m);
      return finish(additive(f, 3.4, [[1, 1, 1.5], [1.0019, 0.35, 1.5], [2.0, 0.17, 0.75], [2.76, 0.08, 0.42], [5.4, 0.035, 0.16], [8.93, 0.015, 0.06]]), 0.7, 0.004, 0.9);
    },
    vibe(m) {         // vibraphone-like: soft mallet, motor tremolo baked in
      const f = mtof(m);
      return finish(additive(f, 3.2, [[1, 1, 1.6], [4.0, 0.12, 0.25], [10.0, 0.02, 0.05]], (x, sr) => {
        const w = TAU * 4.6 / sr, k = 2 * Math.cos(w);       // tremolo cosine from a recursive oscillator (no Math.cos per sample)
        let c1 = Math.cos(w), c2 = Math.cos(2 * w);
        for (let i = 0; i < x.length; i++) { const c = k * c1 - c2; c2 = c1; c1 = c; x[i] *= 1 - 0.11 * (1 - c); }
      }), 0.7, 0.012, 0.9);
    },
    marimba(m) {      // wooden bar: fundamental + 4th-ish and 10th partials that die fast, mallet thump
      const f = mtof(m), d = clamp(1.0 - (m - 60) * 0.018, 0.32, 1.1);
      return finish(additive(f, d * 3.2, [[1, 1, d], [3.93, 0.2, 0.06], [9.6, 0.05, 0.02], [0.5, 0.04, 0.03]]), 0.7, 0.0015, 0.3);
    },
    ep(m) {           // FM electric piano (tine-like): index decays, warm bell "bark" at the start
      const f = mtof(m), sr = INST_SR, n = Math.ceil(2.8 * sr), x = new Float32Array(n), w = TAU * f / sr, wt = TAU * f * 6.95 / sr;
      const low = clamp((72 - m) / 24, 0, 1), I0 = 0.22 + 0.25 * low, tine = wt < Math.PI * 0.9 ? 0.05 : 0;
      const k1 = Math.exp(-1 / (0.22 * sr)), k2 = Math.exp(-1 / (0.55 * sr)), k3 = Math.exp(-1 / (2.2 * sr)), k4 = Math.exp(-1 / (0.045 * sr));
      const cm = 2 * Math.cos(w), ct = 2 * Math.cos(wt);
      // oscillators start at phase 0 in step with the carrier (mod[i] = sin(w i)): a 1:1 FM pair that is out of phase leaves a DC offset
      let e1 = 1.15, e2 = 0.62, e3 = 0.38, e4 = tine, m1 = -Math.sin(w), m2 = -Math.sin(2 * w), t1 = -Math.sin(wt), t2 = -Math.sin(2 * wt);
      for (let i = 0; i < n; i++) {           // recursive oscillators + multiplicative envelopes (cheap on phones)
        const mod = cm * m1 - m2; m2 = m1; m1 = mod;
        const tn = ct * t1 - t2; t2 = t1; t1 = tn;
        x[i] = fsin(w * i + (e1 + I0) * mod) * (e2 + e3) + tn * e4;
        e1 *= k1; e2 *= k2; e3 *= k3; e4 *= k4;
      }
      return finish(x, 0.7, 0.003, 0.7);
    },
    softbass(m) {     // round sine-ish bass with a soft finger attack
      const f = mtof(m);
      return finish(additive(f, 2.0, [[1, 1, 1.0], [2, 0.32, 0.35], [3, 0.1, 0.15], [4, 0.03, 0.06]]), 0.7, 0.01, 0.5);
    },
    koto(m) {         // bright plucked string
      const f = mtof(m);
      const x = ks(f, 2.4, 0.6, 2.2, 0.13, 1000 + m);
      biquad(x, INST_SR, 'lp', 4800, 0.6);
      return finish(x, 0.7, 0.0025, 0.6);
    },
    nylon(m) {        // warm nylon guitar: darker pluck + body lowpass
      const f = mtof(m), x = ks(f, 2.6, 0.32, clamp(3.2 - (m - 52) * 0.04, 1.4, 3.4), 0.18, 2000 + m);
      biquad(x, INST_SR, 'lp', 2600, 0.6);
      return finish(x, 0.7, 0.002, 0.7);
    },
    pizz(m) {         // pizzicato double bass
      const f = mtof(m), x = ks(f, 1.0, 0.28, 0.75, 0.2, 3000 + m);
      biquad(x, INST_SR, 'lp', 900, 0.7);
      return finish(x, 0.7, 0.003, 0.15);
    },
    /* percussion: key = variant number */
    shaker(v) {
      const sr = INST_SR, n = Math.floor(0.11 * sr), x = new Float32Array(n), r = mulberry32(50 + v);
      for (let i = 0; i < n; i++) { const t = i / sr; x[i] = (r() * 2 - 1) * (t < 0.012 ? t / 0.012 : Math.exp(-(t - 0.012) / (0.026 + v * 0.006))); }
      biquad(x, sr, 'bp', 6200 + v * 500, 1.1); biquad(x, sr, 'hp', 3000, 0.7);
      return finish(x, 0.7, 0.001, 0.02);
    },
    hat(v) {          // brushed hat: airy, no metallic ring
      const sr = INST_SR, n = Math.floor(0.2 * sr), x = new Float32Array(n), r = mulberry32(80 + v);
      for (let i = 0; i < n; i++) { const t = i / sr; x[i] = (r() * 2 - 1) * (t < 0.004 ? t / 0.004 : 0.7 * Math.exp(-t / 0.03) + 0.3 * Math.exp(-t / (0.07 + v * 0.015))); }
      biquad(x, sr, 'hp', 5200, 0.6); biquad(x, sr, 'lp', 10000, 0.6);
      return finish(x, 0.7, 0.001, 0.03);
    },
    rim(v) {          // soft side-stick tick
      const sr = INST_SR, n = Math.floor(0.08 * sr), x = new Float32Array(n), r = mulberry32(120 + v);
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        x[i] = 0.6 * Math.sin(TAU * (1650 + v * 60) * t) * Math.exp(-t / 0.012) + 0.5 * Math.sin(TAU * 420 * t) * Math.exp(-t / 0.02) + 0.35 * (r() * 2 - 1) * Math.exp(-t / 0.004);
      }
      biquad(x, sr, 'lp', 5000, 0.7);
      return finish(x, 0.7, 0.0008, 0.02);
    },
    kick() {          // soft felt kick
      const sr = INST_SR, n = Math.floor(0.42 * sr), x = new Float32Array(n);
      let ph = 0;
      for (let i = 0; i < n; i++) { const t = i / sr, f = 46 + 64 * Math.exp(-t / 0.045); ph += TAU * f / sr; x[i] = Math.sin(ph) * Math.exp(-t / 0.16) * (t < 0.003 ? t / 0.003 : 1); }
      biquad(x, sr, 'lp', 700, 0.7);
      return finish(x, 0.7, 0.002, 0.05);
    },
  };
  const bufCache = new Map(), BUF_CAP = 90;     // <= ~22 MB: two crossfading tracks (<= 35 notes each) + sfx bells
  let switchOverride = 0;            // debug: shorter track length for auto-advance tests
  function makeBuffer(ctx, data, sr, ch) {
    let b;
    try { b = new AudioBuffer({ length: data.length, sampleRate: sr, numberOfChannels: ch || 1 }); } catch (e) { b = ctx.createBuffer(ch || 1, data.length, sr); }
    b.getChannelData(0).set(data);
    return b;
  }
  function getBuf(ctx, inst, key) {
    const k = inst + ':' + key;
    let b = bufCache.get(k);
    if (b) { bufCache.delete(k); bufCache.set(k, b); return b; }
    b = makeBuffer(ctx, INST[inst](key), INST_SR);
    bufCache.set(k, b);
    if (bufCache.size > BUF_CAP) bufCache.delete(bufCache.keys().next().value);
    return b;
  }

  /* ------------------------------------------------------------------ 3. mixer graph */
  const perRate = {};                 // sample-rate keyed caches (AudioBuffers are context independent)
  function rateCache(ctx) { return perRate[ctx.sampleRate] || (perRate[ctx.sampleRate] = {}); }
  function reverbIR(ctx) {            // deterministic soft room: decorrelated noise, exponential decay, darkening tail
    const rc = rateCache(ctx); if (rc.ir) return rc.ir;
    const sr = ctx.sampleRate, len = Math.floor(sr * 2.3), pre = Math.floor(sr * 0.016), b = ctx.createBuffer(2, len, sr);   // T60 2.1 s: the tail is -65 dB at 2.3 s
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c), r = mulberry32(777 + c * 4111);
      let lp = 0;
      for (let i = pre; i < len; i++) {
        const t = (i - pre) / sr, k = 0.55 * Math.exp(-t / 0.5) + 0.07;
        lp += ((r() * 2 - 1) - lp) * k;
        d[i] = lp * Math.exp(-t * 6.9 / 2.1) * Math.min(1, t / 0.012);
      }
    }
    return (rc.ir = b);
  }
  function noiseBuf(ctx) {
    const rc = rateCache(ctx); if (rc.noise) return rc.noise;
    const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = mulberry32(99);
    for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
    return (rc.noise = b);
  }
  const waves = typeof WeakMap === 'function' ? new WeakMap() : null;
  function warmWave(ctx) {            // soft saw-ish wave for pads (harmonics roll off fast)
    let w = waves && waves.get(ctx);
    if (w) return w;
    const N = 24, re = new Float32Array(N), im = new Float32Array(N);
    for (let h = 1; h < N; h++) im[h] = (h % 2 ? 1 : 0.6) / Math.pow(h, 1.7);
    w = ctx.createPeriodicWave(re, im);
    if (waves) waves.set(ctx, w);
    return w;
  }
  function gainNode(ctx, v, to) { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  function panNode(ctx, pan, to) {
    let p;
    if (ctx.createStereoPanner) { p = ctx.createStereoPanner(); p.pan.value = pan; } else p = ctx.createGain();
    if (to) p.connect(to);
    return p;
  }
  function makeGraph(ctx, dest, musicV, sfxV) {
    const g = { ctx };
    g.comp = ctx.createDynamicsCompressor();
    g.comp.threshold.value = -18; g.comp.knee.value = 12; g.comp.ratio.value = 2.5; g.comp.attack.value = 0.012; g.comp.release.value = 0.25;
    g.lim = ctx.createDynamicsCompressor();
    g.lim.threshold.value = -4.5; g.lim.knee.value = 0; g.lim.ratio.value = 20; g.lim.attack.value = 0.001; g.lim.release.value = 0.12;
    g.master = gainNode(ctx, 0.93, dest);
    g.dcBlock = ctx.createBiquadFilter(); g.dcBlock.type = 'highpass'; g.dcBlock.frequency.value = 16; g.dcBlock.Q.value = 0.6;   // keeps the mix centred (no DC / sub rumble)
    g.comp.connect(g.lim); g.lim.connect(g.dcBlock); g.dcBlock.connect(g.master);
    g.verb = ctx.createConvolver(); g.verb.buffer = reverbIR(ctx);
    g.verb.connect(g.comp);
    g.musicDuck = gainNode(ctx, 1, g.comp); g.musicVol = gainNode(ctx, volCurve(musicV), g.musicDuck); g.musicMix = gainNode(ctx, 1, g.musicVol);
    g.musicWetDuck = gainNode(ctx, 1, g.verb); g.musicWetVol = gainNode(ctx, volCurve(musicV), g.musicWetDuck); g.musicWetMix = gainNode(ctx, 1, g.musicWetVol);
    g.sfx = gainNode(ctx, volCurve(sfxV), g.comp);
    g.sfxWetVol = gainNode(ctx, volCurve(sfxV), g.verb); g.sfxSend = gainNode(ctx, 1, g.sfxWetVol);
    g.flipOut = FLIPS.map((f) => gainNode(ctx, f.gain, g.sfx));   // persistent per-variant trims (loudness matched)
    return g;
  }
  function setParam(p, v, t, tc) { try { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tc || 0.04); } catch (e) { p.value = v; } }
  /* music dips ~3 dB under chimes. setTarget glides from whatever value the param has at t, so overlapping ducks
     (a match while the previous duck is still releasing) never jump or click */
  function duck(g, t, hold) {
    for (const p of [g.musicDuck.gain, g.musicWetDuck.gain]) {
      try { p.cancelScheduledValues(t); p.setTargetAtTime(0.71, t, 0.018); p.setTargetAtTime(1, t + 0.06 + hold, 0.14); } catch (e) { /* ignore */ }
    }
  }

  /* ------------------------------------------------------------------ 4. track player */
  /* A track: { id, name, bpm, meter, key (tonic pitch class), swing, wet, pad:{lp,att,rel,det,center,vel}, form:[section names],
     sec:{ name: { ch:[bar chord strings], mel:'melody' } }, arr(E, bar, rnd) }.  arr() pushes the bar's events with
     E(inst, midi, beat, beats, vel, pan, wet, opts). compile() flattens the form into bars once. */
  function compile(tr) {
    if (tr._bars) return tr._bars;
    const errs = (tr._errs = []), bars = [], tp = tr.transpose || 0;
    tr.form.forEach((name, si) => {
      const s = tr.sec[name], nb = s.ch.length;
      const mel = s.mel ? parseMel(s.mel, tr.meter, errs) : [];
      if (s.mel && Math.abs(mel.total - nb * tr.meter) > 1e-6) errs.push(tr.id + '/' + name + ': melody has ' + mel.total + ' beats, chords need ' + nb * tr.meter);
      for (let k = 0; k < nb; k++) {
        const segs = s.ch[k].trim().split(/\s+/), L = tr.meter / segs.length;
        const chords = segs.map((sym, j) => ({ c: shiftChord(parseChord(sym), tp), b: j * L, d: L }));
        const notes = mel.filter((n) => n.b >= k * tr.meter - 1e-6 && n.b < (k + 1) * tr.meter - 1e-6).map((n) => ({ m: n.m + tp, b: n.b - k * tr.meter, d: n.d, a: n.a }));
        bars.push({ s: name, si, sb: k, nb, chords, mel: notes });
      }
    });
    // pads hold through repeated chords: mark continuation segments and total hold length (no wrap at the loop point)
    const all = []; bars.forEach((b) => b.chords.forEach((c) => all.push(c)));
    for (let i = all.length - 1; i >= 0; i--) {
      const nx = all[i + 1];
      all[i].hold = all[i].d + (nx && nx.c.sym === all[i].c.sym ? nx.hold : 0);
      all[i].cont = i > 0 && all[i - 1].c.sym === all[i].c.sym;
    }
    return (tr._bars = bars);
  }

  function Player(g, tr, t0, startGain) {
    const ctx = g.ctx;
    this.g = g; this.tr = tr; this.ctx = ctx; this.t0 = t0;
    this.spb = 60 / tr.bpm; this.barDur = tr.meter * this.spb;
    this.bars = compile(tr);
    this.barIdx = 0; this.barTime = t0; this.queue = []; this.voices = new Set(); this.chans = {}; this.dead = false; this.stopAt = Infinity;
    this.rnd = mulberry32((Math.random() * 1e9) | 0);
    this.fadeDry = gainNode(ctx, startGain, g.musicMix); this.fadeWet = gainNode(ctx, startGain, g.musicWetMix);
    const lvl = tr.level || 1;
    this.dryIn = gainNode(ctx, lvl, this.fadeDry); this.wetIn = gainNode(ctx, tr.wet * lvl, this.fadeWet);
    // play ~2.5 minutes, ending on an 8-bar phrase boundary
    const nb = Math.min(Math.ceil(150 / this.barDur / 8) * 8, Math.floor(200 / this.barDur));
    this.switchAt = t0 + (switchOverride || nb * this.barDur);
    if (tr.pad) {
      const P = tr.pad;
      this.padL = ctx.createBiquadFilter(); this.padL.type = 'lowpass'; this.padL.frequency.value = P.lp; this.padL.Q.value = 0.4;
      this.padR = ctx.createBiquadFilter(); this.padR.type = 'lowpass'; this.padR.frequency.value = P.lp * 1.08; this.padR.Q.value = 0.4;
      this.padL.connect(this.chan(-0.55, 1.2)); this.padR.connect(this.chan(0.55, 1.2));
    }
  }
  /* every pre-rendered note the loop will need (dry run of the arranger), rendered a few per tick so bar starts never stall */
  Player.prototype.collect = function () {
    const need = new Map(), rnd = mulberry32(7);
    for (let pass = 0; pass < 2; pass++) {
      this.bars.forEach((b, i) => this.tr.arr((inst, m) => { if (INST[inst]) need.set(inst + ':' + m, [inst, m]); }, barCtx(b, i, pass), rnd));
    }
    this.warm = Array.from(need.values());
  };
  /* what arr() sees: the compiled bar + its index, loop pass, and `full` (false only in the very first section of the
     first pass, which the arrangements keep sparse as an intro; later passes keep the full texture) */
  function barCtx(b, i, pass) { return Object.assign({ i, pass, full: b.si > 0 || pass > 0 }, b); }
  Player.prototype.chan = function (pan, wet) {
    pan = Math.round(clamp(pan || 0, -1, 1) * 10) / 10; wet = Math.round((wet === undefined ? 1 : wet) * 10) / 10;
    const k = pan + '|' + wet;
    if (this.chans[k]) return this.chans[k];
    const ctx = this.ctx, p = panNode(ctx, pan, this.dryIn);
    if (wet > 0) { const s = gainNode(ctx, wet, this.wetIn); p.connect(s); this.chans[k + '|send'] = s; }
    return (this.chans[k] = p);
  };
  /* setTarget-based fades never collide with other automation (curves would throw when interrupted) */
  Player.prototype.fade = function (to, t, dur) {
    for (const gn of [this.fadeDry, this.fadeWet]) setParam(gn.gain, to, t, dur / 4);
  };
  /* stop from time t: nothing scheduled after t sounds, sounding voices are cut at t (by then the fade is silent) */
  Player.prototype.kill = function (t) {
    if (t >= this.stopAt) return;
    this.stopAt = t; this.endTime = t + 0.15;
    this.voices.forEach((v) => v.stop(t));
  };
  Player.prototype.free = function () {      // called well after kill(): every voice has ended; tear the whole player graph down
    this.dead = true; this.queue.length = 0;
    const nodes = [this.fadeDry, this.fadeWet, this.dryIn, this.wetIn, this.padL, this.padR];
    for (const k in this.chans) nodes.push(this.chans[k]);
    for (const n of nodes) if (n) try { n.disconnect(); } catch (e) { /* ignore */ }
    this.voices.clear(); this.chans = {};
  };
  Player.prototype.gen = function () {
    const bars = this.bars, bi = this.barIdx % bars.length, bar = barCtx(bars[bi], bi, Math.floor(this.barIdx / bars.length));
    const tr = this.tr, evs = [], t0 = this.barTime, rnd = this.rnd;
    const E = (inst, m, b, d, v, pan, wet, o) => evs.push({ inst, m, b, d, v, pan, wet, o });
    tr.arr(E, bar, rnd);
    for (const e of evs) {
      let b = e.b;
      if (tr.swing && Math.abs((b % 1) - 0.5) < 1e-6) b += tr.swing;
      e.t = t0 + b * this.spb + (e.o && e.o.tight ? 0.003 : 0.009) * rnd() + (e.o && e.o.late || 0);
      e.dur = e.d * this.spb;
      e.v *= 0.93 + 0.1 * rnd();
      this.queue.push(e);
    }
    this.queue.sort((a, b) => a.t - b.t);
    this.barIdx++; this.barTime += this.barDur;
  };
  /* if the main thread stalled (a heavy deal, a GC pause) short notes that are already late are dropped instead of
     being fired all at once in a clump; sustained voices (pad, flute) still start, a little late */
  const SUSTAINED = { pad: 1, flute: 1 };
  Player.prototype.schedule = function (until) {
    const now = this.ctx.currentTime;
    if (this.dead || now > this.stopAt) return;
    if (this.barTime < now - this.barDur) {      // far behind (timer starved): skip the missed bars instead of replaying them
      const skip = Math.floor((now - this.barTime) / this.barDur);
      this.barIdx += skip; this.barTime += skip * this.barDur; this.queue.length = 0;
    }
    while (this.barTime <= until && this.barTime < this.stopAt) this.gen();
    while (this.queue.length && this.queue[0].t < until) {
      const e = this.queue.shift();
      if (e.t >= this.stopAt) continue;
      if (e.t < now - (SUSTAINED[e.inst] ? 0.6 : 0.07)) { this.dropped = (this.dropped || 0) + 1; continue; }
      this.fire(e, Math.max(e.t, now));
    }
  };
  /* register a voice: srcs = its source nodes (first one drives cleanup), nodes = everything to disconnect when it ends */
  Player.prototype.track = function (srcs, nodes, end) {
    const v = { stop: (t) => { for (const s of srcs) try { s.stop(t); } catch (e) { /* ignore */ } } };
    this.voices.add(v);
    srcs[0].onended = () => { this.voices.delete(v); for (const n of nodes) try { n.disconnect(); } catch (e) { /* ignore */ } };
    v.stop(Math.min(end, this.stopAt));
  };
  Player.prototype.fire = function (e, t) {
    const ctx = this.ctx, o = e.o || {};
    if (e.inst === 'pad') return this.padVoice(e, t);
    if (e.inst === 'flute') return this.fluteVoice(e, t);
    const src = ctx.createBufferSource();
    src.buffer = getBuf(ctx, e.inst, e.m);
    if (o.rate) src.playbackRate.value = o.rate;
    const gn = gainNode(ctx, e.v, this.chan(e.pan, e.wet));
    src.connect(gn); src.start(t);
    let end = t + src.buffer.duration / (o.rate || 1) + 0.05;
    if (o.damp) { const off = t + Math.max(0.05, e.dur * o.damp); gn.gain.setTargetAtTime(0, off, 0.07); end = Math.min(end, off + 0.5); }
    this.track([src], [src, gn], end);
  };
  Player.prototype.padVoice = function (e, t) {
    const ctx = this.ctx, P = this.tr.pad, f = mtof(e.m), rel = P.rel, att = P.att;
    const off = t + Math.max(e.dur, att * 0.6);
    for (let s = 0; s < 2; s++) {
      const osc = ctx.createOscillator(), gn = ctx.createGain();
      osc.setPeriodicWave(warmWave(ctx)); osc.frequency.value = f; osc.detune.value = (s ? 1 : -1) * P.det + (this.rnd() - 0.5) * 3;
      gn.gain.setValueAtTime(0, t); gn.gain.setTargetAtTime(e.v, t, att / 3); gn.gain.setTargetAtTime(0, off, rel / 3);
      osc.connect(gn); gn.connect(s ? this.padR : this.padL);
      osc.start(t);
      this.track([osc], [osc, gn], off + rel * 1.6);
    }
  };
  Player.prototype.fluteVoice = function (e, t) {   // breathy soft flute/ocarina: sine + a little triangle, delayed vibrato, breath noise
    const ctx = this.ctx, f = mtof(e.m), ch = this.chan(e.pan, e.wet), dur = Math.max(0.12, e.dur * 0.94), end = t + dur + 0.4;
    const env = ctx.createGain(), o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = gainNode(ctx, 0.16, env);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(), lpf = ctx.createBiquadFilter();
    o1.frequency.value = f; o2.type = 'triangle'; o2.frequency.value = f; o2.detune.value = 3;
    lfo.frequency.value = 4.8 + this.rnd() * 0.6; lg.gain.setValueAtTime(0, t); lg.gain.setTargetAtTime(9, t + Math.min(0.32, dur * 0.5), 0.18);
    lfo.connect(lg); lg.connect(o1.detune); lg.connect(o2.detune);
    lpf.type = 'lowpass'; lpf.frequency.value = Math.min(5200, f * 5); lpf.Q.value = 0.5;
    o1.connect(env); o2.connect(g2); env.connect(lpf); lpf.connect(ch);
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(e.v, t + 0.07); env.gain.setTargetAtTime(e.v * 0.82, t + 0.07, 0.2);
    env.gain.setTargetAtTime(0, t + dur, 0.09);
    const nz = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
    nz.buffer = noiseBuf(ctx); nz.loop = true; nf.type = 'bandpass'; nf.frequency.value = Math.min(6000, f * 2.2); nf.Q.value = 1.4;
    ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(e.v * 0.16, t + 0.03); ng.gain.setTargetAtTime(e.v * 0.025, t + 0.05, 0.08); ng.gain.setTargetAtTime(0, t + dur, 0.06);
    nz.connect(nf); nf.connect(ng); ng.connect(ch);
    for (const s of [o1, o2, lfo]) s.start(t);
    nz.start(t, this.rnd() * 1.5);
    this.track([o1, o2, lfo, nz], [o1, o2, g2, env, lfo, lg, lpf, nz, nf, ng], end);
  };

  /* ------------------------------------------------------------------ 5. compositions (all original) */
  const H = {
    acc: (b) => (b === 0 ? 1 : b % 1 === 0 ? 0.9 : 0.8),           // metric accent
    mel(E, bar, inst, vel, pan, wet, o) { for (const n of bar.mel) E(inst, n.m, n.b, n.d, vel * H.acc(n.b) * n.a, pan, wet, o); },
    pad(E, bar, center, vel) {
      for (const s of bar.chords) { if (s.cont) continue; for (const m of voice(s.c, center)) E('pad', m, s.b, s.hold, vel, 0, 1); }
    },
  };
  const TRACKS = [
    {
      id: 'morning-tea', name: 'Morning Tea', bpm: 80, meter: 4, key: 0, wet: 0.45, level: 0.8,
      pad: { lp: 1250, att: 1.1, rel: 2.0, det: 6 },
      form: ['A', 'A2', 'B', 'A'],
      sec: {
        A: {
          ch: ['Cmaj7', 'Am7', 'Dm7', 'G7', 'Cmaj7', 'Am7', 'Fmaj7 G7', 'C'],
          mel: 'G4:.5 C5:.5 E5:1.5 D5:.5 C5:1 | E5:.5 G5:.5 A5:1.5 G5:.5 E5:1 | F5:1 E5:.5 D5:.5 C5:1 A4:1 | B4:1.5 C5:.5 D5:2 | ' +
            'G4:.5 C5:.5 E5:1.5 D5:.5 C5:1 | E5:.5 G5:.5 A5:1 C6:1 B5:.5 A5:.5 | A5:1 G5:1 F5:1 D5:1 | E5:.5 D5:.5 C5:2 r:1',
        },
        A2: {
          ch: ['Cmaj7', 'Am7', 'Dm7', 'G7', 'Cmaj7', 'Am7', 'Fmaj7 G7', 'C'],
          mel: 'G4:.5 C5:.5 E5:1.5 D5:.5 C5:1 | E5:.5 G5:.5 A5:1.5 G5:.5 E5:1 | F5:1 A5:1 C6:1 A5:1 | G5:1.5 F5:.5 D5:1 B4:1 | ' +
            'C5:1 E5:1 G5:1 B5:1 | C6:1.5 B5:.5 A5:1 E5:1 | F5:1 A5:1 G5:1.5 F5:.5 | E5:2 C5:1 r:1',
        },
        B: {
          ch: ['Fmaj7', 'G', 'Em7', 'Am7', 'Dm7', 'G', 'Em7 A7', 'Dm7 G7'],
          mel: 'A5:1.5 G5:.5 A5:1 C6:1 | B5:1.5 A5:.5 G5:1 D5:1 | G5:1.5 E5:.5 B4:1 D5:1 | C5:1 E5:1 A5:2 | ' +
            'A5:1.5 G5:.5 F5:1 A5:1 | G5:1 B5:1 D6:2 | B5:1 G5:1 A5:1 G5:1 | F5:1 E5:1 D5:1 B4:1',
        },
      },
      arr(E, bar) {
        H.mel(E, bar, 'mbox', 0.5, 0.12, 0.9);
        H.pad(E, bar, 60, 0.05);
        for (const s of bar.chords) {
          E('softbass', inRange(s.c.bass, 40), s.b, s.d >= 4 ? 2 : s.d, 0.42, -0.05, 0.1, { damp: 0.95 });
          if (s.d >= 4) E('softbass', inRange(s.c.root + 7, 40), s.b + 2, 2, 0.3, -0.05, 0.1, { damp: 0.95 });
        }
        if (bar.full) {                 // celesta broken chords: quarters, eighths in the bridge
          const step = bar.s === 'B' ? 0.5 : 1, pat = bar.s === 'B' ? [0, 1, 2, 3, 2, 1, 2, 1] : [0, 2, 1, 2];
          for (const s of bar.chords) {
            const v = voice(s.c, 66);
            for (let k = 0; k * step < s.d; k++) { const b = s.b + k * step; E('celesta', v[pat[Math.round(b / step) % pat.length] % v.length], b, step, k === 0 ? 0.16 : 0.11, k % 2 ? 0.42 : -0.42, 1.1); }
          }
        }
      },
    },
    {
      id: 'garden-stroll', name: 'Garden Stroll', bpm: 100, meter: 4, key: 5, wet: 0.3,
      pad: { lp: 1500, att: 0.9, rel: 1.6, det: 7 },
      form: ['A', 'A', 'B', 'B2', 'A'],
      sec: {
        A: {
          ch: ['Fmaj7', 'Dm7', 'Gm7', 'C7', 'Fmaj7', 'Am7 Dm7', 'Gm7 C7', 'F'],
          mel: 'C5:.5 A4:.5 C5:.5 F5:.5 E5:.5 F5:.5 A5:1 | A5:.5 G5:.5 F5:.5 D5:.5 F5:1 r:1 | Bb4:.5 D5:.5 G5:.5 F5:.5 D5:1 Bb4:1 | C5:.5 E5:.5 G5:.5 Bb5:.5 G5:1 E5:1 | ' +
            'C5:.5 A4:.5 C5:.5 F5:.5 E5:.5 F5:.5 A5:1 | C6:1 A5:.5 G5:.5 F5:1 D5:1 | Bb5:1 A5:.5 G5:.5 E5:1 G5:1 | F5:1.5 C5:.5 F5:1 r:1',
        },
        B: {
          ch: ['Bbmaj7', 'C', 'Am7', 'Dm7', 'Gm7', 'C6', 'Bbmaj7', 'C7sus4 C7'],
          mel: 'D5:1.5 F5:.5 A5:2 | G5:1 E5:1 C5:2 | E5:1.5 G5:.5 A5:1 C6:1 | A5:2 F5:1 D5:1 | ' +
            'D5:1.5 F5:.5 Bb5:2 | A5:1 G5:1 E5:2 | F5:1 D5:1 F5:1 A5:1 | G5:1 F5:1 E5:1 C5:1',
        },
        B2: {
          ch: ['Bbmaj7', 'C7', 'Am7', 'Dm7', 'Gm7', 'C', 'Bbmaj7', 'C7sus4 C7'],
          mel: 'F5:.5 D5:.5 F5:.5 A5:.5 Bb5:1 A5:1 | G5:.5 E5:.5 G5:.5 C6:.5 Bb5:1 G5:1 | A5:.5 E5:.5 A5:.5 C6:.5 E6:1 C6:1 | D6:1.5 C6:.5 A5:2 | ' +
            'Bb5:.5 A5:.5 G5:.5 F5:.5 D5:1 G5:1 | E5:.5 F5:.5 G5:.5 A5:.5 G5:2 | F5:1 A5:1 D6:1 C6:1 | Bb5:1 A5:1 G5:1 E5:1',
        },
      },
      arr(E, bar, rnd) {
        const bridge = bar.s !== 'A';
        for (const n of bar.mel) {          // marimba melody; long notes are rolled like a real player would
          const v = 0.48 * H.acc(n.b) * n.a;
          E('marimba', n.m, n.b, n.d, v, 0.12, 0.6);
          if (n.d >= 1.5) for (let r = 0.25; r < n.d - 0.2; r += 0.25) E('marimba', n.m, n.b + r, 0.25, v * (r % 0.5 ? 0.3 : 0.38), 0.12, 0.6, { tight: 1 });
        }
        for (const s of bar.chords) {
          const v = voice(s.c, 62).slice(-2);
          for (const hb of [1.5, 3.5]) if (hb >= s.b && hb < s.b + s.d) v.forEach((m) => E('marimba', m, hb, 0.5, bar.full ? 0.19 : 0.14, -0.35, 0.5, { tight: 1 }));
          E('pizz', inRange(s.c.bass, 38), s.b, 1, 0.62, -0.05, 0.15);
          if (s.d >= 4) E('pizz', inRange(s.c.root + 7, 38), s.b + 2, 1, 0.5, -0.05, 0.15);
        }
        if (bar.full) for (let k = 0; k < 8; k++) E('shaker', k % 2, k * 0.5, 0.5, (k % 2 ? 0.3 : 0.18) + rnd() * 0.04, 0.4, 0.2, { tight: 1, rate: 0.98 + rnd() * 0.04 });
        if (bridge) { H.pad(E, bar, 63, 0.035); for (const b of [1, 3]) E('rim', b === 1 ? 0 : 1, b, 0.5, 0.12, -0.25, 0.3, { tight: 1 }); }
      },
    },
    {
      id: 'paper-lanterns', name: 'Paper Lanterns', bpm: 72, meter: 4, key: 2, wet: 0.55, level: 1.45,
      pad: { lp: 2100, att: 1.8, rel: 2.6, det: 9 },
      form: ['A', 'A', 'B', 'A'],
      sec: {
        A: {
          ch: ['Dadd9', 'Bm7', 'Gmaj7', 'Asus4 A', 'Dadd9', 'Bm7', 'Gmaj7', 'Asus4 A'],
          mel: 'A4:1 B4:.5 A4:.5 F#4:1 A4:1 | D5:1.5 B4:.5 A4:2 | B4:1 D5:.5 E5:.5 F#5:1 E5:1 | D5:1.5 B4:.5 A4:2 | ' +
            'F#5:1 E5:.5 D5:.5 E5:1 A4:1 | B4:1 D5:1 F#5:1.5 E5:.5 | D5:1 B4:.5 A4:.5 B4:2 | A4:3 r:1',
        },
        B: {
          ch: ['Em7', 'Bm7', 'Gmaj7', 'Dadd9', 'Em7', 'F#m7', 'Gmaj7', 'Asus4 A'],
          mel: 'E5:1.5 D5:.5 E5:1 B4:1 | D5:1.5 E5:.5 F#5:2 | B5:1 A5:.5 F#5:.5 D5:1 E5:1 | E5:1 F#5:.5 E5:.5 D5:2 | ' +
            'B4:1 D5:.5 E5:.5 B5:1.5 A5:.5 | A5:2 F#5:1 E5:1 | D5:1 E5:1 F#5:1 B5:1 | A5:1.5 F#5:.5 E5:2',
        },
      },
      arr(E, bar, rnd) {
        const P5 = [2, 4, 6, 9, 11];
        for (const n of bar.mel) {
          const v = 0.5 * H.acc(n.b) * n.a;
          if (bar.full && n.d >= 1.5 && n.b > 0) {      // koto-style grace note from the scale step above
            let gn = n.m + 1; while (P5.indexOf(gn % 12) < 0) gn++;
            E('koto', gn, n.b - 0.14, 0.14, v * 0.42, -0.12, 0.7, { tight: 1 });
          }
          E('koto', n.m, n.b, n.d, v, -0.12, 0.7);
        }
        H.pad(E, bar, 64, 0.045);
        for (const s of bar.chords) {
          E('softbass', inRange(s.c.bass, 38), s.b, s.d, 0.4, 0, 0.15);
          if (bar.full) {                   // low koto broken chord
            const v = voice(s.c, 57), b = inRange(s.c.bass, 45);
            const pat = s.d >= 4 ? [[0, b], [1, v[0]], [1.5, v[1]], [2.5, v[2]], [3, v[1]]] : [[0, b], [0.5, v[1]], [1, v[2]]];
            for (const [pb, m] of pat) E('koto', m, s.b + pb, 0.5, pb === 0 ? 0.3 : 0.22, 0.38, 0.6);
          }
        }
        if ((bar.si === 1 || bar.si === 3) && bar.sb % 4 === 3) {     // a breath of wind chimes
          const s = bar.chords[bar.chords.length - 1], v = voice(s.c, 84);
          for (let k = 0; k < 3; k++) E('bell', v[Math.floor(rnd() * v.length)], s.b + 0.5 + k * 0.36 + rnd() * 0.08, 1, 0.08 - k * 0.015, rnd() * 1.4 - 0.7, 1.2);
        }
      },
    },
    {
      id: 'lazy-sunday', name: 'Lazy Sunday', bpm: 84, meter: 4, key: 3, swing: 0.16, wet: 0.3,
      form: ['A', 'A', 'B', 'A'],
      sec: {
        A: {
          ch: ['Ebmaj9', 'Cm9', 'Fm9', 'Bb13', 'Ebmaj9', 'Cm9', 'Fm9', 'Bb7sus4 Bb7'],
          mel: 'r:1 Bb4:.5 C5:.5 D5:1 Bb4:1 | G5:1.5 F5:.5 Eb5:2 | r:1 Ab4:.5 Bb4:.5 C5:1 Eb5:1 | D5:1.5 C5:.5 Bb4:1 r:1 | ' +
            'r:1 Bb4:.5 C5:.5 D5:1 F5:1 | G5:1 Bb5:1 G5:.5 F5:.5 Eb5:1 | C5:1 Eb5:.5 F5:.5 Ab5:1 G5:1 | F5:1.5 Eb5:.5 D5:1 r:1',
        },
        B: {
          ch: ['Abmaj7', 'Gm7', 'Fm7', 'Ebmaj7', 'Abmaj7', 'Gm7 C7', 'Fm9', 'Bb7sus4 Bb7'],
          mel: 'Eb5:1 G5:1 C6:2 | Bb5:1.5 G5:.5 F5:2 | Ab5:1.5 G5:.5 F5:1 C5:1 | Eb5:1 D5:1 Bb4:2 | ' +
            'C5:.5 Eb5:.5 G5:.5 Ab5:.5 C6:1 Bb5:1 | Bb5:1 G5:1 E5:1 G5:1 | Ab5:1 G5:.5 F5:.5 Eb5:1 C5:1 | Eb5:1 F5:1 D5:2',
        },
      },
      arr(E, bar, rnd) {
        H.mel(E, bar, 'ep', 0.36, 0.18, 0.9, { late: 0.014 });
        for (const s of bar.chords) {
          const v = voice(s.c, 59);
          const hits = s.d >= 4 ? [[0, 1.4, 0.26], [1.5, 0.9, 0.17], [3, 0.8, 0.13]] : [[0, 1.4, 0.26], [1.5, 0.4, 0.15]];
          for (const [hb, hd, hv] of hits) v.forEach((m, j) => E('ep', m, s.b + hb, hd, hv, j % 2 ? 0.22 : -0.22, 0.7, { damp: 1, late: j * 0.009 }));
          const r = inRange(s.c.bass, 36);
          E('softbass', r, s.b, 1.4, 0.5, 0, 0.05, { damp: 0.9 });
          if (s.d >= 4) { E('softbass', inRange(s.c.root + 7, 36), s.b + 2.5, 0.5, 0.34, 0, 0.05, { damp: 0.9 }); E('softbass', r, s.b + 3, 0.9, 0.4, 0, 0.05, { damp: 0.9 }); }
        }
        for (let k = 0; k < 8; k++) E('hat', Math.floor(rnd() * 3), k * 0.5, 0.5, (k % 2 ? 0.1 : 0.16) + rnd() * 0.03, 0.32, 0.25, { tight: 1 });
        for (const b of [1, 3]) E('rim', b === 1 ? 0 : 1, b, 0.5, 0.2, -0.12, 0.35, { tight: 1 });
        if (bar.full) { E('kick', 0, 0, 1, 0.55, 0, 0, { tight: 1 }); E('kick', 0, 2.5, 1, 0.42, 0, 0, { tight: 1 }); }
      },
    },
    {
      id: 'cloud-nine', name: 'Cloud Nine', bpm: 90, meter: 4, key: 10, transpose: -4, wet: 0.6, level: 0.9,   // written in D lydian, sounds in Bb lydian (warmer, and no key clash with Paper Lanterns)
      pad: { lp: 1700, att: 1.4, rel: 2.6, det: 8 },
      form: ['A', 'A', 'B', 'A'],
      sec: {
        A: {
          ch: ['Dmaj7', 'E/D', 'Dmaj7', 'E/D', 'Bm7', 'Gmaj7', 'Em7', 'Asus4'],
          mel: 'A4:1 D5:1 F#5:2 | G#5:2 F#5:1 E5:1 | C#6:2 A5:2 | B5:3 r:1 | D6:1.5 C#6:.5 B5:2 | G5:1.5 A5:.5 F#5:2 | G5:2 E5:1 D5:1 | E5:4',
        },
        B: {
          ch: ['Gmaj7', 'A/G', 'F#m7', 'Bm7', 'Gmaj7', 'A/G', 'Em7', 'A7sus4 A'],
          mel: 'B5:2 D6:1 C#6:1 | C#6:2 A5:1 E5:1 | F#5:1.5 A5:.5 C#6:2 | B5:3 r:1 | D6:2 B5:1 G5:1 | A5:1.5 G5:.5 E5:2 | G5:1 B5:1 D6:1 E6:1 | D6:2 C#6:1 A5:.5 E5:.5',
        },
      },
      arr(E, bar) {
        const pat = [0, 1, 2, 3, 4, 3, 2, 1];
        for (const s of bar.chords) {      // bell arpeggio in eighths, ping-pong
          const v = voice(s.c, 64), tones = v.concat(v.map((x) => x + 12));
          for (let k = 0; k < s.d * 2; k++) { const b = s.b + k * 0.5; E('bell', tones[pat[(b * 2) % 8] % tones.length], b, 0.5, b % 2 === 0 ? 0.19 : 0.13, k % 2 ? 0.55 : -0.55, 1.1); }
          E('softbass', inRange(s.c.bass, 38), s.b, s.d, 0.38, 0, 0.2);
          if (bar.s === 'B' && s.d >= 4) E('softbass', inRange(s.c.bass, 38), s.b + 2.5, 1.5, 0.26, 0, 0.2);
        }
        H.pad(E, bar, 57, 0.05);
        H.mel(E, bar, 'vibe', 0.42, -0.12, 1);
        if (bar.full) for (const n of bar.mel) E('vibe', n.m, n.b + 0.75, n.d, 0.1 * n.a, 0.6, 1.4);    // dotted-eighth echo
      },
    },
    {
      id: 'fireside-waltz', name: 'Fireside Waltz', bpm: 96, meter: 3, key: 7, wet: 0.38,
      form: ['A', 'B', 'A'],
      sec: {
        A: {
          ch: ['G', 'D/F#', 'Em', 'Em', 'C', 'G/B', 'Am7', 'D7', 'G', 'B7', 'Em', 'E7', 'Am', 'D7', 'G', 'G'],
          mel: 'D5:2 B4:1 | A4:2 D5:1 | G5:2 F#5:.5 E5:.5 | B4:3 | E5:1.5 D5:.5 C5:1 | D5:2 B4:1 | C5:1.5 B4:.5 A4:1 | F#4:2 A4:1 | ' +
            'D5:2 B4:1 | D#5:1.5 E5:.5 F#5:1 | G5:2 E5:1 | D5:1.5 B4:.5 G#4:1 | A4:1 C5:1 E5:1 | F#5:1.5 E5:.5 C5:1 | B4:1.5 A4:.5 G4:1 | G4:2 r:1',
        },
        B: {
          ch: ['C', 'D', 'Bm', 'Em', 'Am7', 'D7', 'Gmaj7', 'E7', 'Am', 'D7', 'Bm7', 'Em7', 'C', 'Cm', 'G/D', 'D7'],
          mel: 'E5:2 G5:1 | F#5:2 A5:1 | B5:1.5 A5:.5 F#5:1 | G5:3 | E5:2 A5:1 | F#5:1.5 E5:.5 D5:1 | B4:1 D5:1 F#5:1 | D5:2 B4:1 | ' +
            'C5:2 E5:1 | A5:2 F#5:1 | F#5:1.5 E5:.5 D5:1 | G5:2 E5:1 | C5:1 E5:1 G5:1 | G5:1.5 Eb5:.5 C5:1 | D5:2 B4:1 | C5:1.5 B4:.5 A4:1',
        },
      },
      arr(E, bar) {
        H.mel(E, bar, 'flute', 0.3, 0.08, 1);
        const s = bar.chords[0], v = voice(s.c, 60), bn = inRange(s.c.bass, 40);
        if (bar.si === 2) {                  // reprise: flowing arpeggio
          [bn, v[0], v[1], v[2], v[1], v[0]].forEach((m, k) => E('nylon', m, k * 0.5, 0.5, k === 0 ? 0.44 : 0.24, k === 0 ? -0.1 : (k % 2 ? 0.3 : -0.25), 0.5));
        } else {                             // oom-pah-pah with a gentle strum
          E('nylon', bn, 0, 1, 0.46, -0.12, 0.4);
          for (const b of [1, 2]) v.forEach((m, j) => E('nylon', m, b, 1, b === 1 ? 0.2 : 0.16, 0.25, 0.5, { late: j * 0.014, damp: 0.92 }));
        }
        if (bar.full) E('softbass', inRange(s.c.bass, 31), 0, 2, 0.3, 0, 0.05, { damp: 1 });
        if (bar.s === 'B' && bar.sb % 4 === 3) E('celesta', v[v.length - 1] + 12, 2.5, 0.5, 0.07, 0.5, 1.3);
      },
    },
  ];

  /* ------------------------------------------------------------------ 6. sound effects */
  function filt(ctx, type, f, q) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  function osc(ctx, type, f) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; return o; }
  function noise(ctx, t, dur) { const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx); s.start(t, Math.random() * 1.6); s.stop(t + dur); return s; }
  /* envelope gain: rise to `peak` in `a` s, exponential fall until `end` (absolute offsets from t) */
  function envG(ctx, t, a, peak, end, linear) {
    const g = ctx.createGain(); g.gain.setValueAtTime(linear ? 0 : 0.0001, t);
    if (linear) g.gain.linearRampToValueAtTime(peak, t + a); else g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + end); g.gain.setValueAtTime(0, t + end + 0.005);
    return g;
  }
  /* connect a chain; the first node is a source: disconnect everything when it ends. live.sfx counts sounding
     sfx sources (debug stats: must fall back to 0, which proves every chain was torn down) */
  const live = { sfx: 0 };
  function chainOut(nodes, out) {
    for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]);
    nodes[nodes.length - 1].connect(out);
    live.sfx++;
    nodes[0].onended = () => { live.sfx--; for (const n of nodes) try { n.disconnect(); } catch (e) { /* ignore */ } };
  }
  const tone = (ctx, type, f, t, end) => { const o = osc(ctx, type, f); o.start(t); o.stop(t + end + 0.02); return o; };

  const FLIPS = [
    { name: 'papery swish', gain: 1.2, fn(g, t, k) {
      const c = g.ctx, bp = filt(c, 'bandpass', 1100 * k, 0.9);
      bp.frequency.setValueAtTime(1100 * k, t); bp.frequency.exponentialRampToValueAtTime(3000 * k, t + 0.085); bp.frequency.exponentialRampToValueAtTime(2000 * k, t + 0.15);
      chainOut([noise(c, t, 0.17), bp, filt(c, 'lowpass', 5200, 0.5), envG(c, t, 0.03, 0.85, 0.15)], g.sfx);
    } },
    { name: 'crisp snap', gain: 1.25, fn(g, t, k) {
      const c = g.ctx;
      chainOut([noise(c, t, 0.06), filt(c, 'highpass', 2000 * k, 0.7), filt(c, 'lowpass', 5400 * k, 0.6), envG(c, t, 0.002, 0.8, 0.048, true)], g.sfx);
      chainOut([tone(c, 'sine', 1350 * k, t, 0.035), envG(c, t, 0.0015, 0.09, 0.035, true)], g.sfx);
      const o = tone(c, 'triangle', 250 * k, t, 0.075); o.frequency.exponentialRampToValueAtTime(175 * k, t + 0.06);
      chainOut([o, envG(c, t, 0.003, 0.26, 0.075, true)], g.sfx);
    } },
    { name: 'double flutter', gain: 1.15, fn(g, t, k) {
      const c = g.ctx;
      for (let i = 0; i < 2; i++) {
        const ti = t + i * 0.05;
        chainOut([noise(c, ti, 0.07), filt(c, 'bandpass', 2400 * k * (1 + i * 0.22), 1.5), filt(c, 'lowpass', 5200, 0.5), envG(c, ti, 0.012, i ? 0.75 : 1.0, 0.058)], g.sfx);
      }
    } },
    { name: 'soft thump + air', gain: 0.82, fn(g, t, k) {
      const c = g.ctx, o = tone(c, 'sine', 185 * k, t, 0.14);
      o.frequency.exponentialRampToValueAtTime(82 * k, t + 0.09);
      chainOut([o, envG(c, t, 0.004, 0.7, 0.13, true)], g.sfx);
      chainOut([noise(c, t, 0.17), filt(c, 'highpass', 2600 * k, 0.6), filt(c, 'lowpass', 6000, 0.5), envG(c, t, 0.03, 0.13, 0.15, true)], g.sfx);
    } },
    { name: 'woody tap', gain: 1.2, fn(g, t, k) {
      const c = g.ctx;
      chainOut([tone(c, 'sine', 930 * k, t, 0.09), envG(c, t, 0.0012, 0.42, 0.09, true)], g.sfx);
      chainOut([tone(c, 'sine', 2380 * k, t, 0.035), envG(c, t, 0.0012, 0.1, 0.035, true)], g.sfx);
      chainOut([noise(c, t, 0.03), filt(c, 'bandpass', 1750 * k, 3), envG(c, t, 0.001, 1.2, 0.022, true)], g.sfx);
    } },
    { name: 'silky slide', gain: 1.15, fn(g, t, k) {
      const c = g.ctx, lp = filt(c, 'lowpass', 500 * k, 0.8);
      lp.frequency.setValueAtTime(500 * k, t); lp.frequency.exponentialRampToValueAtTime(2500 * k, t + 0.1); lp.frequency.exponentialRampToValueAtTime(900 * k, t + 0.17);
      const e = c.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.3, t + 0.055); e.gain.setTargetAtTime(0, t + 0.085, 0.024); e.gain.setValueAtTime(0, t + 0.19);
      chainOut([noise(c, t, 0.2), lp, filt(c, 'highpass', 320, 0.6), e], g.sfx);
    } },
    { name: 'paper fwip', gain: 1.1, fn(g, t, k) {
      const c = g.ctx, bp = filt(c, 'bandpass', 3500 * k, 1.3);
      bp.frequency.setValueAtTime(3500 * k, t); bp.frequency.exponentialRampToValueAtTime(1100 * k, t + 0.07);
      chainOut([noise(c, t, 0.11), bp, filt(c, 'lowpass', 5500, 0.5), envG(c, t, 0.005, 1.3, 0.09)], g.sfx);
      const o = tone(c, 'sine', 780 * k, t, 0.08); o.frequency.exponentialRampToValueAtTime(520 * k, t + 0.065);
      chainOut([o, envG(c, t, 0.004, 0.14, 0.075, true)], g.sfx);
    } },
  ];
  function bellNote(g, inst, m, t, vel, pan, send) {
    const c = g.ctx, s = c.createBufferSource(); s.buffer = getBuf(c, inst, m);
    const gn = gainNode(c, vel), p = panNode(c, pan, g.sfx);
    s.connect(gn); gn.connect(p);
    let sg = null;
    if (send) { sg = gainNode(c, send, g.sfxSend); gn.connect(sg); }
    live.sfx++;
    s.onended = () => { live.sfx--; for (const n of [s, gn, p, sg]) if (n) try { n.disconnect(); } catch (e) { /* ignore */ } };
    s.start(t);
  }
  const CHIMES = [[0, 7, 12], [4, 7, 12], [7, 12, 16], [0, 4, 9], [7, 11, 14], [4, 9, 12]];
  let lastChime = -1;
  const SFX = {
    match(g, t, key) {
      let base = 72 + key; if (base > 76) base -= 12;
      let i = Math.floor(Math.random() * CHIMES.length); if (i === lastChime) i = (i + 1) % CHIMES.length; lastChime = i;
      CHIMES[i].forEach((iv, j) => bellNote(g, 'bell', base + iv, t + j * 0.068, 0.27 - j * 0.025, (j - 1) * 0.25, 0.5));
      bellNote(g, 'celesta', base + CHIMES[i][2] + 12, t + 0.19, 0.06, 0.3, 0.6);
      duck(g, t, 0.35);
    },
    mismatch(g, t, key) {
      const c = g.ctx; let base = 60 + key; if (base > 64) base -= 12;
      [[base + 7, 0], [base + 2, 0.13]].forEach(([m, dt]) => {
        const ti = t + dt, f = mtof(m), o1 = tone(c, 'sine', f, ti, 0.24), o2 = tone(c, 'triangle', f, ti, 0.24);
        o1.frequency.setValueAtTime(f, ti + 0.03); o1.frequency.exponentialRampToValueAtTime(f * 0.975, ti + 0.2);
        o2.frequency.setValueAtTime(f, ti + 0.03); o2.frequency.exponentialRampToValueAtTime(f * 0.975, ti + 0.2);
        const e = envG(c, ti, 0.016, dt ? 0.18 : 0.2, 0.24, true), mix = gainNode(c, 0.35);
        o2.connect(mix); mix.connect(e);
        chainOut([o1, e, filt(c, 'lowpass', 1100, 0.6)], g.sfx);
        live.sfx++;
        o2.onended = () => { live.sfx--; try { o2.disconnect(); mix.disconnect(); } catch (err) { /* ignore */ } };
      });
    },
    win(g, t, key) {
      const base = 60 + key - (key > 6 ? 12 : 0);
      [0, 4, 7, 12, 16, 19, 24].forEach((iv, j) => bellNote(g, 'bell', base + iv, t + j * 0.075, 0.2 + j * 0.008, -0.45 + j * 0.15, 0.45));
      [12, 16, 19, 24].forEach((iv, j) => bellNote(g, 'celesta', base + iv, t + 0.6 + j * 0.012, 0.12, (j - 1.5) * 0.3, 0.6));
      bellNote(g, 'softbass', base - 12, t + 0.6, 0.3, 0, 0.1);
      [28, 31, 36, 31, 28].forEach((iv, j) => bellNote(g, 'celesta', base + iv, t + 0.82 + j * 0.11, 0.07 - j * 0.008, 0.6 - j * 0.3, 0.9));
      duck(g, t, 1.2);
    },
    ui(g, t, kind) {
      const c = g.ctx, blip = (f, dt, v, end, type) => chainOut([tone(c, type || 'sine', f, t + dt, end), envG(c, t + dt, 0.002, v, end, true)], g.sfx);
      if (kind === 'move') { blip(1480, 0, 0.19, 0.045); blip(740, 0, 0.13, 0.04, 'triangle'); }
      else if (kind === 'select') { blip(880, 0, 0.16, 0.07, 'triangle'); blip(1320, 0.055, 0.145, 0.09, 'triangle'); }
      else if (kind === 'back') { blip(1180, 0, 0.145, 0.06, 'triangle'); blip(790, 0.05, 0.145, 0.09, 'triangle'); }
      else { chainOut([noise(c, t, 0.04), filt(c, 'bandpass', 2000, 4), envG(c, t, 0.001, 1.45, 0.035, true)], g.sfx); blip(1040, 0.012, 0.175, 0.05); }
    },
  };

  /* ------------------------------------------------------------------ 7. public API */
  let ctx = null, G = null, musicV = 0.5, sfxV = 0.8, musicOn = true, wantPlay = false, wantIdx = -1;
  let cur = null, curIdx = -1, timer = 0, resumeOnShow = false, resumeReq = -1e9, lastFlip = -1, order = [], orderPos = 0;
  const fading = [];
  const LOOKAHEAD = 0.3;      // s of music scheduled ahead (survives ~250 ms main-thread stalls on phones)
  const XF_LEAD = 2.5;        // auto-advance: the outgoing track fades over its last ~2.5 s, the next one enters on its phrase boundary
  const nowMs = () => (window.performance ? performance.now() : Date.now());
  function ensure() {
    if (ctx) return ctx.state !== 'closed';
    if (!AC) return false;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { ctx = null; return false; } }
    G = makeGraph(ctx, ctx.destination, musicV, sfxV);
    return true;
  }
  /* sfx only when the context runs (or a resume was just requested by a gesture) - nothing piles up while suspended */
  const canPlay = () => ctx && G && (ctx.state === 'running' || (ctx.state !== 'closed' && !document.hidden && nowMs() - resumeReq < 1000));
  const keyNow = () => (curIdx >= 0 ? TRACKS[curIdx].key : 0);
  function startTimer() { if (!timer && !document.hidden) { timer = setInterval(tick, 25); tick(); } }
  function stopTimer() { if (timer) { clearInterval(timer); timer = 0; } }
  function tick() {
    if (!ctx) return;
    const now = ctx.currentTime, until = now + LOOKAHEAD;
    if (cur) {
      cur.schedule(until);
      if (!cur.warm) cur.collect();
      const w0 = nowMs();     // pre-render the rest of the track's notes a few ms per tick, so later bars never stall
      while (cur.warm.length && nowMs() - w0 < 3) { const n = cur.warm.shift(); getBuf(ctx, n[0], n[1]); }
      if (musicOn && now >= cur.switchAt - XF_LEAD) startTrack(nextIndex(), cur.switchAt);
    }
    for (let i = fading.length - 1; i >= 0; i--) {
      const p = fading[i];
      p.schedule(until);
      if (now > p.endTime + 0.5) { p.free(); fading.splice(i, 1); }
    }
    if (!cur && !fading.length) stopTimer();
  }
  /* shuffled order without repeats; a new round never starts with the track that is playing, and next() never
     "advances" to the track that is already playing (possible after an explicit play(i)) */
  function nextIndex() {
    for (let guard = 0; guard < 4; guard++) {
      if (orderPos >= order.length) {
        const a = TRACKS.map((t, i) => i);
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const x = a[i]; a[i] = a[j]; a[j] = x; }
        if (a[0] === curIdx && a.length > 1) { const x = a[0]; a[0] = a[1]; a[1] = x; }
        order = a; orderPos = 0;
      }
      const i = order[orderPos++];
      if (i !== curIdx || TRACKS.length < 2) return i;
    }
    return (curIdx + 1) % TRACKS.length;
  }
  function retire(p, fadeDur) {
    const now = ctx.currentTime;
    p.fade(0, now, fadeDur);
    p.kill(now + fadeDur + 0.15);
    fading.push(p);
  }
  /* switch to track i: immediately (crossfade ~2.5 s), or at time `at` (auto-advance on a phrase boundary) */
  function startTrack(i, at) {
    const now = ctx.currentTime, fresh = !cur, timed = at > now + 0.1;
    const t0 = timed ? at : now + 0.08;
    if (cur) retire(cur, timed ? t0 - now + 0.5 : 2.6);
    cur = new Player(G, TRACKS[i], t0, 0);
    if (timed) cur.fade(1, t0 - 0.3, 1.6); else cur.fade(1, t0, fresh ? 1.0 : 2.2);
    curIdx = i;
    wantIdx = -1;
    startTimer();
    // tell the UI when the new track is actually heard (auto-advance enters ~2.5 s after it is scheduled)
    const p = cur, notify = () => {
      if (cur !== p || typeof A.music.onchange !== 'function') return;
      try { A.music.onchange(i); } catch (e) { console.error('[FlipMatch] music.onchange', e); }
    };
    if (timed) setTimeout(notify, Math.max(0, (t0 - now - 0.2) * 1000)); else notify();
  }
  function stopMusic(fadeDur) {
    if (cur && ctx) retire(cur, fadeDur);
    cur = null; curIdx = -1;
  }
  function resume() {
    resumeReq = nowMs();
    try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ }
    // iOS: starting a (silent) buffer inside the gesture is what really opens the output
    try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.onended = () => { try { s.disconnect(); } catch (e) { /* ignore */ } }; s.start(0); } catch (e) { /* ignore */ }
  }
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) {
      stopTimer();
      if (ctx.state === 'running') { resumeOnShow = true; try { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ } }
    } else {
      if (resumeOnShow) { resumeOnShow = false; try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ } }
      if (cur || fading.length) startTimer();
    }
  });
  /* Safety net: browsers only let audio start from "activation" events. A touch pointerdown (where the game calls
     unlock()) is not one - pointerup / touchend / click are - so the first tap on a phone would otherwise stay silent. */
  ['pointerup', 'touchend', 'click', 'mousedown', 'keydown'].forEach((type) => {
    window.addEventListener(type, () => { try { A.unlock(); } catch (e) { /* ignore */ } }, { capture: true, passive: true });
  });

  const A = FM.audio = {
    unlock() {
      if (!ensure()) return;
      if (ctx.state !== 'running' && !document.hidden) resume();
      if (wantPlay && musicOn && !cur) startTrack(wantIdx >= 0 ? wantIdx : nextIndex());
    },
    flip() {
      if (!canPlay()) return;
      let i = Math.floor(Math.random() * (FLIPS.length - 1));
      if (i >= lastFlip && lastFlip >= 0) i++;       // never the same variant twice in a row
      lastFlip = i;
      playFlip(i, true);
    },
    match() { if (canPlay()) SFX.match(G, ctx.currentTime + 0.005, keyNow()); },
    mismatch() { if (canPlay()) SFX.mismatch(G, ctx.currentTime + 0.005, keyNow()); },
    win() { if (canPlay()) SFX.win(G, ctx.currentTime + 0.01, keyNow()); },
    ui(kind) { if (canPlay()) SFX.ui(G, ctx.currentTime + 0.003, kind); },
    setSfxVolume(v) {
      sfxV = clamp(+v || 0, 0, 1);
      if (G) { setParam(G.sfx.gain, volCurve(sfxV), ctx.currentTime); setParam(G.sfxWetVol.gain, volCurve(sfxV), ctx.currentTime); }
    },
    music: {
      tracks: TRACKS.map((t) => ({ id: t.id, name: t.name })),
      onchange: null,
      get current() { return curIdx; },
      play(i) {
        wantPlay = true;
        const explicit = typeof i === 'number' && i >= 0 && i < TRACKS.length;
        if (explicit) wantIdx = i | 0;
        if (!musicOn || !ctx || ctx.state === 'closed') return;   // remembered: starts on unlock() / setEnabled(true)
        if (explicit) { if (!cur || (i | 0) !== curIdx) startTrack(i | 0); } else if (!cur) startTrack(nextIndex());
      },
      stop() { wantPlay = false; wantIdx = -1; stopMusic(0.8); },
      next() { if (!musicOn) return; wantPlay = true; wantIdx = -1; if (ctx && ctx.state !== 'closed') startTrack(nextIndex()); },
      setVolume(v) {
        musicV = clamp(+v || 0, 0, 1);
        if (G) { setParam(G.musicVol.gain, volCurve(musicV), ctx.currentTime); setParam(G.musicWetVol.gain, volCurve(musicV), ctx.currentTime); }
      },
      setEnabled(b) {
        musicOn = !!b;
        if (!musicOn) { stopMusic(0.6); wantIdx = -1; } else if (wantPlay && ctx && ctx.state !== 'closed' && !cur) startTrack(wantIdx >= 0 ? wantIdx : nextIndex());
      },
    },
  };
  /* variant i through its loudness trim, with +-1 dB velocity and +-4 % pitch/filter variation (`vary`) */
  function playFlip(i, vary) {
    const t = ctx.currentTime + 0.005, og = G.flipOut[i], f = FLIPS[i];
    try { og.gain.cancelScheduledValues(t); og.gain.setValueAtTime(f.gain * (vary ? 0.89 + Math.random() * 0.23 : 1), t); } catch (e) { /* ignore */ }
    f.fn({ ctx, sfx: og }, t, vary ? 1 + (Math.random() * 2 - 1) * 0.04 : 1);
  }

  /* ------------------------------------------------------------------ debug hooks (dev page tools/audio-test.html) */
  const noteName = (m) => NN[m % 12] + (Math.floor(m / 12) - 1);
  function fftMag(x) {               // radix-2 magnitude spectrum of x (length power of two)
    const n = x.length, re = Float64Array.from(x), im = new Float64Array(n);
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; } }
    for (let len = 2; len <= n; len <<= 1) {
      const a = -TAU / len, wr = Math.cos(a), wi = Math.sin(a);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let j = 0; j < len / 2; j++) {
          const ur = re[i + j], ui = im[i + j], vr = re[i + j + len / 2] * cr - im[i + j + len / 2] * ci, vi = re[i + j + len / 2] * ci + im[i + j + len / 2] * cr;
          re[i + j] = ur + vr; im[i + j] = ui + vi; re[i + j + len / 2] = ur - vr; im[i + j + len / 2] = ui - vi;
          const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
        }
      }
    }
    const m = new Float64Array(n / 2); for (let i = 0; i < n / 2; i++) m[i] = Math.hypot(re[i], im[i]);
    return m;
  }
  const db = (v) => Math.round(20 * Math.log10(Math.max(v, 1e-9)) * 10) / 10;
  function analyse(buf, sfx) {
    const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, n = L.length, sr = buf.sampleRate;
    let peak = 0, sum = 0, first = -1, last = -1, win = 0, maxWin = 0, dcL = 0, dcR = 0, bad = 0, firstBad = -1;
    for (let i = 0; i < n; i++) if (!Number.isFinite(L[i]) || !Number.isFinite(R[i])) { bad++; if (firstBad < 0) firstBad = i; L[i] = 0; R[i] = 0; }
    const W = sr;                                  // loudest 1 s window
    for (let i = 0; i < n; i++) {
      const a = Math.max(Math.abs(L[i]), Math.abs(R[i])), e = (L[i] * L[i] + R[i] * R[i]) / 2;
      if (a > peak) peak = a;
      if (a > 0.001) { if (first < 0) first = i; last = i; }
      dcL += L[i]; dcR += R[i];
      sum += e; win += e; if (i >= W) win -= (L[i - W] * L[i - W] + R[i - W] * R[i - W]) / 2;
      if (i >= W - 1 && win > maxWin) maxWin = win;
    }
    const out = { peak: Math.round(peak * 1000) / 1000, peakDb: db(peak), rmsDb: db(Math.sqrt(sum / n)), loudest1sDb: db(Math.sqrt(maxWin / W)) };
    out.dc = Math.round(Math.max(Math.abs(dcL), Math.abs(dcR)) / n * 1e6) / 1e6;     // mean sample value (should be ~0)
    out.nonFinite = bad; if (bad) out.firstNonFiniteSec = Math.round(firstBad / sr * 1000) / 1000;   // must be 0
    let clicks = 0;                              // sample-to-sample jumps far larger than soft music produces
    for (let i = 1; i < n; i++) if (Math.abs(L[i] - L[i - 1]) > 0.15 || Math.abs(R[i] - R[i - 1]) > 0.15) clicks++;
    out.clicks = clicks;
    if (!sfx) {
      // silence gaps: longest run of 50 ms blocks quieter than -50 dBFS RMS (after a 0.3 s pre-roll), and the quietest block
      const B = Math.floor(sr * 0.05), thr = Math.pow(10, -50 / 20);
      let run = 0, maxRun = 0, minBlk = 1;
      for (let st = Math.floor(sr * 0.3); st + B <= n; st += B) {
        let e = 0; for (let i = st; i < st + B; i++) e += (L[i] * L[i] + R[i] * R[i]) / 2;
        const r = Math.sqrt(e / B); if (r < minBlk) minBlk = r;
        if (r < thr) { run++; if (run > maxRun) maxRun = run; } else run = 0;
      }
      out.gapMs = maxRun * 50; out.quietest50msDb = db(minBlk);
      // average spectrum: centroid and share of energy above 5 kHz (harshness check)
      const N = 8192, acc = new Float64Array(N / 2), x = new Float32Array(N);
      for (let st = sr; st + N < n; st += Math.floor(sr / 2)) {
        for (let i = 0; i < N; i++) x[i] = (L[st + i] + R[st + i]) * 0.5 * (0.5 - 0.5 * Math.cos(TAU * i / N));
        const m = fftMag(x); for (let i = 0; i < N / 2; i++) acc[i] += m[i] * m[i];
      }
      let num = 0, den = 0, hi = 0;
      for (let i = 1; i < N / 2; i++) { const fq = i * sr / N; num += fq * acc[i]; den += acc[i]; if (fq > 5000) hi += acc[i]; }
      out.centroidHz = Math.round(num / den); out.above5kPct = Math.round(hi / den * 1000) / 10;
    }
    if (sfx && first >= 0) {
      let s2 = 0, zc = 0, pk = 0, pkAt = 0;
      const mono = new Float32Array(last - first + 1);
      for (let i = first; i <= last; i++) {
        const v = (L[i] + R[i]) / 2; mono[i - first] = v; s2 += v * v;
        if (i > first && (v >= 0) !== (mono[i - first - 1] >= 0)) zc++;
        if (Math.abs(v) > pk) { pk = Math.abs(v); pkAt = i - first; }
      }
      let N = 1; while (N < mono.length && N < 32768) N <<= 1;
      const x = new Float32Array(N); for (let i = 0; i < Math.min(N, mono.length); i++) x[i] = mono[i] * (0.5 - 0.5 * Math.cos(TAU * i / Math.min(N, mono.length)));
      const mag = fftMag(x); let num = 0, den = 0;
      for (let i = 1; i < mag.length; i++) { num += i * sr / N * mag[i]; den += mag[i]; }
      out.rmsDb = db(Math.sqrt(s2 / mono.length));
      out.durationMs = Math.round((last - first) / sr * 1000);
      out.peakAtMs = Math.round(pkAt / sr * 1000);
      out.centroidHz = Math.round(num / den);
      out.zcrPerSec = Math.round(zc / ((last - first + 1) / sr));
    }
    return out;
  }
  function offline(seconds, sr) {
    if (!OAC) throw new Error('no OfflineAudioContext');
    return new OAC(2, Math.ceil(seconds * sr), sr);
  }
  const render = (oc) => new Promise((res, rej) => { const p = oc.startRendering(); if (p && p.then) p.then(res, rej); else oc.oncomplete = (e) => res(e.renderedBuffer); });
  A._debug = {
    tracks: TRACKS,
    flips: FLIPS.map((f) => f.name),
    /* composition checks on paper: bar sums; non-chord melody notes on strong beats (1 and 3 in 4/4, 1 in 3/4) or held
       >= 1.5 beats, unless they are short passing/neighbour tones (step in, step out); "avoid notes" (held >= 3/4 beat a
       semitone above a chord tone, a b9 rub); leaps wider than a major 6th other than a plain octave */
    validate() {
      const out = [];
      for (const tr of TRACKS) {
        tr._bars = null; const bars = compile(tr);
        for (const e of tr._errs) out.push(tr.id + ': ' + e);
        const notes = [];
        bars.forEach((bar) => bar.mel.forEach((n) => notes.push({ n, bar, seg: bar.chords.find((s) => n.b >= s.b - 1e-6 && n.b < s.b + s.d - 1e-6) })));
        notes.forEach((x, k) => {
          const { n, bar, seg } = x, pc = n.m % 12, c = seg.c;
          const prev = notes[(k - 1 + notes.length) % notes.length].n.m, next = notes[(k + 1) % notes.length].n.m;   // the form loops
          const where = tr.id + ' ' + bar.s + ' bar ' + (bar.sb + 1) + ' beat ' + (n.b + 1) + ': ' + noteName(n.m) + ' over ' + c.sym;
          const chordTone = c.pcs.indexOf(pc) >= 0 || c.bass === pc;
          const strong = Math.abs(n.b % (tr.meter === 3 ? 3 : 2)) < 1e-6 || n.d >= 1.5;
          const stepwise = Math.abs(n.m - prev) <= 2 && Math.abs(next - n.m) <= 2 && n.d <= 1;
          if (!chordTone && strong && !stepwise) out.push(where + (n.d >= 1.5 ? ' (long)' : ''));
          if (!chordTone && n.d >= 0.75 && c.pcs.some((q) => (pc - q + 12) % 12 === 1)) out.push(where + ' (avoid note: b9 against a chord tone)');
          const leap = Math.abs(n.m - prev);
          if (leap > 9 && leap !== 12) out.push(tr.id + ' ' + bar.s + ' bar ' + (bar.sb + 1) + ': leap ' + noteName(prev) + ' -> ' + noteName(n.m));
        });
      }
      return out;
    },
    /* form facts per track: key, tempo, meter, loop length, how long it plays before auto-advancing, melody range */
    forms() {
      return TRACKS.map((tr) => {
        const bars = compile(tr), barDur = tr.meter * 60 / tr.bpm, nb = Math.min(Math.ceil(150 / barDur / 8) * 8, Math.floor(200 / barDur));
        let lo = 999, hi = 0; bars.forEach((b) => b.mel.forEach((n) => { lo = Math.min(lo, n.m); hi = Math.max(hi, n.m); }));
        const secs = {}; tr.form.forEach((f) => (secs[f] = tr.sec[f].ch.length));
        return { track: tr.name, key: NN[tr.key], bpm: tr.bpm, meter: tr.meter + '/4', form: tr.form.join(' '), sectionBars: secs, loopBars: bars.length,
          loopSec: Math.round(bars.length * barDur * 10) / 10, playsSec: Math.round(nb * barDur), melody: noteName(lo) + '-' + noteName(hi) };
      });
    },
    /* render `seconds` of track i offline, optionally starting at bar `fromBar` of the form (use loopBars-3 to hear the loop seam) */
    /* opts: { sfxVol, sfx: [[name, timeSec, variant], ...] } overlays sound effects on the music (headroom checks) */
    async renderTrack(i, seconds, vol, fromBar, opts) {
      seconds = seconds || 20; opts = opts || {};
      const oc = offline(seconds, 44100), g = makeGraph(oc, oc.destination, vol === undefined ? 0.5 : vol, opts.sfxVol === undefined ? 0.8 : opts.sfxVol);
      const t0 = nowMs(), p = new Player(g, TRACKS[i], 0.05, 1);
      if (fromBar) p.barIdx = fromBar | 0;
      p.schedule(seconds);
      for (const [name, t, v] of opts.sfx || []) {
        if (name === 'flip') FLIPS[v || 0].fn({ ctx: oc, sfx: g.flipOut[v || 0] }, t, 1); else if (name === 'ui') SFX.ui(g, t, v || 'move'); else SFX[name](g, t, TRACKS[i].key);
      }
      const genMs = Math.round(nowMs() - t0), buf = await render(oc), r = analyse(buf, false);
      r.track = TRACKS[i].name; if (fromBar) r.fromBar = fromBar | 0; if (vol !== undefined) r.vol = vol;
      r.genMs = genMs; r.renderMs = Math.round(nowMs() - t0); r.cachedNotes = bufCache.size;
      return r;
    },
    /* name: 'flip' (variant 0..6) | 'match' | 'mismatch' | 'win' | 'ui' (variant = kind) */
    async renderSfx(name, variant, key, sfxVol) {
      const oc = offline(name === 'win' ? 2.6 : 1.2, 44100), g = makeGraph(oc, oc.destination, 0.5, sfxVol === undefined ? 0.8 : sfxVol), t = 0.02;
      if (name === 'flip') FLIPS[variant || 0].fn({ ctx: oc, sfx: g.flipOut[variant || 0] }, t, 1);
      else if (name === 'ui') SFX.ui(g, t, variant || 'move'); else SFX[name](g, t, key || 0);
      const r = analyse(await render(oc), true);
      r.sfx = name + (variant !== undefined ? ':' + (name === 'flip' ? FLIPS[variant].name : variant) : '');
      return r;
    },
    noteCounts() {                     // distinct pre-rendered notes per track and their memory (MB, 24 kHz float mono)
      const oc = offline(1, 44100), g = makeGraph(oc, oc.destination, 0.5, 0.8);
      return TRACKS.map((tr) => {
        const p = new Player(g, tr, 0, 0); p.collect();
        let bytes = 0; for (const [inst, m] of p.warm) bytes += INST[inst](m).length * 4;
        return { track: tr.name, notes: p.warm.length, mb: Math.round(bytes / 1e5) / 10 };
      });
    },
    setTrackSeconds(sec) { switchOverride = +sec || 0; },
    /* every pitched instrument over its whole usable range (and every percussion variant): non-finite samples, peak, DC */
    checkInstruments(lo, hi) {
      const res = {};
      for (const k of Object.keys(INST)) {
        const perc = ['shaker', 'hat', 'rim', 'kick'].indexOf(k) >= 0, keys = [];
        if (perc) keys.push(0, 1, 2, 3); else for (let m = lo || 26; m <= (hi || 100); m++) keys.push(m);
        let bad = 0, badKeys = [], pk = 0, dc = 0;
        for (const m of keys) {
          const x = INST[k](m); let b = 0, s = 0;
          for (let i = 0; i < x.length; i++) { if (!Number.isFinite(x[i])) b++; else { s += x[i]; if (Math.abs(x[i]) > pk) pk = Math.abs(x[i]); } }
          if (b) { bad += b; badKeys.push(m); }
          dc = Math.max(dc, Math.abs(s / x.length));
        }
        res[k] = { notes: keys.length, nonFinite: bad, badKeys: badKeys.slice(0, 8), peak: Math.round(pk * 1000) / 1000, maxDc: Math.round(dc * 1e5) / 1e5 };
      }
      return res;
    },
    bench() {                          // ms to pre-render one mid-range note of every instrument
      const r = {};
      for (const k of Object.keys(INST)) { const t0 = nowMs(); for (let j = 0; j < 4; j++) INST[k](['shaker', 'hat', 'rim', 'kick'].indexOf(k) >= 0 ? j % 2 : 60 + j); r[k] = Math.round((nowMs() - t0) / 4 * 10) / 10; }
      return r;
    },
    playFlip(i) { if (canPlay()) playFlip(i, true); },
    stats() {
      let fv = 0; for (const p of fading) fv += p.voices.size;
      return {
        state: ctx ? ctx.state : 'none', time: ctx ? Math.round(ctx.currentTime * 100) / 100 : 0, current: curIdx,
        voices: cur ? cur.voices.size : 0, fadingVoices: fv, queued: cur ? cur.queue.length : 0, fading: fading.length, liveSfx: live.sfx,
        dropped: cur ? cur.dropped || 0 : 0, warmLeft: cur && cur.warm ? cur.warm.length : -1, cachedNotes: bufCache.size, timer: !!timer, musicOn, wantPlay,
        musicVol: musicV, sfxVol: sfxV,
      };
    },
    get ctx() { return ctx; },
  };
})();
