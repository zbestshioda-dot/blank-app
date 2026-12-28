'use strict';
// 🍳 the cooking battle: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data');
module.exports = town => {
const {
  ST, addItem, markMe, now, send, toast,
} = town;

// ---- the cooking battle: carry each ingredient around the kitchen (pantry -> board / pan / pot / grill -> plate -> serve)
const KITCHEN = require('./kitchen'), ANYF = require('./anyfish')(D.ANY);
function cookUse(a, s) {
  const c = a.cook; if (!c) return toast(a, 'ยังไม่มีออเดอร์ · รับออเดอร์ที่เคาน์เตอร์ครัว (ปรุงอาหาร)', '🍳', false);
  const r = KITCHEN.use(c, s.type.slice(1), { t: now(), item: id => D.ITEMS[id], has: id => (a.inv[id] || 0) >= 1, other: k => ANYF.spare(k, a.inv, c.no || [], D.ITEMS), grillMax: D.COOK.grillMax });
  if (r.fail) a.cook = null;
  if (r.use) addItem(a, r.use, -1);
  if (r.mark) markMe(a);
  if (r.fx) send(a, { t: 'kfx', kind: r.fx });
  if (r.say) toast(a, r.say, r.icon, r.ok);
}
function cookTick(a, t, dt) {
  const c = a.cook;
  if (t > c.until) { a.cook = null; markMe(a); send(a, { t: 'kfx', kind: 'fail' }); return toast(a, `⏰ หมดเวลา! ลูกค้ารอ${D.ITEMS[c.rid].name}ไม่ไหว ออเดอร์ล้มเหลว`, '😢', false); }
  const room = D.roomAt(a.x, a.y); if (room?.rk !== 'kitchen') return;
  const near = at => { const st = ST[at === 'board' ? 'k_board' : 'k_pan']; return Math.hypot(a.x - st.x, a.y - st.y) < 1.5; };
  const { changed, live, ev } = KITCHEN.tick(c, t, dt, near, D.COOK);
  for (const e of ev) { send(a, { t: 'kfx', kind: e.fx }); if (e.fx === 'burnt') toast(a, `🔥 ${D.ITEMS[e.ing].name}${e.at === 'grill' ? 'ไหม้' : 'เละ'}แล้ว! รีบเอาไปทิ้งแล้วทำใหม่`, '💀', false); }
  if (changed) markMe(a);
  if (live && t > c.ckAt) { c.ckAt = t + 200; send(a, { t: 'ck', prog: c.comps.map(cp => +cp.prog.toFixed(2)) }); }
}

return {
  cookTick, cookUse,
};
};
