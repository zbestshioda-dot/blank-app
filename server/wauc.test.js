const assert = require('assert'); const W = require('./wauc');
const ITEMS = { a: { base: 100, kind: 'goods' }, b: { base: 20, kind: 'crop' }, c: { base: 50, kind: 'fish' }, d: { base: 80, kind: 'meal' }, x: { base: 2, kind: 'goods' } };
for (let i = 0; i < 300; i++) {
  const tier = i % 4, c = W.lot(ITEMS, () => 1, tier, 1000);
  assert(c.stage === 'bid' && c.my === 0 && c.until === 21000 && c.bots.length === 3 && !c.items.x);   // cheap items never in a lot
  assert(c.real >= 50 && c.real % 10 === 0 && c.lo <= c.hi);
  for (const b of c.bots) { assert(b.at >= 4000 && b.at <= 18000); const B = W.BOTS.find(x => x[0] === b.name); assert(b.bid >= Math.floor(c.real * B[2] / 10) * 10 && b.bid <= Math.ceil(c.real * B[3] / 10) * 10); }
  assert(c.lo >= c.real * (1 - W.ERR[tier] * .6) * (1 - W.ERR[tier]) - 10 && c.hi <= c.real * (1 + W.ERR[tier] * .6) * (1 + W.ERR[tier]) + 10);
}
// market multiplier raises the true value
const r = () => .5; assert(W.lot(ITEMS, () => 2, 0, 0, r).real > W.lot(ITEMS, () => 1, 0, 0, r).real);
// closing: highest wins; the player wins a tie (bids first)
const c = { bots: [{ name: 'P', bid: 500, at: 5 }, { name: 'Q', bid: 300, at: 1 }], my: 500 };
assert.deepStrictEqual(W.close(c, 'me'), { name: 'me', bid: 500, at: 0, me: 1 });
assert(c.stage === 'done' && c.win === 'me' && c.result[0][2] === 1 && c.result.length === 3);
const c2 = { bots: [{ name: 'P', bid: 500, at: 5 }, { name: 'Q', bid: 500, at: 1 }], my: 0 };
assert.strictEqual(W.close(c2, 'me').name, 'Q'); assert.strictEqual(c2.result.length, 2);
// 💰 daily profit cap
const pa = {}, cap = W.DAY_CAP;
assert.deepStrictEqual(W.payout(pa, { real: 10000 }, 8000, 'd'), { pay: 10000, net: 2000, capped: false });
assert.strictEqual(W.todayProfit(pa, 'd'), 2000);
const big = W.payout(pa, { real: 100000 }, 50000, 'd'); assert.strictEqual(big.net, cap - 2000); assert.ok(big.capped); assert.strictEqual(big.pay, 50000 + cap - 2000);
assert.strictEqual(W.todayProfit(pa, 'd'), cap);
assert.deepStrictEqual(W.payout(pa, { real: 1000 }, 1500, 'd'), { pay: 1000, net: -500, capped: false }, 'losses never capped');
assert.strictEqual(W.todayProfit(pa, 'e'), 0, 'new day');
console.log('wauc ok');
