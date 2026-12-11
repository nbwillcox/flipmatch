/* FlipMatch deck: Pixel Quest - original retro 16x16 pixel-art sprites.
   Every sprite is a character grid (or painted into one by a tiny shape helper), given an automatic dark
   outline + soft drop shadow, and emitted as one crisp <path> per colour (rectangles merged). */
window.FM = window.FM || {};
(function () {
  'use strict';
  if (!FM.decks) return;

  const PAL = {
    k: '#170d2a', K: '#3b3358',
    w: '#ffffff', W: '#d7dcf0', e: '#9aa2c2', E: '#5d6488',
    p: '#ff8f9e', r: '#ee3b52', R: '#a51f43',
    q: '#ffb65e', o: '#ff8426', O: '#c44f18',
    l: '#fff3a0', y: '#ffd03a', Y: '#e08d1a',
    a: '#e0ff9a', L: '#a5e85a', g: '#45c05a', G: '#227f4c',
    j: '#bff7ff', c: '#3fd3ec', C: '#1b84b2',
    i: '#acd2ff', b: '#4b82f5', B: '#2b45ad',
    u: '#d4b5ff', v: '#9b5cf0', V: '#5e2fae',
    P: '#ffc2e6', m: '#ff58b8', M: '#ad2b80',
    t: '#e6b07a', n: '#ad6b3e', N: '#6b3a22',
    f: '#f6e8cb', F: '#c9b48c',
  };
  const OUTLINE = '#120a22';
  const N = 16; // design grid

  /* ---------- grid painting helpers ---------- */
  const grid = () => Array.from({ length: N }, () => Array(N).fill('.'));
  const put = (g, x, y, c) => { if (c && y >= 0 && y < N && x >= 0 && x < N) g[y][x] = c; };
  const lay = (g, x0, y0, rows) => rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.' && r[x] !== ' ') put(g, x0 + x, y0 + y, r[x]); });
  /* fill an ellipse; f is a char or (dx, dy, x, y) => char, dx/dy normalised to -1..1 */
  function ell(g, cx, cy, rx, ry, f) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) put(g, x, y, typeof f === 'string' ? f : f(dx, dy, x, y));
    }
  }
  function rell(g, cx, cy, rx, ry, ang, f) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const px = x + 0.5 - cx, py = y + 0.5 - cy, u = (px * ca + py * sa) / rx, v = (-px * sa + py * ca) / ry;
      if (u * u + v * v <= 1) put(g, x, y, typeof f === 'string' ? f : f(px / Math.max(rx, ry), py / Math.max(rx, ry), x, y));
    }
  }
  /* light from the top-left: hi / base / lo ramp */
  const sh = (hi, base, lo, a = -0.45, b = 0.42) => (dx, dy) => { const s = dx * 0.66 + dy * 0.75; return s < a ? hi : s > b ? lo : base; };
  const each = (g, fn) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = fn(x + 0.5, y + 0.5, x, y); if (c) put(g, x, y, c); } };

  /* ---------- renderer: outline + shadow + merged rectangles ---------- */
  function render(g) {
    const H = N + 2, W = N + 2;
    const cell = (x, y) => (y >= 1 && y <= N && x >= 1 && x <= N ? g[y - 1][x - 1] : '.');
    const out = [];
    for (let y = 0; y < H; y++) {
      const row = [];
      for (let x = 0; x < W; x++) {
        let c = cell(x, y);
        if (c === '.') {
          const nb = [cell(x - 1, y), cell(x + 1, y), cell(x, y - 1), cell(x, y + 1)];
          if (nb.some((n) => n !== '.')) c = '#';
        }
        row.push(c === '.' ? null : c);
      }
      out.push(row);
    }
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    out.forEach((row, y) => row.forEach((c, x) => { if (c) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }));
    const S = 5, bw = x1 - x0 + 2, bh = y1 - y0 + 2; // +1 cell for the drop shadow
    const ox = +(50 - (bw * S) / 2 - x0 * S).toFixed(2), oy = +(50 - (bh * S) / 2 - y0 * S).toFixed(2);
    const shadow = out.map((row) => row.map((c) => (c ? 'z' : null)));
    const body = rects(out);
    const shade = rects(shadow).z;
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g transform="translate(${ox} ${oy}) scale(${S})" shape-rendering="crispEdges">`;
    s += `<path transform="translate(1 1)" fill="#05020f" fill-opacity=".42" d="${shade}"/>`;
    s += `<path fill="${OUTLINE}" d="${body['#'] || ''}"/>`;
    for (const k of Object.keys(body)) if (k !== '#') s += `<path fill="${PAL[k] || '#f0f'}" d="${body[k]}"/>`;
    return s + '</g></svg>';
  }
  function rects(cells) {
    const H = cells.length, W = cells[0].length, used = cells.map((r) => r.map(() => false)), by = {};
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = cells[y][x]; if (!c || used[y][x]) continue;
      let w = 1; while (x + w < W && cells[y][x + w] === c && !used[y][x + w]) w++;
      let h = 1;
      grow: while (y + h < H) { for (let k = 0; k < w; k++) if (cells[y + h][x + k] !== c || used[y + h][x + k]) break grow; h++; }
      for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) used[y + j][x + k] = true;
      by[c] = (by[c] || '') + `M${x} ${y}h${w}v${h}h-${w}z`;
    }
    return by;
  }

  /* ---------- sprites ---------- */
  const SPR = [];
  const add = (key, label, def) => SPR.push([key, label, def]);

  add('heart', 'Heart', [
    '..rrrr...rrrr..',
    '.rpprrr.rrrrrr.',
    'rpwwprrrrrrrrrr',
    'rpwprrrrrrrrrRr',
    'rrprrrrrrrrrrRr',
    'rrrrrrrrrrrrrRr',
    '.rrrrrrrrrrrRR.',
    '..rrrrrrrrrRR..',
    '...rrrrrrrRR...',
    '....rrrrrRR....',
    '.....rrrRR.....',
    '......rRR......',
    '.......R.......',
  ]);

  add('coin', 'Gold coin', (g) => {
    ell(g, 8, 8, 6.2, 7.6, sh('l', 'y', 'Y', -0.5, 0.5));
    ell(g, 8, 8, 4.1, 5.5, sh('Y', 'y', 'l', -0.35, 0.45));
    for (let y = 5; y <= 10; y++) { put(g, 7, y, 'l'); put(g, 8, y, 'Y'); }
  });

  add('key', 'Golden key', [
    '..lllll..',
    '.lyyyyyY.',
    'lyy...yYY',
    'ly.....YY',
    'ly.....YY',
    'lyy...yYY',
    '.yyyyyyY.',
    '..YyyyY..',
    '...lyY...',
    '...lyY...',
    '...lyYyy.',
    '...lyYYY.',
    '...lyY...',
    '...lyYy..',
    '...lyYYY.',
    '....YY...',
  ]);

  add('sword', 'Sword', [
    '..............WW',
    '.............WWe',
    '............WWeE',
    '...........WWeE.',
    '..........WWeE..',
    '.........WWeE...',
    '........WWeE....',
    '...yy..WWeE.....',
    '...ylyWWeE......',
    '....yllyE.......',
    '.....yylyY......',
    '....vVyYlyY.....',
    '...vVv..yYY.....',
    '..vVv....Y......',
    '.yyV............',
    '.yY.............',
  ]);

  add('shield', 'Shield', [
    'lllllllyyyyyyY',
    'liibbbbBBBBBBY',
    'libbbbbBBBBBBY',
    'lbbbbbyyBBBBBY',
    'lbbbbylyyBBBBY',
    'lbbbyllyyYBBBY',
    'lbbbylyyyYBBBY',
    'lbbbbyyYYBBBBY',
    'lbbbbbyYBBBBBY',
    '.lbbbbbBBBBBY.',
    '.lbbbbbBBBBBY.',
    '..lbbbbBBBBY..',
    '...ybbbBBBY...',
    '....ybbBBY....',
    '.....yyYY.....',
    '......YY......',
  ]);

  add('potion', 'Pink potion', [
    '....nttn....',
    '....nNNn....',
    '...WWWWWW...',
    '....WiiW....',
    '....WiiW....',
    '..WWWiiWWW..',
    '.WiiiiiiiiW.',
    '.WwiiiiiiiW.',
    'WwPPPPPPPPPW',
    'WwmmmmmmmmMW',
    'WmmmmmmmmmMW',
    'WmmmmmmmmmMW',
    '.WmmmmmmmMW.',
    '.WMmmmmmMMW.',
    '..WWMMMMWW..',
    '....WWWW....',
  ]);

  add('gem', 'Diamond', [
    '...wwiiicCC...',
    '..wwiiiiccCC..',
    '.wiiiiiicccCC.',
    'wiiiiiiicccccC',
    'jjjjjjjjjjjjjj',
    '.iiiiicccccCC.',
    '.ciiiicccCCCC.',
    '..ciiiccCCCC..',
    '...ciiccCCC...',
    '...cciccCCC...',
    '....ciccCC....',
    '.....icCC.....',
    '......cC......',
  ]);

  add('star', 'Star', [
    '.......l.......',
    '......lly......',
    '......lyy......',
    '.....llyyy.....',
    'llllllyyyyyyyyY',
    '.lllyyyyyyyyyY.',
    '..llyyyyyyyyY..',
    '...lyyyyyyyY...',
    '....yyyyyyY....',
    '...lyyyyyyyY...',
    '...lyyyYyyyY...',
    '..lyyyY.YyyYY..',
    '..lyyY...YyYY..',
    '.lyY.......YYY.',
    '.Y...........Y.',
  ]);

  add('moon', 'Crescent moon', (g) => {
    each(g, (px, py) => {
      const d1 = Math.hypot(px - 8, py - 8), d2 = Math.hypot(px - 11.4, py - 6.3);
      if (d1 > 7.6 || d2 <= 6.5) return null;
      const s = ((px - 8) * 0.8 + (py - 8) * 0.6) / 7.6;
      return s < -0.62 ? 'w' : s < -0.05 ? 'l' : 'y';
    });
    [[3, 8], [3, 9], [4, 9], [6, 13], [7, 13]].forEach(([x, y]) => { if (g[y][x] === 'l') put(g, x, y, 'y'); });
  });

  add('sun', 'Sun', (g) => {
    ell(g, 8, 8, 4.3, 4.3, sh('l', 'y', 'o', -0.4, 0.45));
    const ray = (x, y, w, h, a, b) => { for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) put(g, x + k, y + j, (w > h ? j === 0 : k === 0) ? a : b); };
    ray(7, 0, 2, 3, 'q', 'o'); ray(7, 13, 2, 3, 'o', 'O'); ray(0, 7, 3, 2, 'q', 'o'); ray(13, 7, 3, 2, 'o', 'O');
    lay(g, 2, 2, ['qo', 'oo']); lay(g, 12, 2, ['qo', 'oO']); lay(g, 2, 12, ['qo', 'oO']); lay(g, 12, 12, ['oO', 'OO']);
    put(g, 6, 6, 'w');
  });

  add('bomb', 'Bomb', (g) => {
    ell(g, 7, 10, 5.9, 5.9, sh('e', 'E', 'K', -0.5, 0.3));
    lay(g, 3, 6, ['.W', 'Ww', 'W']);
    lay(g, 10, 3, ['eE', 'EE']);
    put(g, 12, 2, 't');
    lay(g, 13, 0, ['oy.', 'ywy', '.yo']);
  });

  add('crown', 'Crown', [
    '.P.....j.....P.',
    'PmM...jcC...PmM',
    '.y.....y.....y.',
    '.yy...yyy...yy.',
    '.yly.ylyyy.ylyY',
    '.ylyyylyyyylyyY',
    '.ylyyylyyyylyyY',
    '.yllyyyyyyyyyyY',
    '.yyyyyyyyyyyyYY',
    'lllllllllllllll',
    'yPmyyyjccyyyPmY',
    'ymMyyyccCyyymMY',
    'YYYYYYYYYYYYYYY',
  ]);

  add('ring', 'Ring', (g) => {
    each(g, (px, py) => {
      const dx = (px - 8) / 6.3, dy = (py - 10.6) / 5, ix = (px - 8) / 3.6, iy = (py - 10.6) / 2.4;
      if (dx * dx + dy * dy > 1 || ix * ix + iy * iy <= 1) return null;
      const s = dx * 0.7 + dy * 0.7; return s < -0.3 ? 'w' : s > 0.35 ? 'E' : s > 0 ? 'e' : 'W';
    });
    lay(g, 4, 0, ['.PPmmM.', 'PwPmmMM', 'PmmmmMM', '.mMMMM.', '..WeE..', '..WeE..']);
  });

  add('scroll', 'Scroll', [
    '.tttttttttttt.',
    'tlllllllllllnN',
    '.ntttttttttnN.',
    '..llllllllll..',
    '..lnnnnnnllt..',
    '..llllllllll..',
    '..lnnnnnnnlt..',
    '..llllllllll..',
    '..lnnnnllrr...',
    '..llllllrrrr..',
    '..lllllllrRr..',
    '..lllllllr.r..',
    '.tttttttttttt.',
    'tlllllllllllnN',
    '.ntttttttttnN.',
  ]);

  add('chest', 'Treasure chest', [
    '...nnnnnnnnnn...',
    '.nntttttttttnnN.',
    'ntyynnnnnnnnyynN',
    'ntyynnnnnnnnyynN',
    'YlllllllllllllYY',
    'ntyynnyyyynnyynN',
    'ntyynnylyynnyynN',
    'ntyynnyKKynnyynN',
    'ntyynnyyyYnnyynN',
    'ntyynnnnnnnnyynN',
    'NNYYNNNNNNNNYYNN',
  ]);

  add('slime', 'Slime', [
    '.......aL.......',
    '......aLLL......',
    '.....aLLLLL.....',
    '....aLLLLLLL....',
    '...aaLLLLLLLg...',
    '..awaLLLLLLLLg..',
    '.awaLLLLLLLLLLg.',
    '.aaLLkwLLLkwLLg.',
    'aLLLLkkLLLkkLLgg',
    'aLLLLkkLLLkkLLgg',
    'aLLpLLLLLLLLpLgg',
    'aLLLLLLkkkLLLLgg',
    'aLLLLLLLLLLLLggg',
    '.gLLLLLLLLLLLgg.',
    '..gggggggggggg..',
  ]);

  add('ghost', 'Ghost', [
    '....wwjjjj....',
    '..wwjjjjjjjc..',
    '.wwjjjjjjjjjc.',
    '.wjjjjjjjjjjc.',
    'wjjkkjjjjkkjcc',
    'wjjkwjjjjkwjcc',
    'wjjkkjjjjkkjcc',
    'wjjjjjjjjjjjcc',
    'wPPjjjkkjjPPcc',
    'wjjjjjkkjjjjcc',
    'wjjjjjjjjjjccc',
    'wjjjjjjjjjjccc',
    'wjjjjjjjjjcccc',
    'wjjj.jjjc.jccC',
    '.jj...jc...cC.',
  ]);

  add('bat', 'Bat', [
    '.....u....u.....',
    '.....uv..uv.....',
    'u....vvvvvv....V',
    'uu..vvyvvyvv..VV',
    'uvu.vvyvvyvv.VvV',
    'uvvvvvvvvvvvvvvV',
    'uvvvvvwvvwvvvvvV',
    'vvVvvvvvvvvvvVvV',
    'V.VvVVvvvvVVvV.V',
    '..V..VvvvvV..V..',
    '......VVVV......',
  ]);

  add('skull', 'Skull and bones', (g) => {
    // crossed bones behind (cool grey-white, so they part from the warm bone-cream skull)
    const bone = (x0, y0, x1, y1) => {
      const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
      each(g, (px, py) => {
        const t = (px - x0) * ux + (py - y0) * uy, d = Math.abs((px - x0) * -uy + (py - y0) * ux);
        if (t < -0.2 || t > L + 0.2 || d > 0.95) return null;
        return d < 0.3 && (px - x0) * -uy + (py - y0) * ux < 0 ? 'w' : 'W';
      });
      [[x0, y0], [x1, y1]].forEach(([x, y]) => { ell(g, x - uy * 1.1, y + ux * 1.1, 1.25, 1.25, 'W'); ell(g, x + uy * 1.1, y - ux * 1.1, 1.25, 1.25, 'W'); });
    };
    bone(1.6, 8.4, 14.4, 14.6); bone(14.4, 8.4, 1.6, 14.6);
    const skull = [
      '...wwfffF...',
      '.wwffffffFF.',
      'wwffffffffFF',
      'wfffffffffFF',
      'wkkkffffkkkF',
      'wkkkffffkkkF',
      'wfkkffffkkFF',
      '.ffffkkffFF.',
      '..ffffffFF..',
      '..kfkfkfkF..',
      '...FFFFFF...',
    ];
    // dark rim where the bones meet the skull
    skull.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') [[1, 0], [-1, 0], [0, 1]].forEach(([dx, dy]) => { const X = 2 + x + dx, Y = y + dy, inside = (skull[y + dy] || '')[x + dx]; if ((!inside || inside === '.') && g[Y] && g[Y][X] && g[Y][X] !== '.') put(g, X, Y, 'k'); }); });
    lay(g, 2, 0, skull);
  });

  add('cat', 'Cat', [
    '.q...........o.',
    '.qo.........oO.',
    '.qPo.......oPO.',
    '.qPPooooooOPPO.',
    'qoooooOoOoooooO',
    'qooooooOooooooO',
    'qoowkooooowkooO',
    'qookkoooookkooO',
    'qWWooooPooooWWO',
    'qoooooqKqooooOO',
    '.oooooKqKoooOO.',
    '..ooooooooooO..',
    '....oooooOO....',
  ]);

  add('dog', 'Dog', [
    '....tttttttt....',
    '.NN.tttttttt.NN.',
    'NNNNttttttttNNNN',
    'NNNtttttttttnNNN',
    'NNNtkktttkknnNNN',
    'NNNtkwtttkwnnNNN',
    'NNntttttttttnNNN',
    'NN.tttfkkfttn.NN',
    'N..ttffkkfftn..N',
    '...tffffffffn...',
    '....tfffrfffn...',
    '.....nnrrnnn....',
  ]);

  add('frog', 'Frog', [
    '..www......www..',
    '.wwkkw....wwkkw.',
    '.wwkkwggggwwkkw.',
    '.gwwwggggggwwwG.',
    'gLgggggggggggggG',
    'gLgggggggggggggG',
    'ggggggggggggggGG',
    'gpgGGGGGGGGGGgpG',
    'gggggLLLLLLgggGG',
    '.gggLLLLLLLLggG.',
    '..ggLLLLLLLLgG..',
    '.gg.gggggggg.Gg.',
    'gg..GG....GG..GG',
  ]);

  add('fish', 'Goldfish', (g) => {
    each(g, (px, py) => {
      if (px > 10.5) {
        const t = px - 10.5, d = Math.abs(py - 7.5);
        if (d <= t * 1.05 + 1.0 && d >= (t - 3.4) * 1.9 && t < 5.5) return Math.floor(d) % 2 ? 'O' : (py < 7.5 ? 'q' : 'o');
      }
      return null;
    });
    ell(g, 6.2, 7.5, 5.8, 4.6, sh('q', 'o', 'O', -0.5, 0.45));
    lay(g, 4, 1, ['qo', 'qooO']);
    for (let y = 3; y <= 12; y++) if (g[y][5] !== '.') put(g, 5, y, y > 9 ? 'W' : 'w');
    lay(g, 1, 6, ['wk', 'kk']);
    put(g, 7, 10, 'O'); put(g, 8, 10, 'O');
  });

  add('owl', 'Owl', [
    '.t............N.',
    '.tn..........nN.',
    '.ttnnnnnnnnnnnN.',
    'tnffffnnnnffffnN',
    'nffyyffnnffyyffN',
    'nfywkyfnnfywkyfN',
    'nfykkyfnnfykkyfN',
    'nffyyffooffyyffN',
    'nnffffnOOnffffNN',
    'NnnnffffffffnnNN',
    'NNnffFffffFffnNN',
    'NNnfFfFffFfFfnNN',
    '.NnffffFFffffnN.',
    '.NNnffffffffnNN.',
    '..NNnnnnnnnnNN..',
    '....oo....oo....',
  ]);

  add('snail', 'Snail', (g) => {
    ell(g, 9.6, 6.4, 6, 6, sh('j', 'c', 'c', -0.5, 2));
    for (let th = 0.4; th < 4 * Math.PI; th += 0.05) {
      const r = 0.35 + 0.43 * th;
      put(g, Math.floor(9.6 + Math.cos(th) * r), Math.floor(6.4 + Math.sin(th) * r), 'C');
    }
    lay(g, 0, 4, [
      '.k.k',
      '.t.t',
      '.t.t',
      '.tt',
      'tftt',
      'ffff',
      'tfffttttttttttt',
      '.ttttttttttttttN',
      '..NNNNNNNNNNNNN',
    ]);
  });

  add('mushroom', 'Mushroom', [
    '.....cccccc.....',
    '...ccjjcccccc...',
    '..cjjwwccccccC..',
    '.cjjwwwccccwwCC.',
    '.cjcwwcccccwwwC.',
    'ccccccccwwccwwCC',
    'ccwwcccwwwwcccCC',
    'CcwwccccwwccccCC',
    '.CCCCCCCCCCCCCC.',
    '....ffffffff....',
    '....ffffffFF....',
    '...fffffffFFF...',
    '...ffffffFFFF...',
    '....FFFFFFFF....',
  ]);

  add('pine', 'Pine tree', [
    '.......Lg.......',
    '......LggG......',
    '.....LgggGG.....',
    '....LggggGGG....',
    '.....LgggGG.....',
    '....LggggGGG....',
    '...LgggggGGGG...',
    '..LggggggGGGGG..',
    '...LgggggGGGG...',
    '..LggggggGGGGG..',
    '.LgggggggGGGGGG.',
    'LggggggggGGGGGGG',
    '......nnN.......',
    '......nnN.......',
    '.....nnnNN......',
  ]);

  add('flower', 'Flower', (g) => {
    lay(g, 7, 9, ['g', 'gG', 'gG', 'gG', 'gG', 'gG', 'gG']);
    lay(g, 2, 11, ['LL..', 'Lggg', '.LgG']);
    lay(g, 10, 10, ['..LL', 'gggG', 'GgG']);
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
      ell(g, 8 + Math.cos(a) * 3.6, 5.6 + Math.sin(a) * 3.4, 2.5, 2.5, sh('P', 'm', 'M', -0.35, 0.5));
    }
    ell(g, 8, 5.6, 2.1, 2.1, sh('l', 'y', 'o', -0.3, 0.5));
  });

  add('cactus', 'Cactus', [
    '.......mm.......',
    '......LggG......',
    '......LggG......',
    '..LG..LggG......',
    '..LG..LggG..LG..',
    '..LG..LggG..LG..',
    '..LggggggG..LG..',
    '...gggLggGgggG..',
    '......LggGggG...',
    '......LggG......',
    '......LggG......',
    '...qqqqqqqqqO...',
    '....qooooooO....',
    '....qooooooO....',
    '.....OOOOOO.....',
  ]);

  add('house', 'Cottage', [
    '.......pr...nN..',
    '......pprR..nN..',
    '.....pprrrR.nN..',
    '....pprrrrrRnN..',
    '...pprrrrrrrRR..',
    '..pprrrrrrrrrRR.',
    '.pprrrrrrrrrrrRR',
    'RRRRRRRRRRRRRRRR',
    '.llllllllllllll.',
    '.lbbblllllnnnnt.',
    '.libblllllnnnnt.',
    '.lbbblllllnnnnt.',
    '.lllllllllnnynt.',
    '.lllllllllnnnnt.',
    '.tttttttttttttt.',
  ]);

  add('tower', 'Castle tower', [
    '.......Krr......',
    '.......KrrR.....',
    '.......ib.......',
    '......ibbB......',
    '......ibbB......',
    '.....iibbBB.....',
    '.....ibbbbB.....',
    '....iibbbbBB....',
    '...BBBBBBBBBB...',
    '....ffffffFF....',
    '....fffkkfFF....',
    '....fffyYfFF....',
    '....FffyYfFF....',
    '....fffnnfFF....',
    '....ffnnnNFF....',
    '...FFFnnnNFFF...',
  ]);

  add('rocket', 'Rocket', [
    '.......pr.......',
    '......pprR......',
    '.....pprrRR.....',
    '.....wwwwWW.....',
    '.....wwbbWW.....',
    '.....wbiibW.....',
    '.....wbbbBW.....',
    '.....wwbBWW.....',
    '.....wwwwWW.....',
    '....rwwwwWWR....',
    '...prwwwwWWRR...',
    '...prrwwwWRRR...',
    '...pr.rrRR.RR...',
    '......yyll......',
    '......oyyo......',
    '.......oo.......',
  ]);

  add('robot', 'Robot', [
    '.......pr.......',
    '.......rR.......',
    '.......WE.......',
    '..WWWWWWWWWWWW..',
    '..WeeeeeeeeeeE..',
    '.EWeeeeeeeeeeEE.',
    'EEWejceeeejceEEE',
    'EEWecceeeecceEEE',
    '.EWeeeeeeeeeeEE.',
    '..WeeKWKWKWeeE..',
    '..WeeKWKWKWeeE..',
    '..WeeeeeeeeeeE..',
    '..EEEEEEEEEEEE..',
  ]);

  add('ufo', 'Flying saucer', [
    '......jjcc......',
    '....jjwjcccC....',
    '...jwjjccccCC...',
    '...jjLgggLcCC...',
    '...jgkgggkgcC...',
    '.WWWWWWWWWWWWWe.',
    'WWeeeeeeeeeeeeeE',
    'WeyyeeemmeeeyyeE',
    '.EEeeeeeeeeeeEE.',
    '...EEEEEEEEEE...',
    '.....llllll.....',
    '....lllllyyl....',
    '...llllllyyyl...',
    '..lllllllyyyyl..',
  ]);

  add('cherries', 'Cherries', (g) => {
    [[8, 1], [7, 2], [7, 3], [6, 4], [6, 5], [5, 6], [5, 7], [9, 2], [9, 3], [10, 4], [10, 5], [11, 6]].forEach(([x, y]) => put(g, x, y, 'G'));
    lay(g, 9, 0, ['.aLL', 'LLLg', '.ggG']);
    ell(g, 11.6, 10.4, 3.9, 3.9, sh('p', 'r', 'R', -0.45, 0.4));
    ell(g, 4.4, 11.8, 3.9, 3.9, sh('p', 'r', 'R', -0.45, 0.4));
    lay(g, 2, 9, ['w', 'ww']); lay(g, 10, 8, ['ww', 'w']);
  });

  add('grapes', 'Grapes', (g) => {
    lay(g, 7, 0, ['N', 'N']);
    lay(g, 8, 0, ['.LLg', 'Lgggg', '.GGG']);
    [[4, 5], [8, 5], [12, 5], [6, 8.8], [10, 8.8], [8, 12.6]].forEach(([x, y]) => {
      ell(g, x, y, 2.3, 2.3, sh('u', 'v', 'V', -0.3, 0.35));
      put(g, Math.floor(x - 1), Math.floor(y - 1), 'w');
    });
  });

  add('carrot', 'Carrot', (g) => {
    const ax = 2.4, ay = 14.2, bx = 10.6, by = 6.0, L = Math.hypot(bx - ax, by - ay);
    each(g, (px, py) => {
      const ux = (bx - ax) / L, uy = (by - ay) / L, t = ((px - ax) * ux + (py - ay) * uy) / L, s = (px - ax) * -uy + (py - ay) * ux;
      if (t < -0.02 || t > 1.08) return null;
      const hw = 0.5 + 2.6 * Math.min(1, t);
      if (Math.abs(s) > hw) return null;
      const ridge = [0.35, 0.58, 0.8].some((r) => Math.abs(t - r) < 0.04) && s > -hw * 0.3;
      return ridge ? 'O' : s < -hw * 0.35 ? 'q' : s > hw * 0.45 ? 'O' : 'o';
    });
    lay(g, 9, 0, ['..L...', '..gL.L', 'L.ggLg', 'gLgGgG', '.gGgGG', '..GG']);
  });

  add('cupcake', 'Cupcake', [
    '.......pr.......',
    '......prrR......',
    '.......RR.......',
    '.....uuuvvv.....',
    '...uuuuvvvvvV...',
    '..uuuvvvvvvvVV..',
    '..uvvVVVVvvvvV..',
    '.uuvvvvvvvvvvVV.',
    '.uvvvvvvvvvvvvV.',
    '.VVVVVVVVVVVVVV.',
    '..mPmMmPmMmPmM..',
    '..mPmMmPmMmPmM..',
    '...PmMmPmMmPm...',
    '...PmMmPmMmPm...',
    '....MMMMMMMM....',
  ]);

  add('icecream', 'Ice cream', (g) => {
    for (let y = 8; y < 16; y++) {
      const hw = 5.2 - (y - 8) * 0.62;
      for (let x = 0; x < 16; x++) {
        const d = x + 0.5 - 8;
        if (Math.abs(d) > hw) continue;
        put(g, x, y, d > hw - 1.1 ? 'N' : (x + y) % 3 === 0 || (x - y + 30) % 3 === 0 ? 'n' : d < -hw + 1.2 ? 'q' : 't');
      }
    }
    ell(g, 8, 7.2, 6.1, 2.9, sh('P', 'm', 'M', -0.5, 0.4));
    lay(g, 3, 9, ['m.mM.mM.mM', '...M...M..']);
    ell(g, 8, 3.4, 4.7, 3.5, sh('a', 'L', 'g', -0.45, 0.45));
    lay(g, 5, 1, ['ww', 'w']);
    [[7, 2], [10, 2], [9, 4], [5, 4], [11, 4]].forEach(([x, y]) => put(g, x, y, 'N'));
  });



  add('pizza', 'Pizza slice', [
    '.nnnnnnnnnnnnnn.',
    'ntttttttttttttnN',
    '.NnnnnnnnnnnnnN.',
    '.lyyyyyyyyyyyYY.',
    '..lyrrryyyyyyY..',
    '..lyrprryyrryY..',
    '...yrrryyrprY...',
    '...lyyyyyyrrY...',
    '....yyyrryyY....',
    '....lyrprryY....',
    '.....yyrryY.....',
    '.....lyyyYY.....',
    '......yyyY......',
    '......lyY.......',
    '.......Y........',
  ]);

  add('trophy', 'Trophy', [
    '...llllllllll...',
    '.yyllyyyyyyyYyy.',
    'y..lyyyyyyyyY..Y',
    'y..lyyyyyyyyY..Y',
    '.y.lyyyyyyyyY.Y.',
    '..yylyyyyyyYYY..',
    '....lyyyyyyY....',
    '.....lyyyyY.....',
    '.......lY.......',
    '.......lY.......',
    '.....lyyyyY.....',
    '....nnnnnnnN....',
    '....ntyyyynN....',
    '...nnnnnnnnnN...',
  ]);

  add('flag', 'Checkered flag', (g) => {
    for (let y = 0; y < 16; y++) { put(g, 1, y, y === 0 ? 'y' : 'W'); put(g, 2, y, y === 0 ? 'Y' : 'e'); }
    for (let x = 3; x < 16; x++) {
      const yo = Math.round(Math.sin(((x - 3) / 12) * Math.PI * 1.6) * 1.2);
      for (let y = 1; y <= 9; y++) {
        const ch = (Math.floor((x - 3) / 2) + Math.floor((y - 1) / 2)) % 2 ? 'K' : (yo < 0 ? 'w' : 'W');
        put(g, x, y + yo + 1, ch);
      }
    }
  });

  add('hourglass', 'Hourglass', [
    '.ttttttttttttN.',
    '.nnnnnnnnnnnnN.',
    '..n.WiiiiiW.N..',
    '..n.WyyyyyW.N..',
    '..n..WyyyW..N..',
    '..n...WyW...N..',
    '..n....y....N..',
    '..n...WyW...N..',
    '..n..WiyiW..N..',
    '..n.WiiyiiW.N..',
    '..n.WyyyyyW.N..',
    '.ttttttttttttN.',
    '.nnnnnnnnnnnnN.',
  ]);

  add('bolt', 'Lightning bolt', [
    '........lllyyY..',
    '.......llyyyY...',
    '......llyyyY....',
    '.....llyyyY.....',
    '....llyyyY......',
    '...llyyyyyyyyY..',
    '..lyyyyyyyyyY...',
    '........lyyY....',
    '.......lyyY.....',
    '......lyyY......',
    '.....lyyY.......',
    '....lyY.........',
    '...lyY..........',
    '..lY............',
  ]);

  add('fire', 'Flame', [
    '.......r........',
    '.......rr.......',
    '......rrr....r..',
    '..r...rorr...r..',
    '..rr.rroorr.rr..',
    '..rrrroooorrrr..',
    '.rrroooyyoorrrr.',
    '.rroooyyyyoorrr.',
    'rrrooyyllyyoorrr',
    'rrooyyllllyyoorr',
    'rrooyylwwllyyoor',
    '.rroyylwwllyyorr',
    '.rrooyyllyyoorr.',
    '..rrooyyyyoorr..',
    '...RRoooooRRR...',
    '.....RRRRRR.....',
  ]);

  add('snowflake', 'Snowflake', (g) => {
    const c = 7;
    const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    dirs.forEach(([dx, dy]) => {
      for (let k = 1; k <= 7; k++) put(g, c + dx * k, c + dy * k, k >= 6 ? 'b' : 'i');
      if (dx === 0 || dy === 0) {
        const px = dy, py = dx; // perpendicular
        put(g, c + dx * 5 + px, c + dy * 5 + py, 'i'); put(g, c + dx * 5 - px, c + dy * 5 - py, 'i');
        put(g, c + dx * 6 + px * 2, c + dy * 6 + py * 2, 'b'); put(g, c + dx * 6 - px * 2, c + dy * 6 - py * 2, 'b');
      }
    });
    lay(g, 6, 6, ['www', 'wjw', 'www']);
  });

  add('droplet', 'Water drop', (g) => {
    each(g, (px, py) => {
      let inside;
      if (py < 9.5) { const hw = 5.2 * Math.pow(Math.max(0, py - 0.2) / 9.3, 1.25); inside = Math.abs(px - 7) <= hw; }
      else inside = Math.hypot(px - 7, py - 9.5) <= 5.4;
      if (!inside) return null;
      const s = ((px - 7) * 0.7 + (py - 10) * 0.6) / 5.4;
      return s < -0.45 ? 'i' : s > 0.35 ? 'B' : 'b';
    });
    lay(g, 4, 8, ['w', 'ww', 'w']);
  });

  add('note', 'Music notes', [
    '..........uuvvvV',
    '......uuvvvvvvvV',
    '......uvvvvvVVvV',
    '......uvVVV...uV',
    '......uv......uV',
    '......uv......uV',
    '......uv......uV',
    '......uv......uV',
    '......uv...uuvvV',
    '......uv..uvvvvV',
    '..uuvvvv..vvvvVV',
    '.uvvvvvv..VvvVV.',
    '.vvvvvvV...VVV..',
    '.VvvvvVV........',
    '..VVVV..........',
  ]);

  add('anchor', 'Anchor', [
    '......WWee......',
    '.....We..eE.....',
    '.....We..eE.....',
    '......WeeE......',
    '...WWWWeeEEEEE..',
    '...eeeeWeeEEE...',
    '.......We.......',
    '.......We.......',
    '.WW....We....eE.',
    '.WWe...We...eEE.',
    '..We...We...eE..',
    '..WWe..We..eEE..',
    '...WWeeWeeeEE...',
    '....WWeeeeEE....',
    '......EEEE......',
  ]);

  add('umbrella', 'Umbrella', (g) => {
    each(g, (px, py) => {
      if (py > 8.2) return null;
      const dx = (px - 8) / 7.6, dy = (py - 8.2) / 7.4;
      if (dx * dx + dy * dy > 1) return null;
      if (py > 7 && Math.abs(((px - 8) % 3.8 + 3.8) % 3.8 - 1.9) < 0.9) return null;
      const a = Math.atan2(py - 8.2, px - 8), sector = Math.floor((a + Math.PI) / (Math.PI / 5));
      const base = sector % 2 ? 'm' : 'P';
      return dx * 0.6 + dy * 0.8 < -0.75 ? (base === 'm' ? 'P' : 'w') : base;
    });
    put(g, 7, 0, 'e'); put(g, 8, 0, 'E');
    for (let y = 8; y <= 13; y++) { put(g, 7, y, 't'); put(g, 8, y, 'n'); }
    lay(g, 3, 13, ['n...tn', 'nt.tn', '.nnn']);
  });

  add('gift', 'Gift box', [
    '...rrr....rrr...',
    '..rpprr..rrppr..',
    '..rr..rrrr..rr..',
    '...rrrrrrrrrr...',
    'LLLLLLprrRLLLLLg',
    'LgggggprrRgggggG',
    'GGGGGGRRRRGGGGGG',
    '.LggggprrRggggG.',
    '.LggggprrRggggG.',
    '.LggggprrRggggG.',
    '.LggggprrRggggG.',
    '.LggggprrRggggG.',
    '.LggggprrRggggG.',
    '.GGGGGRRRRGGGGG.',
  ]);

  add('crab', 'Crab', [
    '.rr..........rr.',
    'rpRr........rpRr',
    'rr.r.wk..kw.r.rr',
    '.rrr.ww..ww.rrr.',
    '...r..r..r..r...',
    '...rrprrrrrrrR..',
    '..rprrrrrrrrrrR.',
    '..rprrrrrrrrrrR.',
    '..rrrrkrrrrkrrR.',
    '...RrrrkkkkrrR..',
    '..r.RRRRRRRRR.r.',
    '.r..r.r..r.r..r.',
  ]);

  add('octopus', 'Octopus', [
    '.....PPmmmm.....',
    '...PPPmmmmmmM...',
    '..PPmmmmmmmmmM..',
    '..PmmmmmmmmmmM..',
    '.PmmwkmmmmwkmmM.',
    '.PmmkkmmmmkkmmM.',
    '.mmmmmmmmmmmmmM.',
    '.mmmPmmMMmmPmMM.',
    '..mmmmmmmmmmmM..',
    '.mmMmmMmmMmmMmM.',
    'mm.mm.mm.mm.mm.M',
    'm..m..m..m..m..M',
    '.m..m..m..m..mM.',
  ]);

  add('chick', 'Chick', [
    '.......lY.......',
    '......l..Y......',
    '.....llyyyY.....',
    '...llyyyyyyYY...',
    '..llyyyyyyyyyY..',
    '..lykkyyyykkyY..',
    '.lyykwyyyykwyyY.',
    '.lyyyyyooyyyyyY.',
    '.lyyypyoOyypyyY.',
    'lyyyyyyyyyyyyyyY',
    'lyyyyyyyyyyyyyyY',
    '.lYyyyyyyyyyyYY.',
    '..YYyyyyyyyyYY..',
    '....YYYYYYYY....',
    '.....o....o.....',
    '....ooo..ooo....',
  ]);

  add('bunny', 'Bunny', [
    '...ww......ww...',
    '..wPPw....wPPu..',
    '..wPPw....wPPu..',
    '..wPPw....wPPu..',
    '..wPPw....wPPu..',
    '..wwPw....wPuu..',
    '...wwww..wwuu...',
    '..wwwwwwwwwwuu..',
    '.wwwwwwwwwwwwuu.',
    '.wwkwwwwwwkwwuu.',
    '.wwkwwwPwwkwwuu.',
    '.wPwwwkwkwwwPuu.',
    '..wwwwwwwwwwuu..',
    '...uuuuuuuuuu...',
  ]);

  add('bee', 'Bee', (g) => {
    ell(g, 3.8, 6.2, 3.3, 3.6, sh('w', 'j', 'i', -0.3, 0.5));
    ell(g, 12.2, 6.2, 3.3, 3.6, sh('w', 'j', 'i', -0.3, 0.5));
    ell(g, 8, 10.2, 4.9, 5.6, (dx, dy, x, y) => {
      const stripe = y === 9 || y === 10 || y === 13;
      const s = dx * 0.66 + dy * 0.75;
      if (stripe) return s < -0.5 ? 'E' : 'K';
      return s < -0.45 ? 'l' : s > 0.42 ? 'Y' : 'y';
    });
    ell(g, 8, 4.2, 3.2, 2.9, sh('E', 'K', 'K'));
    lay(g, 6, 3, ['w..w']); lay(g, 5, 0, ['K....K', '.K..K']);
    put(g, 7, 15, 'K'); put(g, 8, 15, 'K');
  });

  add('ladybug', 'Ladybug', (g) => {
    ell(g, 7.5, 3.4, 3.4, 2.8, sh('E', 'K', 'K'));
    lay(g, 5, 2, ['w...w']);
    ell(g, 7.5, 9.6, 6.6, 6.1, sh('p', 'r', 'R', -0.5, 0.4));
    for (let y = 4; y < 16; y++) if (g[y][7] !== '.') put(g, 7, y, 'K');
    [[3, 7], [4, 7], [3, 8], [4, 8], [10, 7], [11, 7], [10, 8], [11, 8], [4, 11], [5, 11], [4, 12], [5, 12], [9, 11], [10, 11], [9, 12], [10, 12], [2, 10], [12, 10]].forEach(([x, y]) => put(g, x, y, 'K'));
    put(g, 3, 5, 'w');
  });

  add('butterfly', 'Butterfly', [
    'cc....K..K....cc',
    'cjc....KK....cjC',
    'cjwcc..KK..ccjjC',
    'cjyycc.KK.ccyYcC',
    'cjyyccCKKCccyYCC',
    '.cjycccKKcccyCC.',
    '..cccCCKKCCccC..',
    '...CCCCKKCCCC...',
    '...PmmMKKMmmM...',
    '..PPmmmKKmmmMM..',
    '..PmymmKKmmymM..',
    '..PmmmmKKmmmmM..',
    '...MmmMKKMmmM...',
    '....MM.KK.MM....',
  ]);

  add('penguin', 'Penguin', (g) => {
    ell(g, 7.5, 8.4, 6.2, 7.4, sh('b', 'B', 'B', -0.55));
    ell(g, 7.5, 10, 4.2, 5.4, sh('w', 'w', 'W', -2, 0.45));
    lay(g, 4, 4, ['wkkwkkw']);
    lay(g, 6, 6, ['ooo', '.O']);
    lay(g, 3, 15, ['oo....oo']);
    lay(g, 0, 8, ['B', 'BB', 'BB', 'B']); lay(g, 14, 8, ['B', 'BB', 'BB', 'B']);
  });

  add('planet', 'Ringed planet', (g) => {
    const A = -0.42, ca = Math.cos(A), sa = Math.sin(A);
    const ring = (front) => (px, py) => {
      const x = px - 8, y = py - 8, u = x * ca + y * sa, v = -x * sa + y * ca;
      const o = (u / 8.3) ** 2 + (v / 3.1) ** 2, i = (u / 6.1) ** 2 + (v / 1.5) ** 2;
      if (o > 1 || i <= 1 || (v > 0) !== front) return null;
      return u < -3 ? 'u' : u > 4 ? 'V' : 'v';
    };
    each(g, ring(false));
    ell(g, 8, 8, 5.6, 5.6, (dx, dy, x, y) => {
      const s = dx * 0.66 + dy * 0.75, band = (x - y + 20) % 5 === 0;
      return s < -0.5 ? 'q' : s > 0.42 ? 'O' : band ? 'q' : 'o';
    });
    each(g, ring(true));
    put(g, 5, 4, 'w'); put(g, 6, 4, 'q');
  });

  add('watermelon', 'Watermelon', (g) => {
    each(g, (px, py) => {
      if (py < 3) return null;
      const r = Math.hypot((px - 8) / 8.1, (py - 3) / 10.6);
      if (r > 1) return null;
      if (r > 0.86) return py > 9 ? 'G' : 'g';
      if (r > 0.76) return 'a';
      return px < 5.5 && py < 7 ? 'p' : 'r';
    });
    for (let x = 0; x < 16; x++) if (g[3][x] === 'r' || g[3][x] === 'p') put(g, x, 3, 'p');
    [[5, 5], [8, 6], [11, 5], [6, 8], [10, 8], [8, 10], [4, 7], [12, 7]].forEach(([x, y]) => put(g, x, y, 'K'));
  });

  add('magnet', 'Magnet', (g) => {
    each(g, (px, py) => {
      const d = Math.hypot(px - 8, py - 7.2);
      const inArc = py <= 7.2 && d <= 7.2 && d >= 3.1;
      const inArm = py > 7.2 && py < 15 && Math.abs(px - 8) <= 7.2 && Math.abs(px - 8) >= 3.1;
      if (!inArc && !inArm) return null;
      if (py > 11.5) return px < 8 ? (px < 2.5 ? 'w' : 'W') : (px > 13.5 ? 'E' : 'e');
      const s = ((px - 8) * 0.6 + (py - 7.2) * 0.8) / 7.2;
      return (px - 8 < 0 && Math.abs(px - 8) > 5.6) || s < -0.55 ? 'p' : (px > 8 && Math.abs(px - 8) < 4.2) || s > 0.6 ? 'R' : 'r';
    });
  });

  /* ---------- register ---------- */
  FM.decks.register({
    id: 'pixel',
    name: 'Pixel Quest',
    blurb: 'Chunky retro sprites with a glowing 8-bit soul.',
    accent: '#7c6cff',
    faceBg: 'radial-gradient(circle at 50% 36%, #3b3a8f 0%, #262463 52%, #17153f 100%)',
    fullBleed: false,
    build() {
      return SPR.map(([key, label, def]) => {
        let g;
        if (typeof def === 'function') { g = grid(); def(g); } else { g = grid(); lay(g, 0, 0, def); }
        return { key, label, svg: render(g) };
      });
    },
  });
})();
