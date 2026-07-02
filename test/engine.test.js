'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');

const E = require('../js/engine.js');

// ---------- fixtures ----------

function fixtureCart(over) {
  return Object.assign({
    id: 'fx',
    flavor: 'clean',
    customerId: 'cust',
    storeName: 'CHEEP-MART',
    items: [{ name: 'Ye Olde Bread', qty: 1, price: 2.49, icon: '🍞' }],
    receipt: [{ name: 'Ye Olde Bread', qty: 1, price: 2.49 }],
    receiptTotal: null,
    correctAction: 'approve',
    tags: [],
    reactionApprove: { face: 'approvedNormal', line: 'ok' },
    reactionFlag: { face: 'flaggedConfused', line: 'huh' },
  }, over);
}

const CLEAN = fixtureCart({ id: 'clean1' });
const CURSED_GRAPE = fixtureCart({ id: 'grape', flavor: 'cursed', tags: ['cursed-legal', 'absurd-single'] });
const CURSED = fixtureCart({ id: 'beans', flavor: 'cursed', tags: ['cursed-legal'] });
const BAIT = fixtureCart({ id: 'cuke', flavor: 'bait', tags: ['bait'] });
const MISMATCH = fixtureCart({ id: 'chicken', flavor: 'mismatch', correctAction: 'flag', tags: ['extra-item'] });

// An 18-cart pool mirroring the real flavor distribution (7/4/4/3).
function fixturePool() {
  const pool = [];
  const spec = [['clean', 7], ['mismatch', 4], ['cursed', 4], ['bait', 3]];
  for (const [flavor, n] of spec) {
    for (let i = 0; i < n; i++) {
      pool.push(fixtureCart({
        id: `${flavor}-${i}`,
        flavor,
        correctAction: flavor === 'mismatch' ? 'flag' : 'approve',
      }));
    }
  }
  return pool;
}

const POOLS = {
  rankBands: [['A0', 'A1'], ['B0'], ['C0'], ['D0'], ['E0'], ['F0']],
  zingers: [
    { when: (l) => l.falseAccusations > 0, text: 'FA' },
    { when: (l) => l.mismatchesMissed > 0, text: 'MM' },
    { when: () => true, text: 'GEN' },
  ],
};

function ledgerWith(over) {
  return Object.assign(E.makeLedger(), over);
}

// ---------- makeLedger ----------

test('makeLedger returns all PRD §11 fields zeroed, surrealism at phase 1', () => {
  assert.deepEqual(E.makeLedger(), {
    customersProcessed: 0,
    approvals: 0,
    flags: 0,
    grapesApproved: 0,
    falseAccusations: 0,
    mismatchesCaught: 0,
    mismatchesMissed: 0,
    angryLeaves: 0,
    surrealismReached: 1,
  });
});

// ---------- phaseFor ----------

test('phaseFor matches PRD §8 bands', () => {
  const cases = [[1, 1], [10, 1], [11, 2], [25, 2], [26, 3], [45, 3], [46, 4], [200, 4]];
  for (const [n, phase] of cases) assert.equal(E.phaseFor(n), phase, `phaseFor(${n})`);
});

// ---------- strikes ----------

test('strikes = missed + false accusations + angry leaves', () => {
  const l = ledgerWith({ mismatchesMissed: 2, falseAccusations: 3, angryLeaves: 4 });
  assert.equal(E.strikes(l), 9);
  assert.equal(E.strikes(E.makeLedger()), 0);
});

// ---------- applyDecision matrix ----------

test('approve clean: approvals only', () => {
  const l = E.applyDecision(E.makeLedger(), CLEAN, 'approve');
  assert.deepEqual(l, ledgerWith({ customersProcessed: 1, approvals: 1 }));
});

test('approve cursed absurd-single: counts the grape', () => {
  const l = E.applyDecision(E.makeLedger(), CURSED_GRAPE, 'approve');
  assert.deepEqual(l, ledgerWith({ customersProcessed: 1, approvals: 1, grapesApproved: 1 }));
});

test('approve bait: no grape, no strike', () => {
  const l = E.applyDecision(E.makeLedger(), BAIT, 'approve');
  assert.deepEqual(l, ledgerWith({ customersProcessed: 1, approvals: 1 }));
});

