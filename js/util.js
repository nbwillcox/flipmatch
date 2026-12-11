/* FlipMatch - shared helpers: seeded rng, shuffle, clamp, storage, audio facade, art (blob URL) cache. */
window.FM = window.FM || {};
(function () {
  'use strict';

  /* ---------- numbers ---------- */
  /** mulberry32: small fast seeded PRNG. rng() with no seed = random seed. Returns () => [0, 1). */
  function rng(seed) {
    let a = (seed === undefined || seed === null ? Math.floor(Math.random() * 4294967296) : seed) >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** In-place Fisher-Yates shuffle. */
  function shuffle(arr, r) {
    r = r || Math.random;
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = (arr, r) => arr[Math.floor((r || Math.random)() * arr.length)];
  function fmtTime(ms) {
    const s = Math.max(0, Math.floor((ms || 0) / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(sec).padStart(2, '0');
  }

  /* ---------- storage (prefixed, private-mode safe) ---------- */
  const PREFIX = 'flipmatch.';
  const memory = {};
  const store = {
    get(key, def) {
      try {
        const s = localStorage.getItem(PREFIX + key);
        if (s === null || s === undefined) return key in memory ? memory[key] : def;
        return JSON.parse(s);
      } catch (e) { return key in memory ? memory[key] : def; }
    },
    set(key, val) {
      memory[key] = val;
      try { localStorage.setItem(PREFIX + key, JSON.stringify(val)); } catch (e) { /* private mode / quota */ }
    },
  };

  /* ---------- audio facade: FM.audio may be missing or broken ---------- */
  const NOOP = function () {};
  const MUSIC_STUB = { tracks: [], current: -1, play: NOOP, stop: NOOP, next: NOOP, setVolume: NOOP, setEnabled: NOOP };
  const AUDIO_STUB = { unlock: NOOP, flip: NOOP, match: NOOP, mismatch: NOOP, win: NOOP, ui: NOOP, setSfxVolume: NOOP, music: MUSIC_STUB };
  const warned = {};
  function warnOnce(tag, e) { if (warned[tag]) return; warned[tag] = 1; console.warn('[FlipMatch] audio problem (' + tag + '):', e && e.message ? e.message : e); }
  function audio() { const a = window.FM.audio; return a && typeof a === 'object' ? a : AUDIO_STUB; }
  function music() { const m = audio().music; return m && typeof m === 'object' ? m : MUSIC_STUB; }
  /** Call FM.audio[name](arg) safely. */
  function sfx(name, arg) {
    try { const a = audio(); if (typeof a[name] === 'function') a[name](arg); } catch (e) { warnOnce(name, e); }
  }
  /** Call FM.audio.music[name](arg) safely; returns the result. */
  function mus(name, arg) {
    try { const m = music(); if (typeof m[name] === 'function') return arguments.length > 1 ? m[name](arg) : m[name](); } catch (e) { warnOnce('music.' + name, e); }
    return undefined;
  }
  function tracks() { try { const t = music().tracks; return Array.isArray(t) ? t : []; } catch (e) { return []; } }
  function trackName(i) { const t = tracks()[i]; return t && t.name ? String(t.name) : ''; }

  /* ---------- art: blob-URL cache for SVG faces and backs ---------- */
  function svgUrl(svg) {
    try { return URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); } catch (e) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
  }
  const faceCache = new Map();   // deckId -> Map(key -> url)
  const pinned = new Set();      // 'deck|key' entries used by menus (never revoked)
  const backCache = [];
  const art = {
    faceUrl(deckId, face) {
      let m = faceCache.get(deckId);
      if (!m) faceCache.set(deckId, (m = new Map()));
      let u = m.get(face.key);
      if (!u) { u = svgUrl(face.svg); m.set(face.key, u); }
      return u;
    },
    pin(deckId, key) { pinned.add(deckId + '|' + key); },
    /** Revoke every cached face URL that is not pinned and not from keepDeckId. */
    releaseExcept(keepDeckId) {
      faceCache.forEach((m, d) => {
        if (d === keepDeckId) return;
        m.forEach((u, k) => {
          if (pinned.has(d + '|' + k)) return;
          if (u.startsWith('blob:')) { try { URL.revokeObjectURL(u); } catch (e) { /* ignore */ } }
          m.delete(k);
        });
      });
    },
    backs() { const b = window.FM.backs; return Array.isArray(b) ? b.filter((x) => x && typeof x.svg === 'string') : []; },
    backUrl(i) {
      const b = art.backs()[i];
      if (!b) return '';
      if (!backCache[i]) backCache[i] = svgUrl(b.svg);
      return backCache[i];
    },
    /** DOM node for a face: <img> for svg faces, <span class="emoji"> for emoji faces. */
    faceNode(deck, face) {
      if (face && face.svg) {
        const im = document.createElement('img');
        im.className = 'art' + (deck && deck.fullBleed ? ' full' : '');
        im.alt = ''; im.draggable = false; im.decoding = 'async';
        im.src = art.faceUrl(deck.id, face);
        return im;
      }
      const s = document.createElement('span');
      s.className = 'emoji';
      s.textContent = face && face.emoji ? face.emoji : '?';
      return s;
    },
    /** DOM node for a back: <img> from FM.backs[i], or null (caller uses the CSS fallback). */
    backNode(i) {
      const u = art.backUrl(i);
      if (!u) return null;
      const im = document.createElement('img');
      im.alt = ''; im.draggable = false; im.decoding = 'async'; im.src = u;
      return im;
    },
  };

  const reducedMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  FM.util = { rng, shuffle, clamp, pick, fmtTime, store, audio, music, sfx, mus, tracks, trackName, art, svgUrl, reducedMotion };
})();
