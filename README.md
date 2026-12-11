# FlipMatch

A free, cozy card-matching game: the classic memory (concentration) game you played at the kitchen table. Lay out anywhere from 10 to 100 cards face down, flip two at a time and find every pair. Pick from ten hand-built art decks, shuffle in one of ten card backs, and settle in with soft music while you play.

**Play it in your browser:** https://nbwillcox.github.io/flipmatch/

**Also in Nic's Arcade:** https://nbwillcox.github.io/arcades/

Everything is generated in code: the card faces, the card backs, the felt table, every sound effect and all the music (Web Audio synthesis). There are no image or audio files, no web fonts and no build step.

## How to play

Flip two cards. If they match, they stay face up for the rest of the game. If they don't, you get a short peek at the second card and both flip back over. Remember where things were and clear the table.

- **One move** is one pair attempt. The win screen shows your time, moves, accuracy and a star rating, and remembers your best time and fewest moves for each table size.
- **Every deal is checked.** Before a single card is placed, the layout is validated: the count is even and matches what you asked for, every face appears exactly twice and no two pairs share a face. If anything is off the deal is redone, so every card always has exactly one match.
- **Peek time** (Settings): Quick 0.6 s (default), Relaxed 1.2 s or Instant 0.3 s. Flipping another card during the peek turns the pair back straight away.

## Features

- **10 art decks**, each with at least 54 distinct faces so even a 100-card game has variety between rounds:
  Fantasy Relics, Garden Blooms, Star Voyager, Emoji Fiesta, Painted Vistas, Ocean Friends, Critter Club, Sweet Shop, Pixel Quest and Fruit Market.
- **10 to 100 cards** on the table (in steps of 2). The layout re-fits to your screen, and 100 cards still fit on a phone without scrolling.
- **10 card backs**, randomized each game or picked by hand: Classic Crimson, Royal Navy Damask, Emerald Filigree, Art Deco Sunburst, Celestial Night, Seigaiha Waves, Highland Tartan, Botanical Wreath, Honeycomb Amber and Candy Stripe Pastel.
- **6 original music tracks**, soft and casual, synthesized live and crossfading from one to the next. Music and sound volume are in Settings.
- **Soft flip sounds**, picked at random from a set of gentle variations so it never gets repetitive.
- **Keyboard, mouse, touch and controller.** With a keyboard or gamepad a glowing highlight ring shows which card is selected.
- **Installable and mobile ready.** Portrait or landscape, phone to 4K. Use your browser's *Add to Home Screen* / *Install* to run it full screen.
- **No accounts and nothing leaves your browser.** Settings and best times are kept in `localStorage` on your device.

## Controls

| Input | In game | In menus |
| --- | --- | --- |
| Keyboard | `W` `A` `S` `D` or arrow keys move the highlight, `Space` or `Enter` flips, `Esc` or `P` pauses | `W` `A` `S` `D` / arrows move, `Space` / `Enter` select, `Esc` back |
| Mouse | left-click a card to flip it; hovering moves the highlight | click |
| Touch | tap a card | tap |
| Controller | D-pad or left stick move, `A` flips, `Start` pauses | D-pad / stick move, `A` select, `B` back, `Start` select / close |

The highlight ring appears when you use the keyboard or a controller and hides again when you go back to the mouse or touch. The game pauses itself if you switch away. **Back to Arcade** is on the title screen, in the pause menu and on the win screen.

## Run locally

It is plain HTML, CSS and JavaScript. Serve the folder with any static web server, for example:

```bash
python -m http.server 8000
```

then visit http://localhost:8000. The `tools/` folder holds dev-only helpers (deck validator, contact sheets, a headless-browser driver and the icon generator `tools/make_icons.py`); the game does not need them.

## License and attribution

Licensed under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) (see `LICENSE`): free to play, share and remix **non-commercially**, as long as you give credit and **link back to this repository**: https://github.com/nbwillcox/flipmatch

FlipMatch is an original take on the traditional memory card game. All art, music and sound are original and made in code; it uses no assets, characters, names or code from any existing game.
