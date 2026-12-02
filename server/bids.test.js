// node server/bids.test.js — buy orders: money held, sold into, refunded
const assert = require('assert'), B = require('./bids');
const T = (n, f) => { f(); console.log('ok  ', n); };
T('posting holds the money; cancel gives it back', () => {
  const a = { money: 1000 }; assert.ok(B.post(a, 'or_au', 5, 300, 0, 1).err);
  const r = B.post(a, 'or_au', 3, 300, 0, 1); assert.ok(r.bid); assert.equal(a.money, 100); assert.equal(B.held(a), 900);
  assert.equal(B.cancel(a, 1), 900); assert.equal(a.money, 1000); assert.equal(B.held(a), 0);
});
T('selling fills the best price first, items go to the buyers, seller gets 92%', () => {
  const a = { money: 10000 }, b = { money: 10000 }, s = { money: 0 };
  B.post(a, 'x', 2, 100, 0, 1); B.post(b, 'x', 3, 150, 1, 2);
  const r = B.fill([[a.bids[0], a], [b.bids[0], b]], s, 4);
  assert.equal(r.n, 4); assert.equal(r.gross, 3 * 150 + 100); assert.equal(r.pay, Math.floor(550 * .92));
  assert.equal(b.inv.x, 3); assert.equal(a.inv.x, 1); assert.equal(b.bids.length, 0); assert.equal(a.bids[0].qty, 1);
});
T('never to yourself, never under the asking price', () => {
  const a = { money: 1000 }; B.post(a, 'x', 2, 100, 0, 1);
  assert.equal(B.fill([[a.bids[0], a]], a, 2).n, 0); assert.equal(B.fill([[a.bids[0], a]], {}, 2, 101).n, 0);
});
T('3 days later the rest comes back', () => {
  const a = { money: 1000 }; B.post(a, 'x', 2, 100, 0, 1); assert.equal(B.expire(a, B.LIFE - 1), 0); assert.equal(B.expire(a, B.LIFE), 200); assert.equal(a.money, 1000); assert.equal(a.bids.length, 0);
});
