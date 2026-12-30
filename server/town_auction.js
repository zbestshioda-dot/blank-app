'use strict';
// 🔨 the auction hall: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data');
module.exports = town => {
const {
  addItem, addXp, areaId, dayKey, earn, feed, joy, markMe, market, money, need, now, online, quest, send, spend, stat,
  tier, toast,
} = town;

// ---- the auction house (merchants): a lot comes up, you and three rival bidders each hand in one sealed bid (a guess of
// what it is worth); the highest bid wins and pays it. The house buys the lot back from the winner at its true value,
// so bidding under the true value is profit and bidding over it is a loss. An appraiser gives a rough range.
const WAUC = require('./wauc');
// 👥 the shared lot (user-set 17 Dec): a lot opened in the auction hall is shared by every merchant who opens a lot while
// it still has time; each keeps an own copy (same items, bots, true value) and the hall keeps everyone's sealed bids.
const hallOf = c => c && town.aucHall && c.hall === town.aucHall.id ? town.aucHall : null;
const hallMark = h => { for (const n of h.ppl) { const o = town.byName(n); if (o?.ws) markMe(o); } };
function aucStart(a, m = {}) {
  if (!need(a, 'merchant')) return;
  if (a.auc && a.auc.stage === 'bid') return;
  if ((a.aucNext || 0) > now()) return toast(a, 'ล็อตถัดไปกำลังขึ้นเวที รอแป๊บ', '⏳', false);
  if (WAUC.todayProfit(a, dayKey()) >= WAUC.DAY_CAP) return toast(a, `💰 วันนี้กำไรจากการประมูลครบ ${money(WAUC.DAY_CAP)} แล้ว พรุ่งนี้มาใหม่นะ`, '🔨', false);
  if (a.auc?.pend) aucClaim(a, 'cash');   // a won lot left unclaimed: sold back to the house
  const t = now(), secret = !!m.secret;
  if (secret && a.aucS === dayKey()) return toast(a, '🎯 ล็อตลับวันนี้เปิดไปแล้ว พรุ่งนี้มีใหม่', '🔨', false);
  if (!spend(a, 4)) return;
  if (secret) { a.aucS = dayKey(); a.auc = WAUC.lot(D.ITEMS, id => market[id]?.mult || 1, tier(a, 'merchant'), t, Math.random, true); markMe(a); return send(a, { t: 'afx', kind: 'gavel' }); }
  const h = town.aucHall && town.aucHall.until - t > 6000 ? town.aucHall : null;
  if (h && !h.ppl.has(a.name)) {   // join the lot already on the stage
    a.auc = { ...h.lot, bots: h.lot.bots.map(x => ({ ...x })), my: 0, hall: h.id }; h.ppl.add(a.name);
    hallMark(h); toast(a, `👥 เข้าร่วมล็อตเดียวกับพ่อค้าคนอื่น (${h.ppl.size} คน)`, '🔨');
  } else {
    a.auc = WAUC.lot(D.ITEMS, id => market[id]?.mult || 1, tier(a, 'merchant'), t);
    town.aucHall = { id: t + ':' + a.name, lot: { ...a.auc, bots: a.auc.bots.map(x => ({ ...x })) }, until: a.auc.until, ppl: new Set([a.name]), bids: {} }; a.auc.hall = town.aucHall.id;
    for (const o of online.values()) if (o !== a && o.career === 'merchant' && areaId(o) === 'r_warehouse' && !(o.auc && o.auc.stage === 'bid')) toast(o, `🔨 ${a.name} เปิดล็อตใหม่ · กด "เปิดล็อต" ภายใน ${Math.round((town.aucHall.until - t - 6000) / 1000)} วินาที เพื่อแข่งล็อตเดียวกัน`, '👥');
  }
  markMe(a); send(a, { t: 'afx', kind: 'gavel' });
}
function aucBid(a, m) {
  const c = a.auc; if (!c || c.stage !== 'bid' || now() > c.until) return;
  const v = Math.round(+m.amt || 0); if (!(v > 0)) return toast(a, 'ใส่ราคาที่จะประมูลก่อน', 'ℹ️', false);
  if (v > a.money) return toast(a, `เงินสดไม่พอ (มี ${money(a.money)})`, '💸', false);
  c.my = v; c.myAt = now(); markMe(a); send(a, { t: 'afx', kind: 'bid' });
  const h = hallOf(c); if (h) { h.bids[a.name] = { bid: v, at: c.myAt }; hallMark(h); }
}
// 📦 a won lot: sell it back to the house now (true value, inside the daily profit cap) or take the goods to sell to players
function aucClaim(a, how) {
  const c = a.auc; if (!c || !c.pend) return;
  c.pend = 0;
  if (how === 'items') {
    for (const [id, q] of Object.entries(c.items)) addItem(a, id, q);
    c.net = null; c.took = 1; toast(a, '📦 รับของเข้ากระเป๋าแล้ว · วางขายให้ผู้เล่นได้ที่แผงลอยหน้าน้ำพุหรือตลาดกลาง', '🛒');
  } else {
    const po = WAUC.payout(a, c, c.paid, dayKey()), net = po.net; earn(a, po.pay, true); c.net = net;
    if (po.capped) toast(a, `💰 กำไรวันนี้ครบ ${money(WAUC.DAY_CAP)} แล้ว รอบนี้ได้กำไรแค่ ${money(net)}`, '🔨', false);
    if (net > 0) joy(a, 3);
    toast(a, net >= 0 ? `💰 ขายคืนโรงประมูล ได้ ${money(po.pay)} · กำไร ${money(net)}` : `📉 ขายคืนได้ ${money(po.pay)} · ขาดทุน ${money(-net)}`, net >= 0 ? '💰' : '📉', net >= 0);
    if (c.secret && net >= 3000) feed(`🎯 พ่อค้า ${a.name} ทำกำไร ${money(net)} จากล็อตลับวันนี้ที่โรงประมูล!`);
  }
  markMe(a);
}
function aucTick(a, t) {
  const c = a.auc;
  if (c.pend && t - c.until > 120e3) return aucClaim(a, 'cash');   // nobody chose in 2 minutes: sold back to the house
  if (c.stage !== 'bid') return;
  for (const b of c.bots) if (!b.sent && t >= b.at) { b.sent = true; markMe(a); }
  if (t < c.until) return;
  const h = hallOf(c), others = h ? Object.entries(h.bids).map(([name, x]) => ({ name, bid: x.bid, at: x.at })) : [];
  const win = WAUC.close(c, a.name, others);
  a.aucNext = t + 2500;
  if (win.me && a.money < win.bid) {
    c.win = 'สละสิทธิ์ (เงินไม่พอ)'; toast(a, `🔨 เงินสดไม่พอจ่ายค่าประมูล ${money(win.bid)} — สละสิทธิ์รอบนี้`, '💸', false);
  } else if (win.me) {
    a.money -= win.bid; c.paid = win.bid; c.pend = 1;
    addXp(a, .6); quest(a, 'buy', 1); stat(a, 'wholesale', Object.values(c.items).reduce((x, y) => x + y, 0));
    toast(a, `🔨 ชนะประมูล! จ่าย ${money(win.bid)} · เลือก: ขายคืนโรงประมูล หรือรับของไปขายเอง`, '🔨', true, 'auc');
  } else { if (c.my) addXp(a, .2); toast(a, `🔨 ${win.name} ชนะไปที่ ${money(win.bid)} (มูลค่าจริง ${money(c.real)})${c.my ? ' · ได้ EXP อาชีพจากการลงสนาม' : ''}`, '🔨', false, 'auc'); }   // 📈 a bid that lost still teaches a little
  send(a, { t: 'afx', kind: win.me ? 'win' : 'other' }); markMe(a);
}

return {
  aucBid, aucClaim, aucStart, aucTick, hallOf,
};
};
