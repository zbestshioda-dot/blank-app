'use strict';
// 🐚 friends on the water, and their things at a player's home: what runs in town (a part, joined by server/cmd.js `join`). Rules = seabond.js; the four themselves = town_sea.js.
const D = require('./data'), B = require('./seabond'), ANYF = require('./anyfish')(D.ANY);
module.exports = town => {
const {
  addItem, areaId, dayKey, dist, eatFeed, inOwnHome, markMe, pick, seaFolk, seaHas, seaKeep, seaSay, send, stat, toast,
} = town;
const someone = id => seaFolk.find(n => n.sf === id), here = (a, n) => !!n && !n.away && areaId(a) === 'sea' && dist(a, n) < 6;
function level(a, id, was) {   // a new step: they say so themselves
  const lv = B.level(B.pts(a.sea, id)); if (lv <= was) return; const n = someone(id);
  toast(a, lv === B.TOOL_LV ? `${n.name}นับคุณเป็น "${D.FOLK_LVN[lv]}" แล้ว มีของจะให้แลก` : `${n.name}นับคุณเป็น "${D.FOLK_LVN[lv]}" แล้ว`, '💞'); town.joy(a, 5);
}
function add(a, id, k, n) { const me = a.sea ||= {}, was = B.level(B.pts(me, id)), got = B.bond(me, id, k, dayKey(), n); if (got) { a.sd = true; level(a, id, was); } return got; }
const seaTalked = (a, id) => add(a, id, 1), seaHelped = (a, ids) => { for (const id of ids) add(a, id, 3); };
function view(a, id, more) {
  const me = a.sea || {}, F = B.FOLK[id], p = B.pts(me, id), lv = B.level(p), n = someone(id);
  return { t: 'seabond', id, npc: n.id, name: n.name, who: n.desc, p, lv, next: B.STEPS[lv + 1] || 0, from: B.STEPS[lv], gift: me.f?.[id]?.[2] === dayKey() ? 1 : 0, love: F.love, likes: F.likes, tales: B.tales(id, lv), tool: F.f, c: F.c, at: B.TOOL_LV, own: seaHas(a, F.f) ? 1 : 0, cow: me.p || 0, ...more };
}
const TOLD = { sea_meal: 'สำรับ', sea_dry: 'แผงตากปลา', sea_pen: 'อ่างปลา', sea_tide: 'ตะกร้า' };
function home(a, more) {
  const me = a.sea || {}, day = dayKey();
  return { t: 'seahome', L: Object.keys(B.TOOLS).filter(f => seaHas(a, f)).map(f => [f, f === 'sea_dry' ? B.empty(me) ? 'empty' : B.ready(me, f, day) ? 'ready' : 'wait' : B.ready(me, f, day) ? 'ready' : 'wait']), ...more };
}
function use(a, m) {
  const f = String(m.f || ''), me = a.sea ||= {}, day = dayKey(); if (!B.TOOLS[f] || !(a.furniture || []).includes(f)) return send(a, home(a)); if (!inOwnHome(a)) return toast(a, 'ต้องอยู่ที่บ้านของคุณ', '🏡', false);
  const H = me.h ||= {}, got = {}, give = (id, n = 1) => { got[id] = (got[id] || 0) + n; addItem(a, id, n); };
  if (f === 'sea_dry' && B.empty(me)) {
    const L = B.forRack(a.inv, D.ITEMS, ANYF.no(m.no)); if (!L) return toast(a, `ต้องมีปลาธรรมดาในกระเป๋า ${B.DRY} ตัว`, '🐟', false);
    for (const id of L) addItem(a, id, -1); H.sea_dry = [day, B.DRY]; a.sd = true; markMe(a); return send(a, home(a, { put: L }));
  }
  if (!B.ready(me, f, day)) return toast(a, `${TOLD[f]}ยังไม่มีอะไร พรุ่งนี้มาใหม่`, '🐚', false);
  let ate = 0;
  if (f === 'sea_dry') { give('dryfish', H.sea_dry[1]); delete H.sea_dry; }
  else { H[f] = day; if (f === 'sea_meal') { eatFeed(a, B.MEAL, 'สำรับชาวเล'); ate = 1; } else if (f === 'sea_pen') for (let i = 0; i < B.PEN; i++) give(pick(D.ANY.any_sea.ids)); else give(B.tide()); }
  a.sd = true; markMe(a); stat(a, 'seaHome', 1); send(a, home(a, { f, got, ate }));
}
function seaBond(a, m) {
  if (m.op === 'home') return send(a, home(a)); if (m.op === 'use') return use(a, m);
  const id = String(m.id || ''), F = Object.hasOwn(B.FOLK, id) && B.FOLK[id], n = F && someone(id); if (!F) return; if (!here(a, n)) return toast(a, 'เดินไปหาเขาก่อนนะ', '🐚', false);
  n.hold = Math.max(n.hold || 0, town.now() + 15000); const me = a.sea ||= {};
  if (m.op === 'present') {
    const it = String(m.item || ''), d = Object.hasOwn(D.ITEMS, it) && D.ITEMS[it]; if (!B.giftOk(d) || !(a.inv[it] > 0)) return send(a, view(a, id)); if (me.f?.[id]?.[2] === dayKey()) return toast(a, 'วันนี้ให้ไปแล้ว พรุ่งนี้ค่อยให้ใหม่นะ', '🎁', false);
    const v = B.gift(id, it); addItem(a, it, -1); add(a, id, 2, v); markMe(a); stat(a, 'seaGift', 1); seaSay(n, v > 5 ? 'ของโปรดเลย รู้ได้ยังไง' : v > 2 ? 'ชอบนะ ขอบใจ' : 'ขอบใจ'); return send(a, view(a, id, { got: v }));
  }
  if (m.op === 'tool') {
    if (seaHas(a, F.f)) return toast(a, 'มีชิ้นนี้แล้ว', '🐚', false); if (B.level(B.pts(me, id)) < B.TOOL_LV) return toast(a, 'ยังสนิทกันไม่พอ', '💞', false); if ((me.p || 0) < F.c) return toast(a, `ยังขาดอีก ${F.c - (me.p || 0)} เบี้ย`, '🐚', false);
    me.p -= F.c; seaKeep(a, F.f); a.sd = true; markMe(a); return send(a, view(a, id, { bought: 1 }));
  }
  send(a, view(a, id));
}
return {
  seaBond, seaHelped, seaTalked,
};
};
