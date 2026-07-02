'use strict';
/*
 * Door Greeter Simulator — DOM wiring and shift flow.
 * No game rules live here: engine.js decides, data.js speaks, sprites.js
 * draws. This file just moves the podium around them.
 */
(function () {
  const E = window.DGS_ENGINE;
  const D = window.DGS_DATA;
  const S = window.DGS_SPRITES;
  const SCENE = window.DGS_SCENE;

  const POOLS = { rankBands: D.RANK_BANDS, zingers: D.ZINGERS };

  // Hold the reaction long enough to actually read the punchline.
  function reactionDuration(line) {
    return Math.min(3400, Math.max(1500, 900 + line.length * 30));
  }

  const $ = (id) => document.getElementById(id);

  const screens = {
    title: $('screen-title'),
    shift: $('screen-shift'),
    report: $('screen-report'),
  };

  const el = {
    scene: $('scene'),
    face: $('face'),
    counter: $('customer-counter'),
    name: $('customer-name'),
    gimmick: $('customer-gimmick'),
    bubble: $('bubble'),
    cartItems: $('cart-items'),
    receipt: $('receipt'),
    stamp: $('stamp'),
    approve: $('btn-approve'),
    flag: $('btn-flag'),
    clockIn: $('btn-clock-in'),
    clockOut: $('btn-clock-out'),
    again: $('btn-again'),
    save: $('btn-save'),
    reportCard: $('report-card'),
  };

  const customersById = {};
  for (const c of D.CUSTOMERS) customersById[c.id] = c;

  let ledger = E.makeLedger();
  let history = [];
  let currentCart = null;
  let currentCustomer = null;
  let locked = false;
  let reactionTimer = null;
  let lastReport = null;

  function showScreen(name) {
    for (const key of Object.keys(screens)) {
      screens[key].classList.toggle('hidden', key !== name);
    }
  }

  function money(n) {
    return n.toFixed(2);
  }

  // ---------- rendering ----------

  function renderCustomer() {
    S.drawFace(el.face, currentCustomer.look, 'waiting');
    el.face.setAttribute('aria-label', `${currentCustomer.name}, waiting`);
    el.name.textContent = currentCustomer.name;
    el.gimmick.textContent = currentCustomer.gimmick;
    el.bubble.classList.add('hidden');
  }

  function renderCart() {
    el.cartItems.innerHTML = '';
    if (currentCart.items.length === 0) {
      const li = document.createElement('li');
      li.className = 'cart-item';
      li.textContent = '(the cart is empty)';
      el.cartItems.appendChild(li);
      return;
    }
    for (const item of currentCart.items) {
      const li = document.createElement('li');
      li.className = 'cart-item';

      const icons = document.createElement('span');
      icons.className = 'icons';
      icons.textContent = item.icon.repeat(Math.min(item.qty, 14));

      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = item.name;

      const qty = document.createElement('span');
      qty.className = 'qty';
      qty.textContent = `×${item.qty}`;

      li.append(icons, name, qty);
      el.cartItems.appendChild(li);
    }
  }

  function renderReceipt() {
    const r = el.receipt;
    r.innerHTML = '';

    const store = document.createElement('div');
    store.className = 'r-store';
    store.textContent = currentCart.storeName;

    const sub = document.createElement('div');
    sub.className = 'r-sub';
    sub.textContent = '1 LOW PRICE BLVD · REG 4 · TIME: SHIFT O’CLOCK';

    r.append(store, sub, rule());

    for (const line of currentCart.receipt) {
      const row = document.createElement('div');
      row.className = 'r-line';
      const name = document.createElement('span');
      name.className = 'r-name';
      name.textContent = `${line.name} ×${line.qty}`;
      const price = document.createElement('span');
      price.textContent = money(line.qty * line.price);
      row.append(name, price);
      r.appendChild(row);
    }

    r.appendChild(rule());

    const total = document.createElement('div');
    total.className = 'r-total';
    const tl = document.createElement('span');
    tl.textContent = 'TOTAL';
    const tv = document.createElement('span');
    tv.textContent = money(E.receiptPrintedTotal(currentCart));
    total.append(tl, tv);
    r.appendChild(total);

    r.appendChild(rule());

    const barcode = document.createElement('div');
    barcode.className = 'r-barcode';
    barcode.textContent = '║│║││║│││║║│║│║││║║│';
    const thanks = document.createElement('div');
    thanks.className = 'r-sub';
    thanks.textContent = 'THANK YOU FOR CHEEPING';
    r.append(barcode, thanks);

    function rule() {
      const d = document.createElement('div');
      d.className = 'r-rule';
      return d;
    }
  }

  function showStamp(action) {
    el.stamp.textContent = action === 'approve' ? 'APPROVED' : 'FLAGGED';
    el.stamp.className = `stamp show ${action === 'approve' ? 'stamp-approve' : 'stamp-flag'}`;
  }

  function hideStamp() {
    el.stamp.className = 'stamp hidden';
  }

  // ---------- flow ----------

  function updateCounter(n) {
    let text = `CUSTOMER #${n}`;
    if (E.TENSION_MODE) text += ` · STRIKES ${E.strikes(ledger)}/3`;
    el.counter.textContent = text;
  }

  function nextCustomer() {
    hideStamp();
    flushToken++; // cancel any in-flight flush animation
    currentCart = E.pickNextCart(D.CARTS, history, Math.random, E.EARLY_WEIGHTS);
    history.push(currentCart.id);
    currentCustomer = customersById[currentCart.customerId];
    updateCounter(ledger.customersProcessed + 1);
    SCENE.setCustomer(currentCustomer.look);
    renderCustomer();
    renderCart();
    renderReceipt();
    setLocked(false);
  }

  function setLocked(v) {
    locked = v;
    el.approve.disabled = v;
    el.flag.disabled = v;
  }

  function decide(action) {
    if (locked || !currentCart) return;
    setLocked(true);
    ledger = E.applyDecision(ledger, currentCart, action);
    updateCounter(ledger.customersProcessed);

    const reaction = E.reactionFor(currentCart, action);
    S.drawFace(el.face, currentCustomer.look, reaction.face);
    el.face.setAttribute('aria-label', `${currentCustomer.name}, ${reaction.face}`);
    el.bubble.textContent = reaction.line;
    el.bubble.classList.remove('hidden');
    showStamp(action);
    SCENE.react(action, reaction.face);
    if (action === 'flag') {
      // D12: they shake, they redden, they remember
      el.face.classList.remove('shake');
      void el.face.offsetWidth; // restart the animation
      el.face.classList.add('shake');
      animateFlush(currentCustomer.look, reaction.face);
    }
    // on stacked layouts the reaction plays at the top — bring it into view
    if (window.innerWidth <= 640) window.scrollTo({ top: 0, behavior: 'smooth' });

    // PRD §12 consequence 2: three strikes and the shift ends itself.
    // (Consequence 3, the patience timer, lands with full tension mode.)
    if (E.TENSION_MODE && E.strikes(ledger) >= 3) {
      reactionTimer = setTimeout(() => clockOut(true), reactionDuration(reaction.line));
      return;
    }
    reactionTimer = setTimeout(nextCustomer, reactionDuration(reaction.line));
  }

  // Redraws the closeup with rising flush; token-guarded so a new customer
  // cancels a stale animation mid-ramp.
  let flushToken = 0;
  function animateFlush(look, faceKey) {
    const token = ++flushToken;
    const start = performance.now();
    const DUR = 900;
    (function step(ts) {
      if (token !== flushToken) return;
      const t = Math.min(1, (ts - start) / DUR);
      S.drawFace(el.face, look, faceKey, t);
      if (t < 1) requestAnimationFrame(step);
    })(start);
  }

  function clockIn() {
    ledger = E.makeLedger();
    history = [];
    lastReport = null;
    SCENE.init(el.scene);
    SCENE.reset();
    showScreen('shift');
    nextCustomer();
  }

  function clockOut(fired) {
    clearTimeout(reactionTimer);
    lastReport = E.buildReport(ledger, Math.random, POOLS);
    renderReport(lastReport, fired === true);
    showScreen('report');
  }

  // ---------- shift report (the actual product) ----------

  function reportRows(report) {
    return [
      ['Customers processed', report.customersProcessed],
      ['Grapes approved', report.grapesApproved],
      ['Actual mismatches caught', report.mismatchesCaught],
      ['Mismatches you missed', report.mismatchesMissed],
      ['False accusations', report.falseAccusations],
    ];
  }

  function renderReport(report, fired) {
    const card = el.reportCard;
    card.innerHTML = '';

    if (fired) {
      const banner = document.createElement('div');
      banner.className = 'rc-fired';
      banner.textContent = 'YOUR EMPLOYMENT AT CHEEP-MART HAS BEEN TERMINATED';
      card.appendChild(banner);
    }

    const head = document.createElement('div');
    head.className = 'rc-head';
    const store = document.createElement('div');
    store.className = 'rc-store';
    store.textContent = 'CHEEP✦MART';
    const title = document.createElement('div');
    title.className = 'rc-title';
    title.textContent = 'SHIFT REPORT';
    head.append(store, title);
    card.appendChild(head);

    const body = document.createElement('div');
    body.className = 'rc-body';

    for (const [label, num] of reportRows(report)) {
      const row = document.createElement('div');
      row.className = 'rc-row';
      const l = document.createElement('span');
      l.textContent = label;
      const n = document.createElement('span');
      n.className = 'rc-num';
      n.textContent = num;
      row.append(l, n);
      body.appendChild(row);
    }

    body.appendChild(divider());

    if (report.judged > 0) {
      const judged = document.createElement('div');
      judged.className = 'rc-judged';
      judged.textContent = `You made ${report.judged} ${report.judged === 1 ? 'person' : 'people'} feel judged.`;
      body.appendChild(judged);
    }

    const zinger = document.createElement('div');
    zinger.className = 'rc-zinger';
    zinger.textContent = report.zinger;
    body.appendChild(zinger);

    body.appendChild(divider());

    const rankLabel = document.createElement('div');
    rankLabel.className = 'rc-rank-label';
    rankLabel.textContent = 'GREETER RANK';
    const rank = document.createElement('div');
    rank.className = 'rc-rank';
    rank.textContent = report.rank;
    body.append(rankLabel, rank);

    const foot = document.createElement('div');
    foot.className = 'rc-foot';
    foot.textContent = 'CHEEP-MART · THE DOOR THANKS YOU';
    body.appendChild(foot);

    card.appendChild(body);

    function divider() {
      const d = document.createElement('div');
      d.className = 'rc-rule';
      return d;
    }
  }

  // Redraw the card on a canvas for a share-ready 1080×1350 PNG.
  function saveReportPNG(dryRun) {
    if (!lastReport) return null;
    const report = lastReport;
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const mono = (px, weight) => `${weight || 400} ${px}px "SF Mono", Menlo, Consolas, "Courier New", monospace`;

    ctx.fillStyle = '#fbfaf4';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#262019';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, W - 12, H - 12);

    // header band
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(12, 12, W - 24, 240);
    ctx.fillStyle = '#ffd23f';
    ctx.font = mono(84, 800);
    ctx.textAlign = 'center';
    ctx.fillText('CHEEP✦MART', W / 2, 130);
    ctx.fillStyle = '#ffffff';
    ctx.font = mono(42, 400);
    ctx.fillText('S H I F T   R E P O R T', W / 2, 205);

    // stat rows
    ctx.fillStyle = '#262019';
    let y = 360;
    for (const [label, num] of reportRows(report)) {
      ctx.font = mono(38, 400);
      ctx.textAlign = 'left';
      ctx.fillText(label, 90, y);
      ctx.font = mono(46, 800);
      ctx.textAlign = 'right';
      ctx.fillText(String(num), W - 90, y);
      y += 78;
    }

    dashed(y + 6);
    y += 80;

    ctx.textAlign = 'left';
    if (report.judged > 0) {
      ctx.font = mono(40, 800);
      ctx.fillStyle = '#262019';
      y = wrapText(`You made ${report.judged} ${report.judged === 1 ? 'person' : 'people'} feel judged.`, 90, y, W - 180, 54);
      y += 16;
    }
    ctx.font = mono(36, 400);
    ctx.fillStyle = '#45413a';
    y = wrapText(report.zinger, 90, y, W - 180, 50);

    dashed(y + 20);
    y += 100;

    ctx.fillStyle = '#5a5244';
    ctx.font = mono(30, 400);
    ctx.textAlign = 'center';
    ctx.fillText('G R E E T E R   R A N K', W / 2, y);
    y += 84;

    ctx.fillStyle = '#8c1f1d';
    let rankSize = 52;
    ctx.font = mono(rankSize, 800);
    while (ctx.measureText(report.rank).width + 120 > W - 120 && rankSize > 28) {
      rankSize -= 2;
      ctx.font = mono(rankSize, 800);
    }
    const rankWidth = ctx.measureText(report.rank).width;
    ctx.save();
    ctx.translate(W / 2, y);
    ctx.rotate(-0.035);
    ctx.fillText(report.rank, 0, 0);
    ctx.strokeStyle = '#262019';
    ctx.lineWidth = 5;
    ctx.strokeRect(-rankWidth / 2 - 34, -58, rankWidth + 68, 92);
    ctx.strokeRect(-rankWidth / 2 - 44, -68, rankWidth + 88, 112);
    ctx.restore();

    ctx.fillStyle = '#5a5244';
    ctx.font = mono(26, 400);
    ctx.textAlign = 'center';
    ctx.fillText('CHEEP-MART · THE DOOR THANKS YOU', W / 2, H - 60);

    function dashed(dy) {
      ctx.save();
      ctx.strokeStyle = '#8f8b7f';
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 14]);
      ctx.beginPath();
      ctx.moveTo(90, dy);
      ctx.lineTo(W - 90, dy);
      ctx.stroke();
      ctx.restore();
    }

    function wrapText(text, x, startY, maxWidth, lineHeight) {
      const words = text.split(' ');
      let line = '';
      let yy = startY;
      for (const word of words) {
        const probe = line ? `${line} ${word}` : word;
        if (ctx.measureText(probe).width > maxWidth && line) {
          ctx.fillText(line, x, yy);
          line = word;
          yy += lineHeight;
        } else {
          line = probe;
        }
      }
      if (line) ctx.fillText(line, x, yy);
      return yy + lineHeight;
    }

    const dataURL = canvas.toDataURL('image/png');
    if (dryRun) return dataURL;
    const a = document.createElement('a');
    a.href = dataURL;
    a.download = 'cheep-mart-shift-report.png';
    a.click();
    return dataURL;
  }

  // ---------- input ----------

  el.clockIn.addEventListener('click', clockIn);
  el.approve.addEventListener('click', () => decide('approve'));
  el.flag.addEventListener('click', () => decide('flag'));
  // wrap handlers so the MouseEvent never leaks into a boolean parameter
  el.clockOut.addEventListener('click', () => clockOut(false));
  el.again.addEventListener('click', clockIn);
  el.save.addEventListener('click', () => saveReportPNG(false));

  document.addEventListener('keydown', (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.repeat) return;
    if (screens.shift.classList.contains('hidden')) return;
    if (ev.key === 'a' || ev.key === 'A') decide('approve');
    if (ev.key === 'f' || ev.key === 'F') decide('flag');
  });

  // Read-only handle for automated tests. Not part of the game.
  window.DGS_DEBUG = {
    getCart: () => currentCart,
    getLedger: () => ({ ...ledger }),
    getReport: () => (lastReport ? { ...lastReport } : null),
    isLocked: () => locked,
    renderReportPNG: () => saveReportPNG(true),
  };
})();
