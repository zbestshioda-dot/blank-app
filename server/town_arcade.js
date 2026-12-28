'use strict';
// 🕹️ game centre, gang games, monks' day: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), GDC = require('./gdecor');
module.exports = town => {
const {
  accounts, addItem, areaId, dayKey, feed, gangOf, gangPts, gangRoll, gangs, gdirty, lk, markMe, now, online, quest, stat, teleport, toast,
} = town;

// ------------------------------------------------------------------ 🕹️ game centre (tickets, plush toys)
const ARC = require('./arcade');   // 🕹️ rules: server/arcade.js
function plushGot(a, id) {
  addItem(a, id, 1); a.pyd = a.pyd || [];
  if (a.inv[id] === 3 && ![...(a.furniture || []), ...(a.keep || [])].includes('pg_' + id.slice(3))) toast(a, `${D.ITEMS[id].name}ครบ 3 ตัวแล้ว เย็บเป็นตุ๊กตายักษ์ได้ที่โรงช่าง`, '🧸');
  if (a.pyd.includes(id)) return;
  a.pyd.push(id);
  if (ARC.setDone(a.pyd, D.ARCADE.prizes) && !a.pydSet) {
    a.pydSet = 1; a.gems = (a.gems || 0) + D.ARCADE.setGems;
    feed(`🧸 ${a.name} สะสมตุ๊กตาเกมเซ็นเตอร์ครบทั้ง 9 ตัว!`); toast(a, `🧸 สะสมตุ๊กตาครบชุด! รับ 💎${D.ARCADE.setGems}`, '💎');
  }
}
// 🕹️ a mini-game played on a gang HQ piece: gang points (5 plays a day) + the gang's weekly record per game
// 🎉 in the HQ during the gang party: join the guest list (once) and feel happier
function partyIn(a, g) {
  const p = g?.party; if (!p || now() > p.until) return false;
  const l = lk(a); if (p.who.includes(l)) return true;
  p.who.push(l); gdirty(); markMe(a);
  toast(a, `🎉 ร่วมปาร์ตี้แก๊งแล้ว! เงินจากงาน +${Math.round(GDC.partyPay(g, l, now()) * 100)}% จนถึง 1 ชม. หลังปาร์ตี้จบ`, '🎉', true);
  return true;
}
function hqGameEnd(a, f, m) {
  const G0 = D.ARCADE.games[f.k] || D.FAIR.games[f.k], g = gangs.get(f.hq); if (!G0) return;
  const { sc, rec, ok } = GDC.gameScore(G0, (now() - f.t) / 1000, m.score); town.joy(a, 4); quest(a, 'play'); markMe(a);
  let got = '';
  if (ok && g && gangOf(a) === g) {
    const d = dayKey(); if (a.hqgd?.d !== d) a.hqgd = { d, n: 0 };
    if (a.hqgd.n < GDC.GP.day) { a.hqgd.n++; const p = GDC.gamePts(G0, sc); gangPts(a, p * GDC.GP.per); got = ` · แก๊ง +${p} แต้ม`; }
    gangRoll(g); if (g.hqb?.w !== g.week) g.hqb = { w: g.week };
    const b = g.hqb[f.k];
    if (rec > 0 && (!b || rec > b[1])) { g.hqb[f.k] = [a.name, rec]; gdirty(); got += ' · 🏆 สถิติแก๊งใหม่!';
      if (b) for (const l of Object.keys(g.mem)) { const o = accounts.get(l); if (o?.ws && o !== a) toast(o, `🏆 ${a.name} ทำสถิติแก๊ง${G0.name}ใหม่ ${rec} คะแนน!`, '🏆'); } }
  }
  return toast(a, `${G0.icon || '🎯'} ${G0.name}: ${rec} คะแนน${got}`, '🕹️', !!got);
}
function arcEnd(a, g, m) {
  const secs = (now() - g.t) / 1000; if (secs > 3) quest(a, 'play');
  if (g.k === 'claw') {                 // m.score = index of the toy under the claw (-1: missed), m.x = where the claw dropped (0..1)
    const i = g.grab ?? Math.floor(+m.score), t = g.toys[i], x = g.gx ?? +m.x;
    const ok = ARC.clawOk(t, g.hold[i], x, D.ARCADE.claw.aim, secs);
    town.joy(a, 3); stat(a, 'claw'); markMe(a);
    if (!ok) return toast(a, t && Math.abs(x - t.x) <= D.ARCADE.claw.aim ? 'โอ๊ย! ตุ๊กตาหลุดก้ามคีบ ลองอีกทีนะ' : 'คีบพลาด ลองเล็งใหม่นะ', '🧸', false);
    plushGot(a, t.id); markMe(a);
    if (t.id === 'py_gold') feed(`🏅 ${a.name} คีบได้ตุ๊กตาหมีทองคำจากตู้คีบ!!`);
    return toast(a, `🎉 คีบได้${D.ITEMS[t.id].name}!`, '🧸');
  }
  const G0 = D.ARCADE.games[g.k]; if (!G0) return;
  const { sc, tix } = ARC.arcScore(G0, secs, m.score);
  a.tix = (a.tix || 0) + tix; town.joy(a, 4); stat(a, 'arcade'); markMe(a);
  return toast(a, `${G0.icon} ${G0.name}: ${sc} คะแนน · ได้ตั๋ว 🎟️${tix} (มีทั้งหมด ${a.tix})`, '🎟️', tix > 0);
}
// fishing from any water's edge: a spot made on the fly where the player stands
function waterSpot(a) {
  const pool = D.waterPool(a.x, a.y); if (!pool) return null;
  return { id: 'water', type: 'pier', pool, label: 'ตกปลา', icon: '🎣', x: a.x, y: a.y, r: 3, area: areaId(a) };
}
// the abbot's rounds: every 2-5 minutes he walks to the lotus pond; whoever is still fishing there 10 s after his warning is sent out to the temple gate
let monkT = now() + 120e3;
function monkTick() {
  const t = now(); if (t < monkT) return;
  monkT = t + 120e3 + Math.random() * 180e3;
  if (![...online.values()].some(o => o.cast?.pool === 'temple')) return;
  town.toArea('temple', { t: 'toast', msg: '🙏 หลวงพ่อเดินมาตรวจสระบัว! "ใครแอบตกปลาในวัด อาตมาจะไล่ออกนะโยม" · รีบเก็บเบ็ดภายใน 10 วิ!', icon: '🧘', ok: false });
  setTimeout(() => {
    const g = D.GATES.town_from_temple;
    for (const o of online.values()) if (o.cast?.pool === 'temple' && areaId(o) === 'temple') {
      teleport(o, g.x, g.y); toast(o, 'โดนหลวงพ่อไล่ออกไปหน้าวัด! "ปลาในวัดเขาปล่อยทำบุญนะโยม"', '🧘', false);
    }
  }, 10e3);
}
setInterval(() => { try { monkTick(); } catch (e) { console.error('monkTick', e); } }, 5e3).unref?.();

return {
  arcEnd, hqGameEnd, partyIn, plushGot, waterSpot,
};
};
