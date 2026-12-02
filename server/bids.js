'use strict';
// 📢 ประกาศรับซื้อ (buy orders): a player posts "buy N of X at P each"; the money is held back (taken from the wallet now),
// anyone holding X can sell into it at once (even while the buyer is offline: the items go to the buyer's bag). Unfilled after
// 3 days the rest is refunded. Pure (no sockets/DB) so bids.test.js can run it. a.bids = [{ id, item, qty, price, t }]
const MAX = 5, LIFE = 3 * 864e5, FEE = 0.92;   // the seller gets 92% (same 8% fee as a market sale)
function post(a, item, qty, price, t, id) {
  qty = Math.floor(qty); price = Math.floor(price);
  if (!(qty > 0) || !(price > 0) || qty > 500) return { err: 'ใส่จำนวน (1–500) และราคาให้ถูกต้อง' };
  if ((a.bids || []).length >= MAX) return { err: `ประกาศรับซื้อได้พร้อมกันไม่เกิน ${MAX} รายการ` };
  const cost = qty * price; if ((a.money || 0) < cost) return { err: `ต้องมีเงิน ${cost.toLocaleString('en-US')} LC กันไว้ก่อน` };
  a.money -= cost; const bid = { id, item, qty, price, t }; a.bids = [...(a.bids || []), bid];
  return { bid };
}
function cancel(a, id) {   // -> LC given back
  const b = (a.bids || []).find(x => x.id === id); if (!b) return 0;
  a.bids = a.bids.filter(x => x !== b); const back = b.qty * b.price; a.money = (a.money || 0) + back; return back;
}
// sell up to `qty` into the open bids for that item (highest price first, never to yourself, never below `min`).
// offers: [[bid, owner]]. Moves the items into the owners' bags. -> { n, gross, pay, by: Map(owner -> n) }
function fill(offers, seller, qty, min = 0) {
  const list = offers.filter(([b, o]) => o !== seller && b.qty > 0 && b.price >= min).sort((x, y) => y[0].price - x[0].price || x[0].t - y[0].t);
  let n = 0, gross = 0; const by = new Map();
  for (const [b, o] of list) {
    const k = Math.min(qty - n, b.qty); if (k <= 0) break;
    b.qty -= k; n += k; gross += k * b.price; by.set(o, (by.get(o) || 0) + k);
    o.inv = o.inv || {}; o.inv[b.item] = (o.inv[b.item] || 0) + k;
    if (b.qty <= 0) o.bids = o.bids.filter(x => x !== b);
  }
  return { n, gross, pay: Math.floor(gross * FEE), by };
}
function expire(a, t) {   // -> LC refunded for bids older than 3 days
  let back = 0; for (const b of a.bids || []) if (t - b.t >= LIFE) back += b.qty * b.price;
  if (back) { a.bids = a.bids.filter(b => t - b.t < LIFE); a.money = (a.money || 0) + back; }
  return back;
}
const held = a => (a.bids || []).reduce((s, b) => s + b.qty * b.price, 0);
module.exports = { MAX, LIFE, FEE, post, cancel, fill, expire, held };
