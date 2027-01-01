'use strict';
// 🏮 players' stalls at the square: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), SF = require('./safety');
module.exports = town => {
const {
  ST, accounts, areaId, cleanText, dist, markMe, money, send, toast,
} = town;

// 🏮 Player square stalls (live player-to-player stalls at town square, 3% fee; returned safely on disconnect/shutdown)
const STL = require('./stalls');   // looks, fee, what others see, the check before a sale
const stalls = new Map();
// Stall objects also go into public listings. Keep the seller's receipts separate.
const stallBooks = new WeakMap();
function recordStallSale(st, item, qty, gross, net) {
  let book = stallBooks.get(st);
  if (!book) {
    book = { units: 0, gross: 0, net: 0, recent: [] };
    stallBooks.set(st, book);
  }
  book.units += qty;
  book.gross += gross;
  book.net += net;
  book.recent.unshift({ item, qty, gross, net });
  if (book.recent.length > 5) book.recent.pop();
}
let stallSeq = 1;
function stallClose(a, silent) {
  const l = town.lk(a), st = stalls.get(l); if (!st) return;
  stalls.delete(l); delete a.stl;   // save-ok: its goods went back to the bag
  for (const x of st.items) town.addItem(a, x.item, x.qty);
  a.sd = true;
  if (!silent && a.ws) { markMe(a); toast(a, '🏮 ปิดแผงลอยและคืนของที่เหลือเข้ากระเป๋าแล้ว', '🏮'); }
}
// 🏪 once the lakeside pavilion stands (works.js) a stall goes on selling there for a day after its owner left. a.stl = the same stall, saved in the owner's own record:
// its goods are only ever in one place, and a town that stops suddenly loses none of them
const canStay = () => town.worksBuilt('market');
function stallLeave(a) {   // the owner goes, or the town restarts
  const st = stalls.get(town.lk(a)); if (!st) return;
  if (!canStay() || !st.items.length || a.guest) return stallClose(a, true);
  if (!st.until) st.until = town.now() + STL.STAY; a.sd = true; town.dirty = true;
}
function stallsBack() {   // the town starts
  const t = town.now();
  for (const a of accounts.values()) { const s = a.stl; if (!s) continue; const l = town.lk(a);
    if (!Array.isArray(s.items)) { delete a.stl; continue; }   // save-ok: not a stall, holds nothing
    stalls.set(l, s); s.l = l; for (const x of s.items) stallSeq = Math.max(stallSeq, x.id + 1);
    if (STL.keeps(s, canStay(), t)) { s.id = town.nextId++; if (!s.until) { s.until = t + STL.STAY; a.sd = true; } } else stallOver(a, s); }
}
const soldWhile = s => s.away ? ` ขายได้ ${s.away[0]} ชิ้น เป็นเงิน ${money(s.away[1])}` : '';
function stallOver(a, s) {   // its day is over, or all is sold
  const left = s.items.reduce((n, x) => n + x.qty, 0), was = s.until; stallClose(a, true); town.dirty = true;
  const rest = left ? `ของที่เหลือ ${left} ชิ้นกลับเข้ากระเป๋าแล้ว` : 'ขายหมดทุกชิ้น';
  if (was) town.sysMail(a, `แผงของคุณที่ศาลาตลาดริมน้ำปิดแล้ว${soldWhile(s)} ${rest}`);
}
function stallHome(a) {   // the owner is back: the stall is theirs again, where it stood
  const s = stalls.get(town.lk(a)); if (!s) return; s.id = a.id; const w = soldWhile(s); delete s.until; delete s.away; a.sd = true;
  if (w) setTimeout(() => a.ws && toast(a, `🏮 ระหว่างที่คุณไม่อยู่ แผง${w.trim()}`, '💰'), 5000);
}
function stayTick() { const t = town.now(); for (const s of [...stalls.values()]) { if (!s.until) continue; const a = accounts.get(s.l); if (a && !a.ws && (t >= s.until || !s.items.length || a.ban && (!a.ban.until || a.ban.until > t))) stallOver(a, s); } }
setInterval(() => { try { stayTick(); } catch (e) { console.error('stayTick', e); } }, 30e3).unref?.();
const nearSpot = a => areaId(a) === 'town' && (!!ST.square && dist(a, ST.square) <= STL.NEAR || canStay() && dist(a, ST.works_market) <= STL.NEAR / 2);
const AURA = require('./aura'), { AURAS, AURA_FX } = AURA;
const PLIKE = require('./plike');   // ❤️ profile hearts
const SHOW = require('./show');   // 🌅 the show scene on the player page
const SHABU = require('./shabu'), shabuPots = new Map();   // 🍲 shabu pot at home (house idx -> pot; not saved: 10 minutes)   // ✨ walking auras: list + rules in server/aura.js
const daySold = { d: '', m: {} };
function trackSale(id, q) {
  if (!id || !(q > 0) || !D.ITEMS[id]) return;
  const d = town.dayKey(); if (daySold.d !== d) { daySold.d = d; daySold.m = {}; }
  daySold.m[id] = (daySold.m[id] || 0) + q;
}
function hotItems() {
  const d = town.dayKey(); if (daySold.d !== d) return [];
  return Object.entries(daySold.m).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, q]) => ({ id, q }));
}
function friendAct(o) {
  if (o.cast) return '🎣 กำลังตกปลา';
  if (stalls.has(town.lk(o))) return '🏮 เปิดแผงลอย';
  if (o.dg) return '⚔️ ลุยดันเจี้ยน';
  if (o.hgI != null) return '👻 บ้านผีสิง';
  return D.areaAt(o.x, o.y)?.name || D.areaAt(o.x, o.y)?.label || '';
}
function stallView(a) {
  const mine = stalls.get(town.lk(a)) || null, list = [...stalls.values()].filter(s => s.items.length > 0 || s === mine).map(s => { const o = accounts.get(s.l); return STL.pub(s, o && town.faceOf(o)); });
  return { t: 'stalls', list, mine: mine && STL.pub(mine), sales: stallBooks.get(mine) || null, atSq: nearSpot(a) ? 1 : 0, stay: canStay() ? 1 : 0 };
}
function stallOp(a, m) {
  const l = town.lk(a);
  if (m.op === 'list') return send(a, stallView(a));
  if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะใช้งานแผงลอยได้นะ', '🏮', false);
  if (m.op === 'open') {
    if (!nearSpot(a)) return toast(a, 'ต้องยืนแถวลานน้ำพุ/จัตุรัสกลางเมืองถึงจะตั้งแผงลอยได้', '🏮', false);
    const sign = cleanText(m.sign, 24) || `แผงของ ${a.name}`;
    if (SF.badName(sign)) return toast(a, 'ชื่อป้ายแผงมีคำไม่สุภาพ', '🏮', false);
    const cur = stalls.get(l);
    if (cur) { cur.sign = sign; cur.x = a.x; cur.y = a.y; cur.theme = a.stallTheme || 'classic'; }
    else stalls.set(l, a.stl = { l, id: a.id, name: a.name, sign, theme: a.stallTheme || 'classic', x: a.x, y: a.y, items: [] });
    a.sd = true;
    toast(a, `🏮 ตั้งแผงลอย "${sign}" แล้ว! เพิ่มของวางขายได้สูงสุด 3 รายการ (ค่าธรรมเนียมแค่ 3%)`, '🏮');
    return send(a, stallView(a));
  }
  if (m.op === 'close') { stallClose(a); return send(a, stallView(a)); }
  if (m.op === 'add') {
    if (!town.cd(a, 'stalla', 400, true)) return;
    const st = stalls.get(l); if (!st) return toast(a, 'กดเปิดแผงลอยก่อนนะ', '🏮', false);
    if (st.items.length >= STL.MAX) return toast(a, 'วางขายบนแผงลอยได้พร้อมกันสูงสุด 3 รายการ', '🏮', false);
    const id = String(m.item || ''), it = D.ITEMS[id];
    const qty = Number.isFinite(+m.qty) ? Math.floor(+m.qty) : 0, price = Number.isFinite(+m.price) ? Math.floor(+m.price) : 0;
    if (!it || it.egg || it.nosell || !(qty > 0) || !(price > 0)) return toast(a, 'เลือกของ ใส่จำนวน และราคาให้ถูกต้อง', '⚠️', false);
    if ((a.inv[id] || 0) < qty) return toast(a, 'มีของไม่พอในกระเป๋า', '⚠️', false);
    if (price > it.base * 5) return toast(a, `ตั้งราคาได้ไม่เกิน ${money(it.base * 5)}/ชิ้น`, '⚠️', false);
    town.addItem(a, id, -qty); st.items.push({ id: stallSeq++, item: id, qty, price }); a.sd = true; town.dirty = true; markMe(a);
    toast(a, `🏮 วางขาย ${it.icon}${it.name} x${qty} ชิ้นละ ${money(price)} บนแผงแล้ว`, '🏮');
    return send(a, stallView(a));
  }
  if (m.op === 'rem') {
    const st = stalls.get(l); if (!st) return;
    const x = st.items.find(q => q.id === +m.id); if (!x) return;
    st.items = st.items.filter(q => q !== x); town.addItem(a, x.item, x.qty); a.sd = true; markMe(a);
    toast(a, `เก็บ ${D.ITEMS[x.item]?.name || ''} คืนกระเป๋าแล้ว`, '📦');
    return send(a, stallView(a));
  }
  if (m.op === 'buy') {
    if (!town.cd(a, 'stallb', 400, true)) return;
    const st = STL.find(stalls, m.owner), x = STL.pick(st, l, m), q = m.qty;
    if (!x) {
      toast(a, 'รายการหรือจำนวนไม่ตรง กรุณาเลือกใหม่', '🏮', false);
      return send(a, stallView(a));
    }
    const cost = q * x.price; if (!town.pay(a, cost)) return;
    x.qty -= q; if (x.qty <= 0) st.items = st.items.filter(k => k !== x);
    town.addItem(a, x.item, q); trackSale(x.item, q); a.sd = true; markMe(a);
    town.dirty = true; town.noteAt = 0; const o = accounts.get(st.l);   // buyer and seller are written down together
    if (o) { o.sd = true;
      const net = STL.net(cost);
      town.credit(o, net, a);
      recordStallSale(st, x.item, q, cost, net); if (st.until) { st.away = [(st.away?.[0] || 0) + q, (st.away?.[1] || 0) + net]; }
      town.stat(o, 'psold', q);
      if (o.ws) { markMe(o); toast(o, `🏮 ${a.name} ซื้อ ${D.ITEMS[x.item]?.icon || ''}${D.ITEMS[x.item]?.name || ''} x${q} จากแผงของคุณ ได้ ${money(net)}!`, '💰'); send(o, stallView(o)); }
    }
    toast(a, `🛍️ ซื้อ ${D.ITEMS[x.item]?.icon || ''}${D.ITEMS[x.item]?.name || ''} x${q} จากแผง "${st.sign}" แล้ว (${money(cost)})`, '🏮');
    return send(a, stallView(a));
  }
}

return {
  AURAS, AURA_FX, daySold, friendAct, hotItems, shabuPots, stallClose, stallHome, stallLeave, stallOp, stallsBack, stallView, stalls, trackSale,
};
};