test('approve mismatch: a missed mismatch, a strike', () => {
  const l = E.applyDecision(E.makeLedger(), MISMATCH, 'approve');
  assert.deepEqual(l, ledgerWith({ customersProcessed: 1, approvals: 1, mismatchesMissed: 1 }));
  assert.equal(E.strikes(l), 1);
});

test('flag mismatch: caught', () => {
  const l = E.applyDecision(E.makeLedger(), MISMATCH, 'flag');
  assert.deepEqual(l, ledgerWith({ customersProcessed: 1, flags: 1, mismatchesCaught: 1 }));
  assert.equal(E.strikes(l), 0);
});

test('flag bait: false accusation', () => {
  const l = E.applyDecision(E.makeLedger(), BAIT, 'flag');
  assert.deepEqual(l, ledgerWith({ customersProcessed: 1, flags: 1, falseAccusations: 1 }));
  assert.equal(E.strikes(l), 1);
});

test('flag cursed: false accusation ("…it all rang up though?")', () => {
  const l = E.applyDecision(E.makeLedger(), CURSED, 'flag');
  assert.deepEqual(l, ledgerWith({ customersProcessed: 1, flags: 1, falseAccusations: 1 }));
});

test('flag clean: flags only — PRD defines falseAccusations by bait/cursed tags', () => {
  const l = E.applyDecision(E.makeLedger(), CLEAN, 'flag');
  assert.deepEqual(l, ledgerWith({ customersProcessed: 1, flags: 1 }));
});

test('applyDecision does not mutate its input ledger', () => {
  const before = E.makeLedger();
  const snapshot = { ...before };
  E.applyDecision(before, MISMATCH, 'approve');
  assert.deepEqual(before, snapshot);
});

test('surrealismReached tracks the max phase hit', () => {
  let l = E.makeLedger();
  for (let i = 0; i < 26; i++) l = E.applyDecision(l, CLEAN, 'approve');
  assert.equal(l.customersProcessed, 26);
  assert.equal(l.surrealismReached, 3);
});

// ---------- reactionFor ----------

test('reactionFor returns the matching authored reaction', () => {
  assert.deepEqual(E.reactionFor(BAIT, 'approve'), BAIT.reactionApprove);
  assert.deepEqual(E.reactionFor(BAIT, 'flag'), BAIT.reactionFlag);
});

// ---------- receiptPrintedTotal ----------

test('receiptPrintedTotal sums qty*price to cents when honest', () => {
  const cart = fixtureCart({
    receipt: [
      { name: 'Mtn Dee', qty: 2, price: 1.05 },
      { name: 'Kraff Singles', qty: 1, price: 3.33 },
    ],
    receiptTotal: null,
  });
  assert.equal(E.receiptPrintedTotal(cart), 5.43);
});

test('receiptPrintedTotal returns the printed lie when receiptTotal is set', () => {
  const cart = fixtureCart({
    receipt: [{ name: 'Beans', qty: 3, price: 1.0 }],
    receiptTotal: 5.49,
    tags: ['bad-total'],
  });
  assert.equal(E.receiptPrintedTotal(cart), 5.49);
});

// ---------- pickNextCart ----------

test('pickNextCart never deals the same cart twice in a row', () => {
  const pool = fixturePool();
  const rng = E.mulberry32(1234);
  const history = [];
  for (let i = 0; i < 500; i++) {
    const cart = E.pickNextCart(pool, history, rng, E.EARLY_WEIGHTS);
    assert.notEqual(cart.id, history[history.length - 1], `repeat at draw ${i}`);
    history.push(cart.id);
  }
});

test('pickNextCart flavor frequencies track EARLY_WEIGHTS within ±6 points', () => {
  const pool = fixturePool();
  const rng = E.mulberry32(42);
  const history = [];
  const counts = { clean: 0, mismatch: 0, cursed: 0, bait: 0 };
  const N = 2000;
  for (let i = 0; i < N; i++) {
    const cart = E.pickNextCart(pool, history, rng, E.EARLY_WEIGHTS);
    counts[cart.flavor]++;
    history.push(cart.id);
  }
  for (const flavor of Object.keys(counts)) {
    const pct = (counts[flavor] / N) * 100;
    const want = E.EARLY_WEIGHTS[flavor];
    assert.ok(Math.abs(pct - want) <= 6, `${flavor}: ${pct.toFixed(1)}% vs ${want}%`);
  }
});

