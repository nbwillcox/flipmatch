/* FlipMatch deck: Emoji Fiesta - system emoji faces (no SVG). See DESIGN.md "Deck API".
   Rules used to pick the set:
   - single code point, Unicode 12 or older, default emoji presentation (no FE0F needed),
     no flags / skin tones / ZWJ sequences / keycaps;
   - every face is a different silhouette or a strongly different colour from every other face
     (no lookalike pairs such as orange/peach, car/SUV, two cats, two moons, two smileys alike,
     whale/wave, bell/bulb, doughnut/pretzel, gift/popcorn, banana/croissant, pizza/cheese,
     pizza/carrot (two orange wedges), eight ball/fried egg (dark discs), ice cube/die (two cubes),
     balloon/cherries/strawberry (red balls), tractor/turtle (green humps), snail/doughnut (brown rings),
     squid/crab (both hot pink on Windows));
   - only two face-only smileys (cool face, ghost) and they share nothing but the round-ish shape;
   - the first 50 entries are the most distinct (a 100-card game may use all of them).
   At run time build() drops any emoji this device cannot draw in colour (tofu box / plain text glyph),
   keeping the full list if the test is unavailable or would leave fewer than 54 faces. */
window.FM = window.FM || {};
(function () {
  'use strict';

  // Same stack as `.card .face .emoji` in css/style.css.
  const FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Segoe UI Symbol",sans-serif';

  // [key, label, emoji, emojiVersion?]  -- ordered: the 50 most distinct first, then the extras.
  // emojiVersion is set only for emoji newer than Emoji 3.0 (2016): those are the only ones the device test checks.
  const SET = [
    // animals
    ['fox', 'Fox', '\u{1F98A}'],
    ['frog', 'Frog', '\u{1F438}'],
    ['panda', 'Panda', '\u{1F43C}'],
    ['butterfly', 'Butterfly', '\u{1F98B}'],
    ['unicorn', 'Unicorn', '\u{1F984}'],
    ['bee', 'Honeybee', '\u{1F41D}'],
    ['crab', 'Crab', '\u{1F980}'],
    ['whale', 'Spouting whale', '\u{1F433}'],
    ['owl', 'Owl', '\u{1F989}'],
    ['giraffe', 'Giraffe', '\u{1F992}', 5],
    ['flamingo', 'Flamingo', '\u{1F9A9}', 12],
    ['elephant', 'Elephant', '\u{1F418}'],
    // food
    ['pizza', 'Pizza slice', '\u{1F355}'],
    ['burger', 'Burger', '\u{1F354}'],
    ['doughnut', 'Doughnut', '\u{1F369}'],
    ['lollipop', 'Lollipop', '\u{1F36D}'],
    ['watermelon', 'Watermelon', '\u{1F349}'],
    ['strawberry', 'Strawberry', '\u{1F353}'],
    ['banana', 'Banana', '\u{1F34C}'],
    ['grapes', 'Grapes', '\u{1F347}'],
    ['avocado', 'Avocado', '\u{1F951}'],
    ['pineapple', 'Pineapple', '\u{1F34D}'],
    ['mushroom', 'Mushroom', '\u{1F344}'],
    // nature + weather
    ['cactus', 'Cactus', '\u{1F335}'],
    ['sunflower', 'Sunflower', '\u{1F33B}'],
    ['rose', 'Rose', '\u{1F339}'],
    ['palm-tree', 'Palm tree', '\u{1F334}'],
    ['rainbow', 'Rainbow', '\u{1F308}'],
    ['star', 'Star', '\u2B50'],
    ['fire', 'Fire', '\u{1F525}'],
    ['droplet', 'Water droplet', '\u{1F4A7}'],
    ['umbrella', 'Umbrella in the rain', '\u2614'],
    ['snowman', 'Snowman', '\u26C4'],
    ['volcano', 'Volcano', '\u{1F30B}'],
    // objects
    ['eight-ball', 'Eight ball', '\u{1F3B1}'],
    ['balloon', 'Balloon', '\u{1F388}'],
    ['gift', 'Gift', '\u{1F381}'],
    ['key', 'Key', '\u{1F511}'],
    ['gem', 'Gem', '\u{1F48E}'],
    ['guitar', 'Guitar', '\u{1F3B8}'],
    ['palette', 'Paint palette', '\u{1F3A8}'],
    ['magnet', 'Magnet', '\u{1F9F2}', 11],
    // transport
    ['rocket', 'Rocket', '\u{1F680}'],
    ['sailboat', 'Sailboat', '\u26F5'],
    ['locomotive', 'Steam train', '\u{1F682}'],
    ['helicopter', 'Helicopter', '\u{1F681}'],
    // sports
    ['soccer', 'Soccer ball', '\u26BD'],
    ['trophy', 'Trophy', '\u{1F3C6}'],
    // faces / characters
    ['cool', 'Cool face', '\u{1F60E}'],
    ['ghost', 'Ghost', '\u{1F47B}'],

    // ---- extras (51+) ----
    ['parrot', 'Parrot', '\u{1F99C}', 11],
    ['robot', 'Robot', '\u{1F916}'],
    ['planet', 'Ringed planet', '\u{1FA90}', 12],
    ['top-hat', 'Top hat', '\u{1F3A9}'],
    ['turtle', 'Turtle', '\u{1F422}'],
    ['clover', 'Four-leaf clover', '\u{1F340}'],
    ['penguin', 'Penguin', '\u{1F427}'],
    ['cupcake', 'Cupcake', '\u{1F9C1}', 11],
    ['octopus', 'Octopus', '\u{1F419}'],
    ['camera', 'Camera', '\u{1F4F7}'],
    ['light-bulb', 'Light bulb', '\u{1F4A1}'],
    ['teddy', 'Teddy bear', '\u{1F9F8}', 11],
    ['die', 'Game die', '\u{1F3B2}'],
    ['anchor', 'Anchor', '\u2693'],
    ['bicycle', 'Bicycle', '\u{1F6B2}'],
    ['ufo', 'Flying saucer', '\u{1F6F8}', 5],
    ['purple-heart', 'Purple heart', '\u{1F49C}'],
    ['zebra', 'Zebra', '\u{1F993}', 5],
    ['hourglass', 'Hourglass', '\u231B'],
    ['alarm-clock', 'Alarm clock', '\u23F0'],
    ['sushi', 'Sushi', '\u{1F363}'],
    ['snake', 'Snake', '\u{1F40D}'],
    ['hibiscus', 'Hibiscus', '\u{1F33A}'],
    ['tropical-fish', 'Tropical fish', '\u{1F420}'],
    ['telescope', 'Telescope', '\u{1F52D}'],
    ['tropical-drink', 'Tropical drink', '\u{1F379}'],
    ['bus', 'Bus', '\u{1F68C}'],
  ];

  /* Drop the newer emoji (entries with an emojiVersion) that this device cannot draw as a colour glyph.
     A colour emoji ignores fillStyle; a missing glyph (tofu box) or a plain text-style fallback is painted in
     the fill colour. So: draw it once in red and once in blue and compare. Only the 9 newer emoji are tested,
     and only those whose width matches a missing glyph's (cold glyph rasterising costs a few ms each). Browser only (node checks see the full list); deterministic
     per device; returns the input untouched if the canvas is unavailable or the result would be under 54 faces. */
  function drawable(list) {
    if (typeof document === 'undefined' || !document.createElement) return list;
    try {
      const W = 40, cv = document.createElement('canvas');
      cv.width = W * 2; cv.height = W;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      if (!ctx || !ctx.getImageData) return list;
      ctx.font = '26px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      // Fast path: a glyph whose advance differs from a surely-missing code point's (.notdef) is drawn by
      // some font, so only width matches need the (slower) pixel test.
      const tofu = ctx.measureText('\u{10FFFD}').width;
      const ok = [];
      for (const e of list) {
        if (!e[3] || Math.abs(ctx.measureText(e[2]).width - tofu) > 0.5) { ok.push(e); continue; }
        ctx.clearRect(0, 0, W * 2, W);
        ctx.fillStyle = '#ff0000'; ctx.fillText(e[2], W / 2, W / 2 + 1);
        ctx.fillStyle = '#0000ff'; ctx.fillText(e[2], W * 1.5, W / 2 + 1);
        const d = ctx.getImageData(0, 0, W * 2, W).data;
        let ink = 0, tinted = 0;
        for (let y = 0; y < W; y++) {
          for (let x = 0; x < W; x++) {
            const a = (y * W * 2 + x) * 4, b = a + W * 4;
            if (d[a + 3] < 64 && d[b + 3] < 64) continue;
            ink++;
            if (Math.abs(d[a] - d[b]) + Math.abs(d[a + 2] - d[b + 2]) > 160) tinted++;
          }
        }
        if (ink >= 24 && tinted < ink * 0.5) ok.push(e);
      }
      return ok.length >= 54 ? ok : list;
    } catch (err) {
      return list;
    }
  }

  FM.decks.register({
    id: 'emoji',
    name: 'Emoji Fiesta',
    blurb: 'Bright, bold emoji from all over the map.',
    accent: '#ff9b3d',
    faceBg: 'radial-gradient(120% 90% at 50% 30%,#fffdf2 0%,rgba(255,253,242,0) 60%),linear-gradient(160deg,#fff6c8 0%,#ffe2b8 55%,#ffcdb4 100%)',
    fullBleed: false,
    build() {
      return drawable(SET).map((e) => ({ key: e[0], label: e[1], emoji: e[2] }));
    },
  });
})();
