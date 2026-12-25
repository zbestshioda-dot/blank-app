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
T('tax steps: only the part past a step pays more; many small sales = one big one', () => {
  assert.equal(K.taxFor(0, 30000), 4500); assert.equal(K.taxFor(0, 60000), 4500 + 10500); assert.equal(K.taxFor(0, 150000), 4500 + 10500 + 22000 + 37500);
  let t = 0; for (let i = 0; i < 150; i++) t += K.taxFor(i * 1000, 1000); assert.equal(t, K.taxFor(0, 150000)); assert.equal(K.taxFor(20000, 20000), 1500 + 3500);
  for (let g = 1000; g < 400000; g += 1000) assert.ok(g - K.taxFor(0, g) > g - 1000 - K.taxFor(0, g - 1000), 'earning more always leaves more');
});
T("today's profit: old saves start at 0, a loss takes some back, a new day starts again", () => {
  const a = {}; assert.equal(K.today(a, 'd1'), 0); K.note(a, 'd1', 500); K.note(a, 'd1', -200); assert.equal(K.today(a, 'd1'), 300); K.note(a, 'd1', -900); assert.equal(K.today(a, 'd1'), 0); K.note(a, 'd1', 40); assert.equal(K.today(a, 'd2'), 0); K.note(a, 'd2', 7); assert.equal(a.stkP.p, 7);
});
T('v4: goes on from the old price without a jump, is kept over a restart, a broken file is noticed', () => {
  const os = require('os'), fs = require('fs'), path = require('path'), D = require('./data'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stk-')), mk = () => D.STOCKS.map(s => ({ ...s, lp: Math.log(s.base), hist: [] })), m = mk();
  assert.equal(K.load(dir, mk()), -1); for (let i = 1; i <= 500; i++) K.candle(m, i, null, 1, 1, 7, 240); const was = m.map(s => s.hist.at(-1)[3]);
  K.candle4(m, 240); m.forEach((s, i) => { assert.equal(s.hist.at(-1)[0], was[i]); assert.ok(Math.abs(s.hist.at(-1)[3] / was[i] - 1) < .04); assert.equal(s.hist.length, 240); });
  assert.ok(K.keepState(dir, m, 501)); const b = mk(); assert.equal(K.load(dir, b), 501); assert.deepEqual(b.map(s => [s.lp, s.hist]), m.map(s => [s.lp, s.hist]));
  fs.writeFileSync(path.join(dir, 'stock_state.json'), '{"v":4,'); assert.equal(K.load(dir, mk()), -1); assert.equal(K.keepState('/proc/nope', m, 1, { writeFileSync() { throw Error('x'); } }), false);
});
T('town events: all of them together leave a card worth the same', () => {
  const D = require('./data'), ids = D.EVENTS.map(e => e.id); for (const s0 of D.STOCKS) { let sum = 0; for (const id of ids) { const m = [{ ...s0, lp: Math.log(s0.base), hist: [[1, 1, 1, 1, 1]] }]; K.jump(m, id, ids); sum += Math.exp(m[0].lp) / s0.base; } assert.ok(Math.abs(sum / ids.length - 1) < 1e-9, s0.id); }
});
T('nobody gets rich from cards by a simple rule (it was about 250,000 LC a day)', () => {
  let x = 12345; const rnd = () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };   // the same numbers every run
  const { end, ...R } = require('../tools/stock_sim').sim(4, 14, 150000, rnd); for (const [k, r] of Object.entries(R)) assert.ok(r.avg < 30000, `${k} ${r.avg}`); for (const [id, v] of end) assert.ok(v > .3 && v < 2.5, `${id} ${v}`);
});
console.log(`stocks.test: ${n} passed`);
{ // price model: same inputs = same candles (history replays identically every restart), price stays within 0.12×–8× base
  const D = require('./data'), mk = () => D.STOCKS.map(s => ({ ...s, lp: Math.log(s.base), hist: [] }));
  const m1 = mk(), m2 = mk();
  for (let i = 1; i <= 3000; i++) { K.candle(m1, i, null, 1000, 2000, 7, 500); K.candle(m2, i, null, 1000, 2000, 7, 500); }
  assert.deepStrictEqual(m1.map(s => s.hist), m2.map(s => s.hist));
  for (const s of m1) { assert.strictEqual(s.hist.length, 500); for (const h of s.hist) assert(h[3] >= s.base * .119 && h[3] <= s.base * 8.01 && h[1] >= h[2]); }
  console.log('ok stock price model');
}
