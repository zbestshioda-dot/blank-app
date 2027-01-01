'use strict';
// 🎱 the gacha machine: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), FLY = require('./fly'), GACHA = require('./gacha'), WHEEL = require('./wheel'), crypto = require('crypto');
module.exports = town => {
const {
  broadcast, feed, gdirty, godInf, isAdmin, ledAdd, ledSweep, markMe, now, online, send, sysMail, toast,
} = town;

// 🎱 the gacha machine (rules: server/gacha.js). Admins only until one of them opens it for everyone from its own window (gachaOn, saved with the town)
const GC_F = { o: 'outfits', p: 'pets', v: 'vehicles', w: 'wgs' }, GC_D = { o: D.OUTFITS, p: D.PETS, v: D.VEHICLES, w: FLY.WINGS };
const gcHas = a => isAdmin(a) ? k => a.gc.w.includes(k) : k => (a[GC_F[k[0]]] || []).includes(k.slice(2));   // admins are given every outfit, pet… at login: for them only what the machine gave counts
const gachaSend = (a, x) => send(a, { t: 'gacha', on: town.gachaOn, g: a.gc, own: GACHA.ONCE.filter(gcHas(a)), ...x });
// the opening: everybody's letter with a free ticket. Who is on gets it at once, the others when they come in (4 s after login, then looked at every minute)
function gcLetter(a) {
  if (!town.gachaOn || !a.login) return;
  if (WHEEL.nyDue(a, now())) { a.gc = { ...GACHA.state(a.gc), y: 1 }; sysMail(a, WHEEL.NY.text, { items: { gticket: WHEEL.NY.n } }, undefined, 'gacha'); }   // 🎆
  if (!GACHA.letterDue(a, now())) return;
  a.gc = { ...GACHA.state(a.gc), l: 1 }; sysMail(a, GACHA.LETTER, { items: { gticket: 1 } }, undefined, 'gacha');
}
function gachaOp(a, m) {
  if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะหมุนตู้กาชาได้', '🎱', false);
  if (!town.gachaOn && !isAdmin(a)) return toast(a, 'ตู้กาชายังไม่เปิด', '🎱', false);
  const g = a.gc = GACHA.state(a.gc), has = gcHas(a); let res;
  if (m.op === 'look') { if (!g.o) { g.o = 1; markMe(a); } g.b = WHEEL.state(g.b, town.dayKey()); return gachaSend(a, { tb: GACHA.TABLE, wt: WHEEL.TABLE }); }
  if (m.op === 'on') {
    if (!isAdmin(a)) return; town.gachaOn = m.v ? 1 : 0; gdirty(); for (const o of online.values()) { send(o, { t: 'gacha', on: town.gachaOn }); markMe(o); gcLetter(o); }
    return toast(a, town.gachaOn ? 'เปิดตู้กาชาให้ผู้เล่นทุกคนแล้ว · ส่งจดหมายพร้อมตั๋วฟรีให้ทุกคน' : 'ปิดตู้กาชาแล้ว เห็นเฉพาะแอดมิน', '🎱');
  }
  if (!town.cd(a, 'gacha', 700, true)) return;
  if (m.op === 'spin') {   // 🎡 the plain wheel: one free a day, then LC
    const b = g.b = WHEEL.state(g.b, town.dayKey()), c = WHEEL.price(b);
    if (c < 0) return toast(a, 'วันนี้หมุนครบแล้ว พรุ่งนี้มีหมุนฟรีรออยู่', '🎡', false);
    if (c) { ledSweep(a); if (!town.pay(a, c)) return; ledSweep(a, '🎡 หมุนวงล้อ'); }
    const s = WHEEL.spin(b, crypto.randomInt(1000), now()); town.noteAt = 0;
    for (const p of s.got) { if (p.k === 'm') { a.money += p.n; ledAdd(a, p.n, '🎡 วงล้อ'); } else town.addItem(a, p.k.slice(2), p.n); }
    markMe(a); return gachaSend(a, { spin: s });
  }
  if (m.op === 'pull') {
    const n = m.n === 10 ? 10 : 1, cost = n === 10 ? GACHA.COST10 : GACHA.COST;
    if ((a.inv.gticket || 0) >= n) town.addItem(a, 'gticket', -n);
    else if (!godInf(a)) { if ((a.gems || 0) < cost) return toast(a, `เพชรไม่พอ ต้องใช้ 💎${cost} (มี 💎${a.gems || 0})`, '💎', false); a.gems -= cost; }
    res = GACHA.pull(g, n, has, x => crypto.randomInt(x), now());
  } else if (m.op === 'swap') { const r = GACHA.swap(g, String(m.k || ''), has, now()); if (r.err) return toast(a, r.err, '⭐', false); res = [r]; }
  else return;
  town.noteAt = 0;   // 📓 what came out is written down within a second
  for (const r of res) {
    const [k, id] = r.k.split(':'), f = GC_F[k]; if (r.d || k === 's') continue;   // ⭐ are already counted
    if (k === 'm') { a.money += r.n; ledAdd(a, r.n, '🎱 ตู้กาชา'); } else if (k === 'i') town.addItem(a, id, r.n);
    else { if (!(a[f] || []).includes(id)) a[f] = [...(a[f] || []), id]; if (r.c === 3 && town.gachaOn && !isAdmin(a) && !a.ai) setTimeout(() => { broadcast({ t: 'gwin', id: a.id, n: a.name, k: r.k }); feed(k === 'w' ? `🏆 ${a.name} ได้รางวัลใหญ่สุดของตู้กาชา: ${GC_D[k][id].name}!` : `🎱 ${a.name} ได้${GC_D[k][id].name}จากตู้กาชา!`); }, res.length > 1 ? 8000 : 4000); }   // (the town hears it once the capsules are open: not before the winner)
  }
  markMe(a); gachaSend(a, { res });
}

return {
  gachaOp, gcLetter,
};
};
