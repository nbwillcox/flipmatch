# FlipMatch — build contract

A traditional card-matching (concentration / memory) game. Plain HTML5 + CSS + classic `<script>` files, **no build step, no dependencies, no network requests, no external fonts or images**. Everything (art, music, sound) is generated in code and 100% original.

- Repo: https://github.com/nbwillcox/flipmatch (GitHub Pages from `main`, root) → https://nbwillcox.github.io/flipmatch/
- Also runs inside **Nic's Arcade** (https://nbwillcox.github.io/arcades/) as the cabinet `flipmatch`, framed in a same-origin iframe, copied unmodified.
- Local dev server: `http://127.0.0.1:8155/` serves this folder (already running; do not start another on that port).
- Folder: `G:\Claude - Sprite Space Shooter\FlipMatch` (call it ROOT below).

## Gameplay rules (from the user — all mandatory)

1. Player picks one of **10 art decks** (the art on the card faces) before each game.
2. Player picks **how many cards on the table: 10 to 100** (even numbers only, step 2 — every card needs exactly one partner).
3. **Card backs are randomized** each game from **10 back styles** (setup also offers "Random" (default) or a specific back).
4. Flip two cards. **Match → both stay face up** for the rest of the game. **Mismatch → both flip back over right away** (after a very short peek so the player can see the second card: default 0.6 s after the flip-in finishes; flipping any other card during the peek cancels it and flips the pair back instantly). Settings offer Peek time: Quick 0.6 s (default) / Relaxed 1.2 s / Instant 0.3 s.
5. Goal: match every pair. Win screen shows time, moves (one move = one pair attempt), accuracy, star rating, and personal bests.
6. **Deal check (mandatory):** before any card is placed on the table, the dealt layout is validated: card count is even and equals the requested count, every face id appears **exactly twice**, all pairs use **distinct** faces (no two pairs share a face key), and the deck had enough faces. If validation fails the deal is redone (max 10 tries) and, if still failing, an error is shown instead of a broken board. Log `"[FlipMatch] deal check passed: N cards, N/2 pairs, every card has exactly one match"` and show a subtle toast like `✓ 25 pairs checked`.

## Controls (mandatory)

| Input | In game | In menus |
| --- | --- | --- |
| Keyboard | **WASD** or arrows move the highlight, **Space** or Enter flips, **Esc** or P pauses | WASD/arrows move, Space/Enter select, Esc back |
| Mouse | **Left click** a card flips it; hover moves the highlight | click |
| Touch | tap a card | tap |
| Controller (standard mapping) | D-pad / left stick move, **A (0)** flip, **Start (9)** pause, B (1) nothing in game | D-pad/stick move, A select, B back, Start = select/close |

