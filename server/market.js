'use strict';
// 🏪 the central market between players: who sells a thing (cheapest first) and the price list the page shows before you buy. Pure (no sockets, no saving): index.js moves the money
const FEE = 0.92;                                  // the seller gets 92%, the market keeps 8% (same as server/bids.js)
const net = price => Math.floor(price * FEE);
// [[listing, owner]] of everybody but `a`, cheapest first
function offers(accounts, a, id) {
  const out = []; for (const o of accounts) if (o !== a) for (const L of o.listings || []) if (L.item === id && L.qty > 0) out.push([L, o]);
  return out.sort((x, y) => x[0].price - y[0].price);
}
// what the page may know: price, how many, the seller's name and face. Never a login or a phone number. At most `rows` sellers and `max` pieces (one purchase)
function book(list, face, max = 50, rows = 12) {
  const b = []; let n = 0;
  for (const [L, o] of list) { if (n >= max || b.length >= rows) break; const q = Math.min(L.qty, max - n); n += q; b.push({ p: L.price, q, n: o.name, f: face(o) }); }
  return { n, b };
}
const total = (b, n) => { let t = 0; for (const r of b) { const k = Math.min(n, r.q); t += k * r.p; n -= k; if (n <= 0) break; } return t; };   // what the first n pieces cost
module.exports = { FEE, net, offers, book, total };
