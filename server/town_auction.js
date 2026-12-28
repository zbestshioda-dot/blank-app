'use strict';
// 🔨 rival riders and the auction hall: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data');
module.exports = town => {
const {
  addItem, addXp, allJobs, areaId, boost, dayKey, earn, feed, jobPay, joy, lvl, markMe, market, money, need, now, online, pick, quest, rint, rnd, send, spend, stat,
  tier, toast,
} = town;

// ---- riders: "steal the customer" - an orange rival rider shows up in town; walk into them and it is a turn-based battle
const RB = require('./rbattle'), rbStats = RB.stats;
function rivalSpawn(a, force) {
  if (a.career !== 'rider' && !allJobs(a) || a.rb || a.rival || areaId(a) !== 'town') return false;
  const opts = town.reachFrom(a.x, a.y, 16, 45, 9); if (!opts.length) return false;
  const c = pick(opts), L = Math.max(1, lvl(a) + rint(-1, 1));
  a.rival = { x: c[0] + .5, y: c[1] + .5, until: now() + 180000, name: `ไรเดอร์ส้ม${pick(RB.NAMES)}`, lv: L, cust: pick(RB.CUST) };
  markMe(a); send(a, { t: 'rbfx', kind: 'spawn' });
  toast(a, `📣 ${a.rival.name} กำลังจะไปแย่งลูกค้า (${a.rival.cust}) ของคุณ! ตามไปขวางเลย (จุดสีส้มบนมินิแมพ)`, '🧡');
  return true;
}
function rivalTick(a, t) {
  if (a.career !== 'rider' && !allJobs(a)) { if (a.rival) { a.rival = null; markMe(a); } return; }
  if (a.career === 'rider' && !a.rival && !a.rb && t > (a.rivalNext || (a.rivalNext = t + rnd(45, 90) * 1000))) { a.rivalNext = t + rnd(100, 200) * 1000; rivalSpawn(a); }
  const r = a.rival; if (!r) return;
  if (t > r.until) { a.rival = null; markMe(a); return toast(a, `${r.name} แย่งลูกค้าไปส่งแล้ว... ช้าไปนิด`, '🧡', false); }
  if (areaId(a) === 'town' && Math.hypot(a.x - r.x, a.y - r.y) < 1.5) {          // caught up: battle!
    if (a.energy < 4 * D.ENERGY_MUL) { a.rival = null; markMe(a); return toast(a, `ทันตัว${r.name}แล้ว แต่หมดแรงจะแข่ง (ต้องมีพลังงาน ⚡) — มันแย่งลูกค้าไปแล้ว`, '😵', false); }
    spend(a, 4);
    const bike = a.ride && D.VEHICLES[a.ride] ? 3 : 0;
    a.rb = { foe: { ...RB.foe(r.lv), name: r.name }, me: { ...rbStats(lvl(a), bike), name: a.name, drinks: 2 }, cust: r.cust, turn: 0 }; a.rb.tell = RB.tell(a.rb);
    a.rival = null; markMe(a); send(a, { t: 'rb', start: 1, st: rbView(a) });
  }
}
const rbView = a => a.rb && { foe: a.rb.foe, me: a.rb.me, cust: a.rb.cust, tell: a.rb.tell };
function rbAct(a, m) {
  const b = a.rb; if (!b) return;
  const me = b.me, foe = b.foe;
  if (m.mv === 'run') { a.rb = null; joy(a, -2); markMe(a); return send(a, { t: 'rb', end: 'run', ev: [{ who: 'me', text: `${me.name} ยอมถอย... ${foe.name} แย่งลูกค้าไปได้` }] }); }
  const { ev, end } = RB.round(b, m.mv, Math.random, m.q);
  if (end) {
    const won = end === 'win'; a.rb = null;
    if (won) {
      const pay = Math.round(250 * jobPay(a) * (1 + boost(a, 'rider')));   // 5 ธ.ค.: flat base (was 120+40*lvl on top of jobPay: ~10k a win at Lv50)
      earn(a, pay); addXp(a, 1); stat(a, 'rbwin'); joy(a, 6);
      ev.push({ who: 'me', text: `${foe.name} หมดแรงใจ! ${b.cust} เลือกคุณ · ได้ค่าส่ง+ทิป ${money(pay)}`, win: 1 });
    } else { a.energy = Math.max(0, a.energy - 5); joy(a, -3); ev.push({ who: 'foe', text: `${me.name} หมดแรงใจ... ${foe.name} แย่งลูกค้าไปได้`, lose: 1 }); }
    markMe(a); return send(a, { t: 'rb', end: won ? 'win' : 'lose', ev, st: { foe, me } });
  }
  send(a, { t: 'rb', ev, st: rbView(a) });
}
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
  aucBid, aucClaim, aucStart, aucTick, hallOf, rbAct, rivalSpawn, rivalTick,
};
};
