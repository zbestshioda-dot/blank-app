'use strict';
const assert = require('assert'), G = require('./gdecor');
const ok = (n, f) => { f(); console.log('ok  ', n); };
ok('72 pieces, garden ones go outside', () => { assert.strictEqual(G.LIST.length, 72); assert.ok(G.DEC.gg01.out); assert.ok(!G.DEC.gi01.out); });
ok('only boss/vice with money buy', () => {
  assert.ok(G.buyWhy({ bank: 1e6 }, 'mem', 'gi01'));
  assert.ok(G.buyWhy({ bank: 0 }, 'boss', 'gi01'));
  assert.strictEqual(G.buyWhy({ bank: 1e6, gd: [] }, 'vice', 'gi01'), null);
  assert.ok(G.buyWhy({ bank: 1e6 }, 'boss', 'xx'));
});
ok('second copy gets #2', () => assert.strictEqual(G.newKey(['gi05'], 'gi05'), 'gi05#2'));
ok('spot: room vs garden, clamped', () => {
  assert.deepStrictEqual(G.spot('gi01', 5, 5), [1, 5, 5]);
  assert.strictEqual(G.spot('gi01', 30, 5), null);
  assert.deepStrictEqual(G.spot('gg01#2', 30, 20), [9, 30, 20]);
  assert.deepStrictEqual(G.spot('gi01', 1.2, 1.2), [1, 1.5, 2.25]);
});
ok('sell back half', () => assert.strictEqual(G.back('gi01#3'), 11000));
