'use strict';
/*
 * Door Greeter Simulator — pixel people.
 * One parameterized base sprite per customer; only the expression swaps
 * (PRD §7). Faces are 24×24 grids, full bodies 24×48. Deliberately
 * low-effort pixel. That is the aesthetic and it is a feature.
 *
 * Everything here is pure grid math until the final canvas blit, so the
 * builders are node-testable.
 */
(function () {

  const FW = 24, FH = 24;   // face grid
  const BW = 24, BH = 48;   // body grid
  const OUTLINE = '#241c17';
  const FLUSH_RED = '#d84040';
  const CENSOR_COLORS = ['#9a9a9a', '#c4c4c4'];

  // eyes/mouth recipes per PRD §7 face state
  const EXPRESSIONS = {
    waiting: { eyes: 'normal', mouth: 'flat' },
    approvedNormal: { eyes: 'normal', mouth: 'smile' },
    approvedSmug: { eyes: 'lidded', mouth: 'smirk' },
    flaggedOffended: { eyes: 'wide', mouth: 'longflat' },
    flaggedCaught: { eyes: 'averted', mouth: 'grimace' },
    flaggedConfused: { eyes: 'brow', mouth: 'o' },
  };

  function clamp255(v) {
    return Math.max(0, Math.min(255, Math.round(v)));
  }

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const r = clamp255(((n >> 16) & 255) * f);
    const g = clamp255(((n >> 8) & 255) * f);
    const b = clamp255((n & 255) * f);
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
  }

  function mixColor(hexA, hexB, t) {
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const ch = (sa, sb) => clamp255(sa + (sb - sa) * t);
    const r = ch((a >> 16) & 255, (b >> 16) & 255);
    const g = ch((a >> 8) & 255, (b >> 8) & 255);
    const bl = ch(a & 255, b & 255);
    return `#${((r << 16) | (g << 8) | bl).toString(16).padStart(6, '0')}`;
  }

  function makeGrid(w, h) {
    return Array.from({ length: h }, () => new Array(w).fill(null));
  }

  function px(grid, x, y, c) {
    if (y >= 0 && y < grid.length && x >= 0 && x < grid[0].length) grid[y][x] = c;
  }

  function rect(grid, x0, y0, x1, y1, c) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) px(grid, x, y, c);
  }

  // The angrier they get, the redder the skin (D12).
  function flushedLook(look, flush) {
    if (!flush) return look;
    return Object.assign({}, look, { skin: mixColor(look.skin, FLUSH_RED, 0.65 * flush) });
  }

  function drawHead(grid, look) {
    // shoulders + shirt
    rect(grid, 1, 20, 22, 23, look.shirt);
    rect(grid, 1, 20, 22, 20, shade(look.shirt, 1.25));
    // neck
    rect(grid, 10, 18, 13, 20, shade(look.skin, 0.85));
    // head with outline and clipped corners
    rect(grid, 5, 4, 18, 19, OUTLINE);
    rect(grid, 6, 5, 17, 18, look.skin);
    for (const [x, y] of [[5, 4], [18, 4], [5, 19], [18, 19]]) px(grid, x, y, null);
    // cheek shading
    rect(grid, 6, 16, 7, 17, shade(look.skin, 0.92));
    rect(grid, 16, 16, 17, 17, shade(look.skin, 0.92));
  }

  function drawHair(grid, look) {
    const c = look.hairColor;
    switch (look.hair) {
      case 'bald':
        px(grid, 8, 6, shade(look.skin, 1.15)); // the shine
        break;
      case 'flat':
        rect(grid, 5, 3, 18, 6, c);
        rect(grid, 5, 7, 6, 9, c);
        rect(grid, 17, 7, 18, 9, c);
        break;
      case 'bun':
        rect(grid, 5, 3, 18, 6, c);
        rect(grid, 5, 7, 6, 10, c);
        rect(grid, 17, 7, 18, 10, c);
        rect(grid, 9, 0, 14, 2, c);
        rect(grid, 10, 0, 13, 0, shade(c, 1.3));
        break;
      case 'cap':
        rect(grid, 5, 2, 18, 6, c);
        rect(grid, 2, 6, 21, 6, shade(c, 0.8)); // brim
        rect(grid, 5, 2, 18, 2, shade(c, 1.2));
        break;
      case 'long':
        rect(grid, 5, 3, 18, 6, c);
        rect(grid, 4, 6, 6, 17, c);
        rect(grid, 17, 6, 19, 17, c);
        break;
      case 'spiky':
        rect(grid, 5, 4, 18, 5, c);
        for (const sx of [5, 8, 11, 14, 17]) {
          px(grid, sx, 3, c);
          px(grid, sx, 2, c);
          px(grid, sx + 1, 3, c);
        }
        break;
    }
  }

  function drawAccessory(grid, look) {
    if (look.accessory === 'beard') {
      const c = look.hairColor;
      rect(grid, 6, 13, 7, 18, c);
      rect(grid, 16, 13, 17, 18, c);
      rect(grid, 6, 17, 17, 19, c);
      rect(grid, 8, 20, 15, 21, c); // it continues past the chin
    }
  }

  function drawGlasses(grid) {
    const c = '#2b2b2b';
    for (const ox of [8, 13]) {
      rect(grid, ox, 10, ox + 2, 10, c);
      rect(grid, ox, 12, ox + 2, 12, c);
      px(grid, ox, 11, c);
      px(grid, ox + 2, 11, c);
    }
    px(grid, 11, 11, c);
    px(grid, 12, 11, c);
    px(grid, 7, 11, c);
    px(grid, 16, 11, c);
  }

  function drawEyes(grid, style, look) {
    const dark = '#1c1c1c';
    const white = '#f4f4f4';
    if (look.wideEyes && (style === 'normal' || style === 'brow')) style = 'wide';
    switch (style) {
      case 'normal':
        rect(grid, 9, 11, 10, 11, dark);
        rect(grid, 13, 11, 14, 11, dark);
        break;
      case 'wide':
        rect(grid, 8, 10, 10, 12, white);
        rect(grid, 13, 10, 15, 12, white);
        px(grid, 9, 11, dark);
        px(grid, 14, 11, dark);
        break;
      case 'lidded':
        rect(grid, 9, 10, 10, 10, dark);
        rect(grid, 13, 10, 14, 10, dark);
        px(grid, 10, 11, dark);
        px(grid, 13, 11, dark);
        break;
      case 'averted': // caught: looking anywhere but at you
        rect(grid, 8, 11, 10, 11, white);
        rect(grid, 13, 11, 15, 11, white);
        px(grid, 8, 11, dark);
        px(grid, 13, 11, dark);
        break;
      case 'brow': // one eyebrow raised
        rect(grid, 9, 11, 10, 11, dark);
        rect(grid, 13, 11, 14, 11, dark);
        rect(grid, 13, 9, 15, 9, dark);
        rect(grid, 8, 10, 10, 10, dark);
        break;
    }
  }

  function drawMouth(grid, style) {
    const dark = '#3a1f1f';
    const white = '#f4f4f4';
    switch (style) {
      case 'flat':
        rect(grid, 10, 16, 13, 16, dark);
        break;
      case 'smile':
        px(grid, 9, 15, dark);
        px(grid, 14, 15, dark);
        rect(grid, 10, 16, 13, 16, dark);
        break;
      case 'smirk':
        rect(grid, 11, 16, 14, 16, dark);
        px(grid, 15, 15, dark);
        break;
      case 'longflat': // the 😐
        rect(grid, 8, 16, 15, 16, dark);
        break;
      case 'grimace':
        rect(grid, 9, 15, 14, 16, dark);
        for (const tx of [10, 12, 14]) px(grid, tx, 15, white);
        for (const tx of [9, 11, 13]) px(grid, tx, 16, white);
        break;
      case 'o':
        px(grid, 11, 15, dark);
        px(grid, 12, 15, dark);
        rect(grid, 10, 16, 13, 16, dark);
        rect(grid, 11, 16, 12, 16, '#6b3535');
        px(grid, 11, 17, dark);
        px(grid, 12, 17, dark);
        break;
    }
  }

  function drawFaceInto(grid, look, faceKey) {
    const expr = EXPRESSIONS[faceKey] || EXPRESSIONS.waiting;
    drawHead(grid, look);
    drawHair(grid, look);
    drawAccessory(grid, look);
    drawEyes(grid, expr.eyes, look);
    if (look.accessory === 'glasses') drawGlasses(grid);
    drawMouth(grid, expr.mouth);
  }

  function buildFaceGrid(look0, faceKey, flush) {
    const f = flush || 0;
    const look = flushedLook(look0, f);
    const grid = makeGrid(FW, FH);
    drawFaceInto(grid, look, faceKey);
    if (f > 0.35) {
      // blotchy cheeks past the point of composure
      const blotch = mixColor(look.skin, '#c22f2c', 0.55);
      rect(grid, 6, 13, 8, 14, blotch);
      rect(grid, 15, 13, 17, 14, blotch);
    }
    return grid;
  }

  // Full body: face pipeline on top, torso/arms/legs below (D11).
  function buildBodyGrid(look0, opts) {
    opts = opts || {};
    const flush = opts.flush || 0;
    const look = flushedLook(look0, flush);
    const grid = makeGrid(BW, BH);
    drawFaceInto(grid, look, opts.faceKey || 'waiting');

    // torso
    rect(grid, 4, 24, 19, 33, look.shirt);
    rect(grid, 4, 33, 19, 33, shade(look.shirt, 0.85));
    // arms: sleeves then hands
    rect(grid, 2, 21, 3, 31, look.shirt);
    rect(grid, 20, 21, 21, 31, look.shirt);
    rect(grid, 2, 32, 3, 33, look.skin);
    rect(grid, 20, 32, 21, 33, look.skin);
    // belt
    rect(grid, 4, 34, 19, 34, shade(look.pants, 0.65));

    // legs (two-frame walk cycle: stance vs stride)
    const stride = opts.walkFrame === 1;
    const legTop = 35;
    const legBottom = 45;
    const pantsBottom = look.shorts ? 39 : legBottom;
    const leftX = stride ? [5, 9] : [6, 10];
    const rightX = stride ? [14, 18] : [13, 17];
    rect(grid, leftX[0], legTop, leftX[1], pantsBottom, look.pants);
    rect(grid, rightX[0], legTop, rightX[1], pantsBottom, look.pants);
    if (look.shorts) {
      rect(grid, leftX[0] + 1, pantsBottom + 1, leftX[1] - 1, legBottom, look.skin);
      rect(grid, rightX[0] + 1, pantsBottom + 1, rightX[1] - 1, legBottom, look.skin);
    }
    // shoes
    rect(grid, leftX[0], 46, leftX[1] + (stride ? 1 : 0), 47, look.shoes);
    rect(grid, rightX[0] - (stride ? 1 : 0), 46, rightX[1], 47, look.shoes);

    // Censor mosaic, always last, never explained (D11).
    if (look0.censor) {
      const z = look0.censor;
      for (let y = z.y0; y <= z.y1; y++) {
        for (let x = z.x0; x <= z.x1; x++) {
          px(grid, x, y, CENSOR_COLORS[(((x >> 1) + (y >> 1)) % 2 + 2) % 2]);
        }
      }
    }
    return grid;
  }

  function blitGrid(canvas, grid) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const gw = grid[0].length;
    const gh = grid.length;
    const cell = Math.max(1, Math.floor(Math.min(canvas.width / gw, canvas.height / gh)));
    const offX = Math.floor((canvas.width - cell * gw) / 2);
    const offY = Math.floor((canvas.height - cell * gh) / 2);
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        if (grid[y][x] == null) continue; // null is the empty sentinel; '#000000' is a color
        ctx.fillStyle = grid[y][x];
        ctx.fillRect(offX + x * cell, offY + y * cell, cell, cell);
      }
    }
  }

  // 1:1 blit for composing people into the scene canvas.
  function drawGridToCtx(ctx, grid, ox, oy) {
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[0].length; x++) {
        if (grid[y][x] == null) continue;
        ctx.fillStyle = grid[y][x];
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }

  function drawFace(canvas, look, faceKey, flush) {
    blitGrid(canvas, buildFaceGrid(look, faceKey, flush));
  }

  function drawBody(canvas, look, opts) {
    blitGrid(canvas, buildBodyGrid(look, opts));
  }

  const api = {
    drawFace,
    drawBody,
    buildFaceGrid,
    buildBodyGrid,
    drawGridToCtx,
    mixColor,
    EXPRESSIONS,
    CENSOR_COLORS,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.DGS_SPRITES = api;
})();
