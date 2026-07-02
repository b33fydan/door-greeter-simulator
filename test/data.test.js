'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');

const E = require('../js/engine.js');
const D = require('../js/data.js');

const FLAVORS = ['clean', 'mismatch', 'cursed', 'bait'];
const FACES = ['waiting', 'approvedNormal', 'approvedSmug', 'flaggedOffended', 'flaggedCaught', 'flaggedConfused'];
const TELL_TAGS = ['extra-item', 'count-off', 'wrong-store', 'bad-total'];

function itemKey(list) {
  return list.map((it) => `${it.name}×${it.qty}`).sort().join('|');
}

test('pool size and flavor coverage match PRD §13 (15–20 carts, all four flavors)', () => {
  assert.ok(D.CARTS.length >= 15 && D.CARTS.length <= 20, `got ${D.CARTS.length}`);
  const flavors = new Set(D.CARTS.map((c) => c.flavor));
  for (const f of FLAVORS) assert.ok(flavors.has(f), `missing flavor ${f}`);
});

test('customer roster is 6–8 strong with unique ids and looks', () => {
  assert.ok(D.CUSTOMERS.length >= 6 && D.CUSTOMERS.length <= 8);
  const ids = D.CUSTOMERS.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate customer id');
  for (const c of D.CUSTOMERS) {
    assert.ok(c.name && c.gimmick, `${c.id} missing name/gimmick`);
    assert.ok(c.look && c.look.skin && c.look.hair, `${c.id} missing look`);
  }
});

test('every cart is well-formed', () => {
  const ids = new Set();
  const customerIds = new Set(D.CUSTOMERS.map((c) => c.id));
  for (const cart of D.CARTS) {
    assert.ok(!ids.has(cart.id), `duplicate cart id ${cart.id}`);
    ids.add(cart.id);
    assert.ok(FLAVORS.includes(cart.flavor), `${cart.id}: bad flavor`);
    assert.ok(customerIds.has(cart.customerId), `${cart.id}: unknown customer ${cart.customerId}`);
    assert.ok(cart.storeName, `${cart.id}: missing storeName`);
    assert.ok(Array.isArray(cart.items), `${cart.id}: items`);
    assert.ok(Array.isArray(cart.receipt) && cart.receipt.length > 0, `${cart.id}: receipt`);
    for (const action of ['reactionApprove', 'reactionFlag']) {
      assert.ok(cart[action] && cart[action].line && cart[action].line.length > 0, `${cart.id}: ${action} line`);
      assert.ok(FACES.includes(cart[action].face), `${cart.id}: ${action} face ${cart[action].face}`);
    }
    for (const it of cart.items) {
      assert.ok(it.name && it.qty > 0 && it.price >= 0 && it.icon, `${cart.id}: bad item ${it.name}`);
    }
  }
});

test('correctAction is determined by flavor (PRD §5)', () => {
  for (const cart of D.CARTS) {
    const want = cart.flavor === 'mismatch' ? 'flag' : 'approve';
    assert.equal(cart.correctAction, want, cart.id);
  }
});

test('every mismatch cart carries exactly one tell tag', () => {
  for (const cart of D.CARTS.filter((c) => c.flavor === 'mismatch')) {
    const tells = cart.tags.filter((t) => TELL_TAGS.includes(t));
    assert.equal(tells.length, 1, `${cart.id}: tells=${tells}`);
  }
});

test('non-mismatch carts: receipt matches cart contents exactly', () => {
  for (const cart of D.CARTS.filter((c) => c.flavor !== 'mismatch')) {
    // the empty-cart cursed cart is the sanctioned exception: nothing visible,
    // long receipt, and it all rang up (PRD §5.3)
    if (!cart.tags.includes('empty-cart')) {
      assert.equal(itemKey(cart.items), itemKey(cart.receipt), cart.id);
    }
    assert.equal(cart.storeName, 'CHEEP-MART', `${cart.id}: non-mismatch must be our store`);
  }
});

test('mismatch carts: the tell is real and discoverable', () => {
  for (const cart of D.CARTS.filter((c) => c.flavor === 'mismatch')) {
    const tell = cart.tags.find((t) => TELL_TAGS.includes(t));
    if (tell === 'wrong-store') {
      assert.notEqual(cart.storeName, 'CHEEP-MART', cart.id);
    } else if (tell === 'bad-total') {
      const honest = Math.round(cart.receipt.reduce((s, it) => s + it.qty * it.price, 0) * 100) / 100;
      assert.notEqual(E.receiptPrintedTotal(cart), honest, `${cart.id}: printed total must lie`);
      assert.equal(itemKey(cart.items), itemKey(cart.receipt), `${cart.id}: bad-total tell is ONLY the total`);
    } else {
      // extra-item / count-off: cart contents must genuinely differ from receipt
      assert.notEqual(itemKey(cart.items), itemKey(cart.receipt), cart.id);
    }
  }
});

