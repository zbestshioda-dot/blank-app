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
{ // price model: same inputs = same candles (history replays identically every restart), price stays within 0.12×–8× base
  const D = require('./data'), mk = () => D.STOCKS.map(s => ({ ...s, lp: Math.log(s.base), hist: [] }));
  const m1 = mk(), m2 = mk();
  for (let i = 1; i <= 3000; i++) { K.candle(m1, i, null, 1000, 2000, 7, 500); K.candle(m2, i, null, 1000, 2000, 7, 500); }
  assert.deepStrictEqual(m1.map(s => s.hist), m2.map(s => s.hist));
  for (const s of m1) { assert.strictEqual(s.hist.length, 500); for (const h of s.hist) assert(h[3] >= s.base * .119 && h[3] <= s.base * 8.01 && h[1] >= h[2]); }
  console.log('ok stock price model');
}
