'use strict';
/*
 * Door Greeter Simulator — the storefront scene (D10).
 * A side view of the Cheep-Mart exit: sliding doors, the queue behind the
 * glass, the cart corral, the maroon sedan, and the customer walking up to
 * the podium. Presentation only — it observes main.js, never the engine.
 *
 * Internal resolution 240×64, CSS-scaled with image-rendering: pixelated.
 */
(function () {

  const W = 240;
  const H = 64;
  const GROUND = 58;

  const DOOR_L = 28;
  const DOOR_R = 56;
  const SPAWN_X = 30;
  const PODIUM_STOP = 72; // body left edge when standing at the podium

  const COLORS = {
    sky: '#c8d4cc',
    skyLow: '#dde5da',
    asphalt: '#8f8b82',
    sidewalk: '#a8a49a',
    wall: '#b5bab2',
    wallShade: '#a3a89f',
    roof: '#3d4348',
    signBlue: '#1e3a5f',
    signEdge: '#152a46',
    yellow: '#ffd23f',
    glass: '#2c3944',
    glassLite: '#3d4e5c',
    frame: '#6e7570',
    silhouette: '#161e25',
    podium: '#6b4a2f',
    podiumTop: '#8a6240',
    corral: '#7d8288',
    cart: '#9aa0a6',
    cone: '#e07020',
    sedan: '#6e2431',
    sedanDark: '#4f1a24',
    banner: '#f4f1e6',
    ink: '#262019',
  };

  let canvas = null;
  let ctx = null;
  let sprites = null;
  let started = false;

  let current = null;   // { look, faceKey, x, flush, mode, modeUntil, hopUntil }
  let leavers = [];     // same shape + dir
  let doorOpen = 0;
  let lastTs = 0;

  function makePerson(look) {
    return { look, faceKey: 'waiting', x: SPAWN_X, flush: 0, mode: 'enter', dir: 1 };
  }

  function init(c) {
    canvas = c;
    ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    sprites = window.DGS_SPRITES;
    if (!started) {
      started = true;
      requestAnimationFrame(loop);
    }
  }

  function reset() {
    current = null;
    leavers = [];
  }

  // New customer walks in; whoever is at the podium heads out.
  function setCustomer(look) {
    if (current) {
      current.mode = 'leave';
      // flagged customers trudge back into the store; approved head for the lot
      current.dir = current.lastAction === 'flag' ? -1 : 1;
      leavers.push(current);
    }
    // rAF suspends in hidden tabs while game timers keep running; cap the
    // backlog so a long-backgrounded shift doesn't resume as a stampede
    if (leavers.length > 4) leavers = leavers.slice(-4);
    current = makePerson(look);
  }

  function react(action, faceKey) {
    if (!current) return;
    current.lastAction = action;
    current.faceKey = faceKey || current.faceKey;
    const now = performance.now();
    if (action === 'flag') {
      current.mode = 'fume'; // shake + flush (D12)
      current.fumeStart = now;
    } else {
      current.mode = 'hop';
      current.hopStart = now;
    }
  }

  // ---------- update ----------

  function update(ts, dt) {
    const walkSpeed = 26; // px/s

    if (current) {
      if (current.mode === 'enter') {
        current.x += walkSpeed * dt;
        if (current.x >= PODIUM_STOP) {
          current.x = PODIUM_STOP;
          current.mode = 'idle';
        }
      } else if (current.mode === 'fume') {
        const t = (ts - current.fumeStart) / 900;
        current.flush = Math.min(1, t);
      }
    }

    for (const p of leavers) {
      p.x += p.dir * walkSpeed * 1.2 * dt;
    }
    leavers = leavers.filter((p) => p.x > -30 && p.x < W + 10);

    // doors slide when anyone is in the doorway
    const doorTraffic =
      (current && current.mode === 'enter' && current.x < DOOR_R + 6) ||
      leavers.some((p) => p.dir === -1 && p.x < DOOR_R + 10);
    const target = doorTraffic ? 1 : 0;
    doorOpen += (target - doorOpen) * Math.min(1, dt * 7);
  }

  // ---------- render ----------

  function text(str, x, y, color, size) {
    ctx.fillStyle = color;
    ctx.font = `bold ${size || 8}px monospace`;
    ctx.textBaseline = 'top';
    ctx.fillText(str, x, y);
  }

  function box(x0, y0, x1, y1, c) {
    ctx.fillStyle = c;
    ctx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  }

  function drawBackdrop(ts) {
    // sky over the lot
    box(0, 0, W - 1, GROUND, COLORS.sky);
    box(0, 26, W - 1, GROUND, COLORS.skyLow);
    // ground
    box(0, GROUND, W - 1, H - 1, COLORS.sidewalk);
    box(152, GROUND, W - 1, H - 1, COLORS.asphalt);
    box(0, GROUND, W - 1, GROUND, '#6f6b62');

    // store facade
    box(0, 0, 152, GROUND - 1, COLORS.wall);
    box(0, 0, 152, 2, COLORS.roof);
    box(148, 0, 152, GROUND - 1, COLORS.wallShade);

    // sign
    box(18, 5, 134, 19, COLORS.signBlue);
    box(18, 18, 134, 19, COLORS.signEdge);
    text('CHEEP', 26, 8, COLORS.yellow, 10);
    // the star has a loose ballast and everyone has stopped reporting it
    const starOn = ((ts / 800) | 0) % 7 !== 0;
    text('✦', 62, 8, starOn ? '#ffffff' : '#3d5578', 10);
    text('MART', 74, 8, COLORS.yellow, 10);

    // banner
    box(64, 22, 146, 27, COLORS.banner);
    text('EVERY RECEIPT IS A PROMISE', 66, 22, COLORS.ink, 5);

    // window strip with the queue behind the glass
    box(64, 30, 146, 48, COLORS.frame);
    box(66, 32, 144, 46, COLORS.glass);
    box(66, 32, 144, 34, COLORS.glassLite);
    drawQueueSilhouettes(ts);

    // doors
    box(DOOR_L - 3, 22, DOOR_R + 3, GROUND - 1, COLORS.frame);
    box(DOOR_L, 25, DOOR_R, GROUND - 1, COLORS.glass);
    text('EXIT', 34, 25, '#c8d4cc', 6);
    const slide = Math.round(doorOpen * 11);
    const mid = (DOOR_L + DOOR_R) >> 1;
    box(DOOR_L - slide, 28, mid - 1 - slide, GROUND - 1, COLORS.glassLite);
    box(mid + 1 + slide, 28, DOOR_R + slide, GROUND - 1, COLORS.glassLite);
    box(mid - slide, 28, mid - slide, GROUND - 1, COLORS.frame);
    box(mid + slide, 28, mid + slide, GROUND - 1, COLORS.frame);

    // podium
    box(100, 46, 114, GROUND - 1, COLORS.podium);
    box(99, 44, 115, 46, COLORS.podiumTop);
    text('RECEIPT', 101, 48, COLORS.banner, 4);
    text('CHECK', 102, 52, COLORS.banner, 4);
  }

  function drawQueueSilhouettes(ts) {
    const shuffle = ((ts / 1200) | 0) % 2;
    ctx.fillStyle = COLORS.silhouette;
    // one with a tire held overhead
    silhouette(74 + shuffle, 36);
    ctx.strokeStyle = COLORS.silhouette;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(77 + shuffle, 34, 3.5, 0, Math.PI * 2);
    ctx.stroke();
    // one ordinary, pushing a cart handle
    silhouette(94 - shuffle, 36);
    box(99 - shuffle, 40, 104 - shuffle, 41, COLORS.silhouette);
    // one with an improbable stack of boxes
    silhouette(118 + shuffle, 36);
    box(116 + shuffle, 28, 124 + shuffle, 30, COLORS.silhouette);
    box(117 + shuffle, 31, 123 + shuffle, 33, COLORS.silhouette);
    box(118 + shuffle, 34, 122 + shuffle, 35, COLORS.silhouette);
  }

  function silhouette(x, y) {
    box(x + 1, y, x + 4, y + 3, COLORS.silhouette);       // head
    box(x, y + 4, x + 5, y + 10, COLORS.silhouette);      // body
  }

  function drawCart(x, y, scale) {
    const s = scale || 1;
    box(x, y, x + Math.round(8 * s), y + Math.round(4 * s), COLORS.cart);
    box(x + Math.round(8 * s), y - Math.round(2 * s), x + Math.round(9 * s), y + Math.round(4 * s), COLORS.cart);
    ctx.fillStyle = '#4a4a4a';
    ctx.fillRect(x + 1, y + Math.round(5 * s), 2, 2);
    ctx.fillRect(x + Math.round(6 * s), y + Math.round(5 * s), 2, 2);
  }

  function drawLot(ts) {
    // parking lines
    for (const lx of [162, 186, 210, 234]) {
      box(lx, GROUND + 1, lx + 1, H - 1, '#d8d4c8');
    }

    // cart corral
    box(156, 38, 194, 39, COLORS.corral);
    box(156, 38, 157, GROUND - 1, COLORS.corral);
    box(193, 38, 194, GROUND - 1, COLORS.corral);
    text('CARTS', 161, 33, COLORS.ink, 5);
    drawCart(161, 50);
    drawCart(167, 50);
    drawCart(173, 50);
    // the cone that guards nothing
    box(151, 54, 153, GROUND - 1, COLORS.cone);
    box(150, GROUND - 2, 154, GROUND - 1, COLORS.cone);

    // the maroon sedan (its owner has been asked to stop crying)
    box(202, 46, 234, 54, COLORS.sedan);
    box(208, 41, 228, 46, COLORS.sedan);
    box(210, 42, 226, 45, COLORS.glassLite);
    box(202, 54, 234, 55, COLORS.sedanDark);
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(206, 54, 4, 4);
    ctx.fillRect(226, 54, 4, 4);
    // the cart on its roof. nobody knows.
    drawCart(212, 36, 0.8);
    // the figure standing beside it, processing
    box(197, 42, 200, 45, '#e8b88a');
    box(196, 46, 201, 55, '#3d4348');

    // pigeon on duty
    const hop = ((ts / 650) | 0) % 2;
    box(180, GROUND - 3 - hop, 182, GROUND - 2 - hop, '#7d8288');
    box(182, GROUND - 4 - hop, 183, GROUND - 3 - hop, '#7d8288');

    // the runaway cart, forever
    const runX = W + 30 - ((ts / 55) % (W + 160));
    drawCart(Math.round(runX), 49);
  }

  function drawPerson(ts, p) {
    const moving = p.mode === 'enter' || p.mode === 'leave';
    const walkFrame = moving ? ((ts / 140) | 0) % 2 : 0;
    let ox = Math.round(p.x);
    let oy = GROUND - 48;
    if (p.mode === 'fume') {
      ox += Math.round(Math.sin(ts * 0.09) * 1.5);
      oy += ((ts / 60) | 0) % 2 ? 0 : -1; // seething
    } else if (p.mode === 'hop') {
      const t = (ts - p.hopStart) / 260;
      if (t < 1) oy -= Math.round(Math.sin(t * Math.PI) * 3);
      else p.mode = 'idle';
    }
    const grid = sprites.buildBodyGrid(p.look, {
      faceKey: p.faceKey,
      walkFrame,
      flush: p.flush,
    });
    sprites.drawGridToCtx(ctx, grid, ox, oy);
  }

  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    update(ts, dt);

    ctx.clearRect(0, 0, W, H);
    drawBackdrop(ts);
    drawLot(ts);
    for (const p of leavers) drawPerson(ts, p);
    if (current) drawPerson(ts, current);

    requestAnimationFrame(loop);
  }

  const api = { init, reset, setCustomer, react };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.DGS_SCENE = api;
})();