test('honest receipts: printed total equals the line sum', () => {
  for (const cart of D.CARTS.filter((c) => !c.tags.includes('bad-total'))) {
    assert.equal(cart.receiptTotal, null, `${cart.id}: only bad-total carts set receiptTotal`);
  }
});

test('the single grape exists, costs $0.11, and is tagged absurd-single', () => {
  const grape = D.CARTS.find((c) => c.id === 'x-grape');
  assert.ok(grape, 'x-grape missing');
  assert.ok(grape.tags.includes('absurd-single'));
  assert.ok(grape.tags.includes('cursed-legal'));
  assert.equal(grape.items.length, 1);
  assert.equal(grape.items[0].qty, 1);
  assert.equal(grape.items[0].price, 0.11);
});

test('bait carts are tagged bait, cursed carts tagged cursed-legal (ledger keys off tags)', () => {
  for (const cart of D.CARTS.filter((c) => c.flavor === 'bait')) {
    assert.ok(cart.tags.includes('bait'), cart.id);
    assert.equal(cart.reactionFlag.face, 'flaggedOffended', `${cart.id}: flagged bait is offended`);
  }
  for (const cart of D.CARTS.filter((c) => c.flavor === 'cursed')) {
    assert.ok(cart.tags.includes('cursed-legal'), cart.id);
    assert.equal(cart.reactionFlag.face, 'flaggedConfused', `${cart.id}: flagged cursed is confused`);
  }
  for (const cart of D.CARTS.filter((c) => c.flavor === 'mismatch')) {
    assert.equal(cart.reactionFlag.face, 'flaggedCaught', `${cart.id}: flagged mismatch is caught`);
  }
  for (const cart of D.CARTS.filter((c) => c.flavor === 'cursed')) {
    assert.equal(cart.reactionApprove.face, 'approvedSmug', `${cart.id}: approved cursed is smug (PRD §7)`);
  }
});

test('rank ladder: 6 bands, each non-empty, PRD canonical titles present', () => {
  assert.equal(D.RANK_BANDS.length, 6);
  for (const band of D.RANK_BANDS) assert.ok(band.length >= 2, 'each band needs variants for fresh screenshots');
  const all = D.RANK_BANDS.flat();
  for (const canonical of [
    'Employee of the Month', 'Provisional Vest', 'Under Review',
    'Under Investigation', 'Legally Distinct From a Cop', 'Please See HR',
  ]) {
    assert.ok(all.includes(canonical), `missing canonical rank ${canonical}`);
  }
});

test('zinger pool: predicates + text, conditional pools covered, generic fallback always eligible', () => {
  assert.ok(D.ZINGERS.length >= 12);
  for (const z of D.ZINGERS) {
    assert.equal(typeof z.when, 'function');
    assert.ok(z.text && z.text.length > 0);
  }
  const fresh = E.makeLedger();
  fresh.customersProcessed = 5;
  fresh.approvals = 5;
  assert.ok(D.ZINGERS.some((z) => z.when(fresh)), 'a squeaky-clean ledger must still have zingers');
  const guilty = Object.assign(E.makeLedger(), { customersProcessed: 10, falseAccusations: 2, flags: 2 });
  const guiltyPool = D.ZINGERS.filter((z) => z.when(guilty));
  assert.ok(guiltyPool.length > D.ZINGERS.filter((z) => z.when(fresh)).length,
    'false accusations must unlock extra damning material');
});

test('buildReport runs end-to-end against the real content pools', () => {
  const l = Object.assign(E.makeLedger(), {
    customersProcessed: 47, approvals: 40, flags: 7, grapesApproved: 1,
    mismatchesCaught: 6, mismatchesMissed: 2, falseAccusations: 3,
  });
  const report = E.buildReport(l, E.mulberry32(7), { rankBands: D.RANK_BANDS, zingers: D.ZINGERS });
  assert.ok(report.rank.length > 0);
  assert.ok(report.zinger.length > 0);
});

test('cart pool feeds the picker without repeats (integration)', () => {
  const rng = E.mulberry32(99);
  const history = [];
  for (let i = 0; i < 300; i++) {
    const cart = E.pickNextCart(D.CARTS, history, rng, E.EARLY_WEIGHTS);
    assert.notEqual(cart.id, history[history.length - 1]);
    history.push(cart.id);
  }
});
