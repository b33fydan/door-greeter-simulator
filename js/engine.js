'use strict';
/*
 * Door Greeter Simulator — engine
 * Pure logic only. No DOM, no content. Reads the Cart shape (PRD §4),
 * writes the Ledger shape (PRD §11). Everything takes an injected rng
 * so tests can seed it.
 */
(function () {

  // PRD §12: the tension module exists from day one and ships off.
  // Flipping this (plus a strike counter + timer UI) is the whole upgrade.
  const TENSION_MODE = false;

  // PRD §5 early-shift flavor weights.
  const EARLY_WEIGHTS = { clean: 55, mismatch: 20, cursed: 15, bait: 10 };

  function makeLedger() {
    return {
      customersProcessed: 0,
      approvals: 0,
      flags: 0,
      grapesApproved: 0,
      falseAccusations: 0,
      mismatchesCaught: 0,
      mismatchesMissed: 0,
      angryLeaves: 0,
      surrealismReached: 1,
    };
  }

  function strikes(ledger) {
    return ledger.mismatchesMissed + ledger.falseAccusations + ledger.angryLeaves;
  }

  // PRD §8 escalation bands. v1 records the phase but never re-weights.
  function phaseFor(customersProcessed) {
    if (customersProcessed <= 10) return 1;
    if (customersProcessed <= 25) return 2;
    if (customersProcessed <= 45) return 3;
    return 4;
  }

  function applyDecision(ledger, cart, action) {
    const l = Object.assign({}, ledger);
    l.customersProcessed += 1;
    l.surrealismReached = Math.max(l.surrealismReached, phaseFor(l.customersProcessed));
    if (action === 'approve') {
      l.approvals += 1;
      if (cart.tags.includes('absurd-single')) l.grapesApproved += 1;
      if (cart.correctAction === 'flag') l.mismatchesMissed += 1;
    } else {
      l.flags += 1;
      if (cart.correctAction === 'flag') {
        l.mismatchesCaught += 1;
      } else if (cart.tags.includes('bait') || cart.tags.includes('cursed-legal')) {
        l.falseAccusations += 1;
      }
    }
    return l;
  }

  function reactionFor(cart, action) {
    return action === 'approve' ? cart.reactionApprove : cart.reactionFlag;
  }

  function receiptPrintedTotal(cart) {
    if (cart.receiptTotal != null) return cart.receiptTotal;
    const sum = cart.receipt.reduce((s, it) => s + it.qty * it.price, 0);
    return Math.round(sum * 100) / 100;
  }

  function weightedFlavorDraw(pool, rng, weights) {
    const flavors = [];
    for (const cart of pool) {
      if (!flavors.includes(cart.flavor)) flavors.push(cart.flavor);
    }
    const total = flavors.reduce((s, f) => s + (weights[f] || 0), 0);
    let roll = rng() * total;
    for (const f of flavors) {
      roll -= weights[f] || 0;
      if (roll < 0) return f;
    }
    return flavors[flavors.length - 1];
  }

  // Draw a flavor by weight, then serve the least-recently-seen cart of that
  // flavor. The cart just shown is excluded whenever an alternative exists.
  function pickNextCart(pool, historyIds, rng, weights) {
    weights = weights || EARLY_WEIGHTS;
    const flavor = weightedFlavorDraw(pool, rng, weights);
    let candidates = pool.filter((c) => c.flavor === flavor);
    const lastId = historyIds[historyIds.length - 1];
    const notLast = candidates.filter((c) => c.id !== lastId);
    if (notLast.length > 0) candidates = notLast;
    // Pick among the few least-recently-seen so within-flavor order never
    // settles into a predictable rotation.
    const scored = candidates.map((c) => ({ c, seen: historyIds.lastIndexOf(c.id) }));
    scored.sort((a, b) => a.seen - b.seen);
    const best = scored.slice(0, Math.min(scored.length, 3));
    return best[Math.floor(rng() * best.length)].c;
  }

  // Rank band by strike rate. Band 0 (Employee of the Month tier) requires a
  // real shift — a spotless three-customer cameo only proves you left early.
  function rankBandIndex(ledger) {
    const processed = Math.max(ledger.customersProcessed, 1);
    const rate = strikes(ledger) / processed;
    if (rate === 0) return ledger.customersProcessed >= 10 ? 0 : 1;
    if (rate <= 0.1) return 1;
    if (rate <= 0.2) return 2;
    if (rate <= 0.35) return 3;
    if (rate <= 0.5) return 4;
    return 5;
  }

  // pools = { rankBands: string[][], zingers: {when(ledger), text}[] }
  // Content lives in data.js; the engine only selects from it.
  function buildReport(ledger, rng, pools) {
    const bandIndex = rankBandIndex(ledger);
    const band = pools.rankBands[bandIndex];
    const rank = band[Math.floor(rng() * band.length)];
    const eligible = pools.zingers.filter((z) => z.when(ledger));
    const zinger = eligible[Math.floor(rng() * eligible.length)].text;
    return {
      customersProcessed: ledger.customersProcessed,
      grapesApproved: ledger.grapesApproved,
      mismatchesCaught: ledger.mismatchesCaught,
      mismatchesMissed: ledger.mismatchesMissed,
      falseAccusations: ledger.falseAccusations,
      judged: ledger.falseAccusations,
      surrealismReached: ledger.surrealismReached,
      bandIndex,
      rank,
      zinger,
    };
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const api = {
    TENSION_MODE,
    EARLY_WEIGHTS,
    makeLedger,
    strikes,
    phaseFor,
    applyDecision,
    reactionFor,
    receiptPrintedTotal,
    pickNextCart,
    rankBandIndex,
    buildReport,
    mulberry32,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.DGS_ENGINE = api;
})();
