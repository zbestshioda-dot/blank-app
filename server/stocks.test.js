'use strict';
const assert = require('assert');
const K = require('./stocks');
const S = { fee: 0.01, feeMin: 5 };
let n = 0; const T = (name, f) => { f(); n++; };

T('buy: fee is 1% with a 5 LC minimum', () => {
  assert.deepEqual(K.buyCost(100, 100, S), { gross: 10000, fee: 100, total: 10100 });
  assert.equal(K.buyCost(1, 10, S).fee, 5);
});
T('sell at a profit: 15% of the profit (after fee) is taxed', () => {
  const r = K.sellPay(120, 100, [100, 100], S);   // gross 12000, fee 120, profit 1880, tax 282
  assert.equal(r.fee, 120); assert.equal(r.tax, 282); assert.equal(r.get, 12000 - 120 - 282); assert.equal(r.pl, 1880 - 282);
});
T('sell at a loss: no tax', () => {
  const r = K.sellPay(80, 100, [100, 100], S);
  assert.equal(r.tax, 0); assert.equal(r.get, 8000 - 80); assert.equal(r.pl, -2000 - 80);
});
T('sell at break-even after fee: no tax', () => {
  assert.equal(K.sellPay(101, 100, [100, 100], S).tax, 0);   // +100 gross gain, -101 fee
});
T('salt: made once, the same number every time after', () => { const os = require('os'), fs = require('fs'), path = require('path'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'salt-')); const a = K.salt(d), b = K.salt(d); assert.ok(a > 0); assert.equal(a, b); });
T('salt: an unwritable place gives 0 (old prices)', () => assert.equal(K.salt('/proc/nope/nope'), 0));
console.log(`stocks.test: ${n} passed`);
