'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');

const S = require('../js/sprites.js');
const D = require('../js/data.js');

const FACES = ['waiting', 'approvedNormal', 'approvedSmug', 'flaggedOffended', 'flaggedCaught', 'flaggedConfused'];

test('drawFace exists and every PRD §7 face key has an expression recipe', () => {
  assert.equal(typeof S.drawFace, 'function');
  for (const face of FACES) {
    assert.ok(S.EXPRESSIONS[face], `missing expression for ${face}`);
    assert.ok(S.EXPRESSIONS[face].eyes && S.EXPRESSIONS[face].mouth, `${face} recipe incomplete`);
  }
});

test('every face key referenced by cart reactions renders (data↔sprites contract)', () => {
  for (const cart of D.CARTS) {
    for (const r of [cart.reactionApprove, cart.reactionFlag]) {
      assert.ok(S.EXPRESSIONS[r.face], `${cart.id} references unknown face ${r.face}`);
    }
  }
});
