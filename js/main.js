/* FlipMatch - boot: felt texture, module init, global gesture guards. */
window.FM = window.FM || {};
(function () {
  'use strict';

  /* soft felt fibre noise, generated once into a small tile (data URL: no network) */
  function feltNoise() {
    try {
      const n = 180, c = document.createElement('canvas');
      c.width = c.height = n;
      const g = c.getContext('2d'); if (!g) return;
      const img = g.createImageData(n, n), d = img.data;
      let s = 1234567;
      const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      for (let i = 0; i < n * n; i++) {
        const v = 128 + (r() - 0.5) * 120;
        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 70;
      }
      g.putImageData(img, 0, 0);
      // a few short fibres
      g.globalAlpha = 0.07; g.lineWidth = 1;
      for (let k = 0; k < 260; k++) {
        const x = r() * n, y = r() * n, a = r() * Math.PI, l = 3 + r() * 7;
        g.strokeStyle = r() < 0.5 ? '#ffffff' : '#000000';
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      }
      document.documentElement.style.setProperty('--noise', 'url(' + c.toDataURL('image/png') + ')');
    } catch (e) { /* purely decorative */ }
  }

  function guards() {
    // no pinch-zoom / double-tap zoom / long-press menus on the table (iOS Safari ignores user-scalable=no)
    ['gesturestart', 'gesturechange', 'gestureend'].forEach((t) => document.addEventListener(t, (e) => e.preventDefault(), { passive: false }));
    // (double-tap zoom is off via touch-action: manipulation; never cancel touchend or quick taps lose their click)
    document.addEventListener('touchmove', (e) => {
      if (e.touches && e.touches.length > 1) { e.preventDefault(); return; }
      if (!(e.target.closest && e.target.closest('.setupScroll, .howScroll, .dialog, input'))) e.preventDefault();
    }, { passive: false });
    document.addEventListener('contextmenu', (e) => { if (!(e.target.closest && e.target.closest('input'))) e.preventDefault(); });
    document.addEventListener('selectstart', (e) => e.preventDefault());
  }

  function boot() {
    const t0 = performance.now();
    guards();
    FM.input.init();
    FM.ui.init();
    const t1 = performance.now();
    FM.game.init();
    FM.input.onAction = FM.ui.onAction;
    FM.ui.show('title');
    const nd = FM.ui.decks.length, nb = FM.util.art.backs().length, na = FM.audio ? 'yes' : 'no';
    console.log('[FlipMatch] ready in ' + Math.round(performance.now() - t0) + ' ms (ui ' + Math.round(t1 - t0) + ' ms): ' + nd + ' decks, ' + nb + ' backs, audio ' + na);
    setTimeout(feltNoise, 30);    // decorative texture after the first paint
  }

  FM.main = { boot };
})();
