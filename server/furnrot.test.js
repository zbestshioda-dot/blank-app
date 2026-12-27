'use strict';
// node server/furnrot.test.js — turning furniture
const assert = require('node:assert/strict');
const { turnOf } = require('./furnrot');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('plain piece: mirror on/off', () => { assert.equal(turnOf({}, 3), 1); assert.equal(turnOf({}, 0), 0); assert.equal(turnOf(null, true), 1); });
T('piece with views: 4 ways', () => { const f = { rot: ['a', 'b'] }; assert.equal(turnOf(f, 2), 2); assert.equal(turnOf(f, 3), 3); });
T('junk is cleaned', () => { const f = { rot: ['a'] }; assert.equal(turnOf(f, 7), 3); assert.equal(turnOf(f, 'x'), 0); assert.equal(turnOf(f, -1), 3); });
function checkCollection(prefix, count, total, min, max, low, high) {
  const { FURNITURE } = require('./data_furniture')();
  const atlas = require('../public/assets/atlas.json');
  const pieces = Object.values(FURNITURE).filter(f => f.spr?.startsWith(prefix));
  assert.equal(pieces.length, count);
  assert.equal(pieces.reduce((sum, f) => sum + f.price, 0), total);
  for (const f of pieces) {
    assert.ok(!f.gem && f.price >= min && f.price <= max);
    assert.ok(f.comfort >= low && f.comfort <= high);
    assert.deepEqual([0, 1, 2, 3, 4].map(v => turnOf(f, v)), [0, 1, 2, 3, 0]);
    assert.equal(new Set(f.rot).size, 3);
    assert.equal(f.rot[0], f.spr);
    for (const name of f.rot) {
      assert.ok(atlas.sprites[name] && atlas.hd.includes(name), name);
      require('node:fs').accessSync(require.resolve('../public/assets/bld/' + name + '.webp'));
    }
  }
}
T('Luxury collection: LC prices and complete rotation art', () =>
  checkCollection('xlu_', 24, 10400000, 100000, 800000, 3, 5));
T('Everyday furniture: LC prices and complete rotation art', () =>
  checkCollection('xed_', 20, 85500, 1500, 9000, 1, 2));
T('Room dividers: repeatable solid walls with four views', () => {
  checkCollection('xdiv_', 30, 82500, 1500, 4000, 0, 0);
  const { FURNITURE } = require('./data_furniture')();
  for (const f of Object.values(FURNITURE).filter(f => f.spr?.startsWith('xdiv_'))) {
    assert.equal(f.cat, 'wall');
    assert.ok(f.multi && f.solid && f.span === 2);
  }
});