- When the last input was **keyboard or controller**, a clearly visible animated **highlight ring** (a separate `#cursor` element that glides between cards) shows which card is selected. Hidden in mouse/touch mode, shown again on the next key/pad input.
- Poll `navigator.getGamepads()` every animation frame (the arcade swaps it out while its own menu is open, so never cache the pads array). Held directions auto-repeat (first repeat after ~350 ms, then every ~110 ms). Stick dead-zone 0.5.
- The **Backquote (`)** key is reserved by the arcade — never bind it.

## Arcade integration (mandatory)

- The title screen must be `#title` containing a `.menu` element whose children are `<button>`s. Include our own **Back to Arcade** button there with class `arcadeBack` (the arcade injects one into `#title .menu` unless a `.arcadeBack` exists).
- **Back to Arcade** must also be in the **pause menu** (Esc / P / Start / HUD pause button) and on the win screen.
- Back to Arcade action:
  ```js
  function backToArcade() {
    try { if (window.parent !== window && window.parent.ARCADE) { window.parent.ARCADE.exitGame(); return; } } catch (e) {}
    location.href = 'https://nbwillcox.github.io/arcades/';
  }
  ```
- When the window loses focus (`blur`) or the page is hidden during play → auto-pause (the arcade dispatches `blur` into the frame when its menu opens).
- `js/fs.js` (shared full-screen corner button, copied from the series, **do not edit** — the arcade patches it on import) is loaded last. It puts a 36×36 button at top-left (8 px inset + safe area). Keep the top-left **52×52 px** free of HUD content.

## Mobile

- Viewport meta with `viewport-fit=cover`, safe-area insets, `touch-action: manipulation`, no page scroll / rubber-band / text selection / double-tap zoom / long-press callouts on the board.
- Works in portrait and landscape, from 320×568 phones to 4K. Re-layout on `resize`, `orientationchange` and `visualViewport` resize.
- 100 cards must fit on a 375×667 portrait phone without scrolling (cards get small: ~32×43 px — fine).

## Files and ownership

```
index.html            core      (title, setup, game, pause, win, settings screens; script tags below)
css/style.css         core
js/util.js            core      FM.util (rng, shuffle, clamp, store)
js/board.js           core      FM.board (deal + validate + layout math, pure functions, node-testable)
js/input.js           core      FM.input (keyboard, mouse, touch, gamepad → actions; menu spatial focus)
js/ui.js              core      FM.ui (screens, menus, HUD, toasts)
js/game.js            core      FM.game (state machine, flip/match/mismatch, timer, stats, bests)
js/main.js            core      boot
js/decks/registry.js  (given)   FM.decks registry — do not change the API
js/decks/<id>.js      deck agents (10 files, one per deck)
js/backs.js           backs agent  FM.backs (10 card-back styles)
js/audio.js           audio agent  FM.audio (music + sfx, all synthesized)
js/fs.js              (given, do not edit)
icons/*, manifest.json, README.md   backs agent
tools/                dev-only (not shipped to the arcade): contact.html, cdp.mjs, check_decks.mjs, tests
```

Script order in `index.html` (all classic scripts with `?v=1`):
`util.js, decks/registry.js, decks/fantasy.js, decks/blooms.js, decks/scifi.js, decks/emoji.js, decks/vistas.js, decks/ocean.js, decks/critters.js, decks/sweets.js, decks/pixel.js, decks/fruit.js, backs.js, audio.js, board.js, input.js, ui.js, game.js, main.js`, then `<script>FM.main.boot();</script>`, then `fs.js`.

Every module must tolerate the others being missing or broken (a deck file that throws is skipped, missing `FM.audio` → silent no-op stub, missing `FM.backs` → a plain CSS back). Wrap deck `build()` calls in try/catch.

All globals live on `window.FM`. Start each file with `window.FM = window.FM || {};` and an IIFE with `'use strict'`.

## Deck API (`js/decks/registry.js`, given)

```js
FM.decks.register({
  id: 'blooms',                    // lowercase, matches the file name
  name: 'Garden Blooms',           // shown in the deck picker
  blurb: 'Hand-painted flowers in every colour.',   // one short line
  accent: '#e86a92',               // accent colour for the deck tile / win screen
  faceBg: 'linear-gradient(160deg,#fffdf7,#f1e7d3)', // CSS background of the card face behind the art
  fullBleed: false,                // true: art covers the whole face (object-fit: cover); false: centred square with padding
  build() {                        // deterministic; called lazily once, result cached by FM.decks.faces(id)
    return [ { key: 'tulip-red', label: 'Red tulip', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">…</svg>' }, … ];
  },
});
FM.decks.list          // decks in registration order (= picker order)
FM.decks.byId[id]
FM.decks.faces(id)     // cached build() result (or [] if build throws)
```

Face entry rules:
- `key`: unique string within the deck. `label`: short human name (used for aria-labels).
- Exactly one of `svg` (string) or `emoji` (a single emoji grapheme; only the Emoji deck uses this).
- **At least 54 faces per deck** (a 100-card game uses 50; extras add variety between games).
- SVG: one self-contained `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` element. It is rendered through an `<img>` (blob URL), so ids only need to be unique within one SVG. **Forbidden:** `<script>`, `<foreignObject>`, `<image>`, `<text>` (fonts are not reliable inside SVG images), external `href`/`url(http…)`, `@import`, event attributes. Keep each SVG ≲ 12 KB (Painted Vistas ≲ 30 KB). Filters (`feGaussianBlur`, `feDropShadow`) sparingly — prefer gradients, they are cheaper on phones.
- For `fullBleed: true` decks the square art is cropped to 3:4 by `object-fit: cover` (≈12.5 units cut from the left and right) — keep the subject inside x 15–85.
- **Distinctness is the gameplay**: every face must be recognisable and clearly different from every other face at **40 px** card width. Vary silhouette first, colour second. Never ship two faces that differ only by a subtle shade or a small detail.

## Card backs (`js/backs.js`)

```js
FM.backs = [ { id: 'classic-red', name: 'Classic Red', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160">…</svg>' }, … ]  // exactly 10
```
Rendered via `<img>` blob URL with `object-fit: cover`, card aspect 3:4. Same SVG restrictions as faces. Must look good from 32 px to 260 px wide (an inset frame/border + a pattern + a centre emblem is the classic look).

## Audio API (`js/audio.js`)

All sound synthesized with the Web Audio API at runtime (no audio files, no samples from anywhere). Soft, cozy, casual.

```js
FM.audio.unlock()            // call on any user gesture (key, pointer, pad button); creates/resumes the AudioContext; safe to call often
FM.audio.flip()              // one of >= 6 distinct soft card-flip sounds, chosen at random each time (never the same one twice in a row)
FM.audio.match()             // soft pleasant chime
FM.audio.mismatch()          // gentle, non-punishing low tone
FM.audio.win()               // short happy flourish
FM.audio.ui(kind)            // kind: 'move' | 'select' | 'back' | 'toggle' — tiny soft UI ticks
FM.audio.setSfxVolume(v)     // 0..1
FM.audio.music.tracks        // [{ id, name }]  >= 6 original soft casual tracks
FM.audio.music.play(i?)      // start (or switch to) track i; no arg = continue / pick next in shuffled order
FM.audio.music.stop()
FM.audio.music.next()        // crossfade to the next track
FM.audio.music.current       // index or -1
FM.audio.music.setVolume(v)  // 0..1
FM.audio.music.setEnabled(b) // false stops and keeps it stopped
FM.audio.music.onchange      // optional callback(trackIndex) when the track changes (UI shows "♪ Track name")
```
Music runs continuously across screens (title, setup, game, win), auto-advancing to the next track every ~2–3 minutes with a crossfade, suspending while the page is hidden.

## Board API (`js/board.js`, pure, node-testable via `tools/test_board.mjs`)

```js
FM.board.deal(faces, count, rng)   // faces: deck face array; returns { cards: [{ i, face }], pairs } after validate() passes (retries ≤ 10, else throws)
FM.board.validate(cards, count, faces) // { ok, errors: [] } — the mandatory deal check
FM.board.layout(n, W, H, opts)     // best grid for n cards of aspect 3:4 in W×H: { cols, rows, cw, ch, gap, positions: [{x,y}] } (last partial row centred)
```

## Persistence

`localStorage` keys prefixed `flipmatch.` (wrapped in try/catch; private mode must still work): `flipmatch.settings` (deck, count, back, peek, musicOn, musicVol, sfxVol), `flipmatch.best` (per card count: best time, fewest moves).

## Visual direction

Soft, cozy, casual, premium. A warm deep-teal felt table with a subtle vignette and soft noise; cards with rounded corners (≈8% of width), gentle drop shadows, a slight lift on hover, smooth 3D flip (`rotateY`, ~300 ms, `backface-visibility: hidden`). Matched pairs keep a soft gold glow and a small sparkle burst. Mismatch: a gentle wobble. Win: confetti + overlay. Rounded friendly UI type (system font stack — no web fonts), cream/gold accents, large touch targets (≥44 px).
