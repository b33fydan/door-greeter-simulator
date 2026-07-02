'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');

const S = require('../js/sprites.js');
const D = require('../js/data.js');

const LOOK = {
  skin: '#d9a066', hair: 'flat', hairColor: '#4a3524',
  shirt: '#6a7f3f', pants: '#3f4a63', shoes: '#40342a', accessory: 'none',
};

function cells(grid) {
  const out = [];
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[0].length; x++) {
      if (grid[y][x] != null) out.push({ x, y, c: grid[y][x] });
    }
  }
  return out;
}

test('buildBodyGrid returns a 24×48 grid with head, torso and legs painted', () => {
  const grid = S.buildBodyGrid(LOOK, { faceKey: 'waiting' });
  assert.equal(grid.length, 48);
  assert.equal(grid[0].length, 24);
  const painted = cells(grid);
  assert.ok(painted.some((p) => p.y < 20), 'head region painted');
  assert.ok(painted.some((p) => p.y >= 24 && p.y < 34 && p.c === LOOK.shirt), 'torso wears the shirt');
  assert.ok(painted.some((p) => p.y >= 35 && p.y <= 45 && p.c === LOOK.pants), 'legs wear the pants');
  assert.ok(painted.some((p) => p.y >= 46 && p.c === LOOK.shoes), 'shoes on');
});

test('censor region is overdrawn with the mosaic, always', () => {
  const censored = { ...LOOK, censor: { x0: 6, y0: 25, x1: 17, y1: 31 } };
  const grid = S.buildBodyGrid(censored, { faceKey: 'waiting' });
  for (let y = 25; y <= 31; y++) {
    for (let x = 6; x <= 17; x++) {
      assert.ok(S.CENSOR_COLORS.includes(grid[y][x]), `(${x},${y}) not censored: ${grid[y][x]}`);
    }
  }
  // and the mosaic is a 2×2 checker, not a flat block
  assert.notEqual(grid[25][6], grid[25][8]);
});

test('flush tints the skin toward red', () => {
  const calm = S.buildFaceGrid(LOOK, 'waiting', 0);
  const livid = S.buildFaceGrid(LOOK, 'waiting', 1);
  let changed = 0;
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      if (calm[y][x] !== livid[y][x]) changed++;
    }
  }
  assert.ok(changed > 40, `only ${changed} cells changed`);
  assert.ok(!livid.flat().includes(LOOK.skin), 'no unflushed skin remains at flush=1');
});

test('walk frames differ in the leg region only', () => {
  const a = S.buildBodyGrid(LOOK, { faceKey: 'waiting', walkFrame: 0 });
  const b = S.buildBodyGrid(LOOK, { faceKey: 'waiting', walkFrame: 1 });
  let legsChanged = 0;
  let torsoChanged = 0;
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 24; x++) {
      if (a[y][x] !== b[y][x]) {
        if (y >= 35) legsChanged++;
        else torsoChanged++;
      }
    }
  }
  assert.ok(legsChanged > 0, 'walk cycle moves the legs');
  assert.equal(torsoChanged, 0, 'walk cycle leaves the torso alone');
});

test('shorts customers show skin below the shorts', () => {
  const runner = { ...LOOK, shorts: true, pants: '#e07020' };
  const grid = S.buildBodyGrid(runner, { faceKey: 'waiting' });
  const painted = cells(grid);
  assert.ok(painted.some((p) => p.y >= 41 && p.y <= 45 && p.c === LOOK.skin), 'bare legs below the shorts');
});

test('drawBody and scene entry points exist', () => {
  assert.equal(typeof S.drawBody, 'function');
  assert.equal(typeof S.drawGridToCtx, 'function');
});

test('every customer look is fully dressed for full-body rendering', () => {
  for (const c of D.CUSTOMERS) {
    assert.ok(c.look.pants, `${c.id}: missing pants`);
    assert.ok(c.look.shoes, `${c.id}: missing shoes`);
    if (c.look.censor) {
      const z = c.look.censor;
      assert.ok(z.x0 >= 0 && z.x1 < 24 && z.y0 >= 0 && z.y1 < 48 && z.x0 <= z.x1 && z.y0 <= z.y1,
        `${c.id}: censor region out of bounds`);
    }
  }
  const censored = D.CUSTOMERS.filter((c) => c.look.censor).length;
  assert.ok(censored >= 3, 'at least three customers have questionable clothing choices');
});
