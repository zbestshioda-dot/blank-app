'use strict';
// 💰 what a player owns, in LC (wealth titles, the rich list, profiles). Things that were GIVEN are not counted: the starter
// cabin and its two veg plots made a newcomer with 3,000 LC "worth" 38,905 and the 50,000 coin came first of all (play-test 22 Dec).
const FREE_FIELDS = new Set(['gfield', 'gfield#2']), fb = k => String(k).split('#')[0];
// extra = { stocks, held }: money in shares and in open buy orders
function worth(a, D, extra = {}) {
  const priced = k => D.FURNITURE[fb(k)]?.price || 0, items = (id, q) => (D.ITEMS[id]?.base || 0) * q * .5;
  let w = (a.money || 0) + (a.bank || 0) - (a.loan || 0) + (extra.stocks || 0) + (extra.held || 0);
  for (const [k, q] of Object.entries(a.inv || {})) w += items(k, q);
  for (const L of a.listings || []) w += items(L.item, L.qty);
  for (const t of Object.values(a.tools || {})) for (let i = 0; i < t; i++) w += (D.TOOL_PRICES[i] || 0) * .5;
  if (a.hown) w += (a.hown.paid || 0) * .7 + (a.yz || []).reduce((t, z, n) => t + (D.YARD.price[n] || 0) * .5, 0);   // only what was paid for it
  for (const k of a.furniture || []) if (!(a.yfree && FREE_FIELDS.has(k))) w += priced(k) * .5;
  for (const k of a.keep || []) w += priced(k) * .5;
  if (a.garden) w += 1500;   // a lot on the old farm map, paid back at the next login (refund.js)
  return w;
}
module.exports = { worth };
