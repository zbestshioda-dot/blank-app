'use strict';
const test = require('node:test'), assert = require('node:assert'), LG = require('./ledger');
test('same thing within 90 s merges and counts', () => {
  const L = []; LG.push(L, 0, 0 - 1500, 'vpaint', 4867); LG.push(L, 10e3, -1500, 'vpaint', 3367); LG.push(L, 20e3, -1500, 'vpaint', 1867);
  assert.equal(L.length, 1); assert.equal(L[0][1], -4500); assert.equal(L[0][3], 1867); assert.equal(L[0][4], 3);
});
test('different thing, sign or gap starts a new line', () => {
  const L = []; LG.push(L, 0, -5, 'a', 1); LG.push(L, 1, 5, 'a', 6); LG.push(L, 2, 5, 'b', 11); LG.push(L, 200e3, 5, 'b', 16);
  assert.equal(L.length, 4); assert.equal(L[0][4], undefined);
});
test('keeps at most MAX lines', () => {
  const L = []; for (let i = 0; i < LG.MAX + 20; i++) LG.push(L, i * 1e6, 1, 'x' + i, i);
  assert.equal(L.length, LG.MAX); assert.equal(L[0][2], 'x20');
});