test('pickNextCart works with empty history', () => {
  const cart = E.pickNextCart(fixturePool(), [], E.mulberry32(7), E.EARLY_WEIGHTS);
  assert.ok(cart && cart.id);
});

// ---------- buildReport ----------

test('rank band: clean long shift earns band 0', () => {
  const l = ledgerWith({ customersProcessed: 12, approvals: 12 });
  assert.equal(E.buildReport(l, E.mulberry32(1), POOLS).bandIndex, 0);
});

test('rank band: clean but tiny shift only earns band 1', () => {
  const l = ledgerWith({ customersProcessed: 4, approvals: 4 });
  assert.equal(E.buildReport(l, E.mulberry32(1), POOLS).bandIndex, 1);
});

test('rank band: strike rate 0.08 → band 1', () => {
  const l = ledgerWith({ customersProcessed: 25, mismatchesMissed: 2 });
  assert.equal(E.buildReport(l, E.mulberry32(1), POOLS).bandIndex, 1);
});

test('rank band: strike rate 0.2 → band 2', () => {
  const l = ledgerWith({ customersProcessed: 10, mismatchesMissed: 2 });
  assert.equal(E.buildReport(l, E.mulberry32(1), POOLS).bandIndex, 2);
});

test('rank band: strike rate 0.3 → band 3', () => {
  const l = ledgerWith({ customersProcessed: 10, mismatchesMissed: 3 });
  assert.equal(E.buildReport(l, E.mulberry32(1), POOLS).bandIndex, 3);
});

test('rank band: strike rate 0.6 → band 5 (Please See HR)', () => {
  const l = ledgerWith({ customersProcessed: 10, mismatchesMissed: 3, falseAccusations: 3 });
  assert.equal(E.buildReport(l, E.mulberry32(1), POOLS).bandIndex, 5);
});

test('report rank comes from the selected band', () => {
  const l = ledgerWith({ customersProcessed: 12 });
  const report = E.buildReport(l, E.mulberry32(9), POOLS);
  assert.ok(POOLS.rankBands[0].includes(report.rank));
});

test('zinger honors when-predicates: false accusations unlock the FA pool', () => {
  const l = ledgerWith({ customersProcessed: 10, flags: 2, falseAccusations: 2 });
  for (let seed = 0; seed < 50; seed++) {
    const report = E.buildReport(l, E.mulberry32(seed), POOLS);
    assert.ok(['FA', 'GEN'].includes(report.zinger));
  }
});

test('zinger never fires a pool whose predicate fails (perfect shift)', () => {
  const l = ledgerWith({ customersProcessed: 20, approvals: 18, flags: 2, mismatchesCaught: 2 });
  for (let seed = 0; seed < 50; seed++) {
    const report = E.buildReport(l, E.mulberry32(seed), POOLS);
    assert.equal(report.zinger, 'GEN');
  }
});

test('buildReport is deterministic under a fixed seed and carries the stats', () => {
  const l = ledgerWith({
    customersProcessed: 47, approvals: 40, flags: 7, grapesApproved: 1,
    mismatchesCaught: 6, mismatchesMissed: 2, falseAccusations: 3,
  });
  const a = E.buildReport(l, E.mulberry32(2026), POOLS);
  const b = E.buildReport(l, E.mulberry32(2026), POOLS);
  assert.deepEqual(a, b);
  assert.equal(a.customersProcessed, 47);
  assert.equal(a.grapesApproved, 1);
  assert.equal(a.mismatchesCaught, 6);
  assert.equal(a.mismatchesMissed, 2);
  assert.equal(a.falseAccusations, 3);
  assert.equal(a.judged, 3);
});

// ---------- module surface ----------

test('tension module ships built but off (PRD §12)', () => {
  assert.equal(E.TENSION_MODE, false);
});

test('EARLY_WEIGHTS match PRD §5 early-shift ratios', () => {
  assert.deepEqual(E.EARLY_WEIGHTS, { clean: 55, mismatch: 20, cursed: 15, bait: 10 });
});
