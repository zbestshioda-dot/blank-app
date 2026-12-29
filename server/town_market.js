'use strict';
// 🏪 buy orders and unsold listings: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const BD = require('./bids'), D = require('./data');
module.exports = town => {
const {
  accounts, credit, markMe, money, now, quest, stat, sysMail, toast,
} = town;

// 📢 buy orders (server/bids.js): every open order for an item, and the seller's side of a sale into them
const bidOffers = id => { const out = []; for (const o of accounts.values()) for (const b of o.bids || []) if (b.item === id && b.qty > 0) out.push([b, o]); return out; };
const bidBest = (a, id) => bidOffers(id).reduce((m, [b, o]) => o === a ? m : Math.max(m, b.price), 0);
function bidSell(a, id, q, min) {   // -> the fill (or null when nobody bought); takes the items from a, pays a, tells the buyers
  const it = D.ITEMS[id], r = BD.fill(bidOffers(id), a, Math.min(q, a.inv[id] || 0), min); if (!r.n) return null;
  town.addItem(a, id, -r.n); const got = r.pay; credit(a, got, [...r.by.keys()][0]);   // the buyer's own money, held since the order: exactly 92% of it, no work bonus on top and no daily cap (two friends could print money)
  stat(a, 'psold', r.n); quest(a, 'sell', r.n); markMe(a); town.wdAt = 0;
  for (const [o, n] of r.by) { o.sd = true; town.dirty = true; town.lbNote(o, '📢', `${a.name} ขาย ${it.icon}${it.name} ${n} ชิ้นตามที่คุณประกาศรับซื้อ`); if (o.ws) { toast(o, `📢 ได้ ${it.icon}${it.name} x${n} จาก ${a.name} ตามที่ประกาศรับซื้อ`, '📦'); markMe(o); } }
  toast(a, `📢 ขาย ${it.icon}${it.name} x${r.n} ให้คนที่ประกาศรับซื้อ ได้ ${money(got)}`, '💰');
  return r;
}
// ------------------------------------------------------------------ market: unsold listings go back to the seller's bag after 7 days
const LIST_AUTO = 7 * 864e5;   // (was: the town bought them at 40% after 3 days — new money from nowhere; now only players buy)
function listingsTick() {
  const t = now();
  for (const o of accounts.values()) {
    { const back = BD.expire(o, t); if (back) { o.sd = true; town.dirty = true; town.wdAt = 0; if (o.ws) { toast(o, `📢 ประกาศรับซื้อครบ 3 วัน คืนเงินที่กันไว้ ${money(back)}`, '💰'); markMe(o); } else sysMail(o, `📢 ประกาศรับซื้อของคุณครบ 3 วันแล้ว คืนเงินที่กันไว้ ${money(back)} เข้ากระเป๋าแล้ว`); } }
    const L0 = o.listings || []; if (!L0.length) continue;
    const back = L0.filter(L => (L.t || (L.t = t)) && t - L.t >= LIST_AUTO); if (!back.length) continue;
    o.listings = L0.filter(L => !back.includes(L)); for (const L of back) town.addItem(o, L.item, L.qty); o.sd = true; town.dirty = true; town.wdAt = 0;
    const n = back.reduce((s, L) => s + L.qty, 0), what = back.map(L => `${D.ITEMS[L.item]?.icon || ''}${D.ITEMS[L.item]?.name || L.item} x${L.qty}`).join(', ');
    if (o.ws) { toast(o, `🏪 ของที่วางขายครบ 7 วันยังไม่มีคนซื้อ เก็บกลับเข้ากระเป๋าแล้ว ${n} ชิ้น`, '📦'); markMe(o); }
    else sysMail(o, `🏪 ของที่คุณวางขายไว้ครบ 7 วันแล้วยังไม่มีคนซื้อ เก็บกลับเข้ากระเป๋าให้แล้ว: ${what}`);
  }
}

return {
  bidBest, bidSell, listingsTick,
};
};
