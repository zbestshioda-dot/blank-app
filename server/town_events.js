'use strict';
// 📰 morning paper, the 03:17 shadow, night market: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), NLOOK = require('./npclook');
module.exports = town => {
const {
  ST, accounts, areaId, bkHour, credit, dist, feed, isAdmin, ledSweep, lk, markMe, money, now, online, pick, send, toast,
} = town;

// 📰 the morning paper: yesterday's headlines (logged as they happen) + who is richest + today's birthdays
const PAPER = require('./paper');   // rules: server/paper.js
const paperAdd = (text, by, d) => { PAPER.add(town.paperLogs, town.paperWho, town.dayKey(), text, { d, by }); town.dirty = true; };   // by = the people of the story: they stand in its picture
let paperRich = { d: '', top: [] };
// 🌑 Server-Wide Co-op Event: «เงา 03:17 บุกน้ำพุกลางเมือง» (Auto Wed/Sat 21:00 TH + Admin trigger)
function riftView() {
  if (!town.rift || !town.rift.on) return { t: 'rift', on: 0 };
  const top = Object.values(town.rift.hits).sort((x, y) => y.dmg - x.dmg).slice(0, 5).map(x => [x.name, x.dmg]);
  return { t: 'rift', on: 1, hp: Math.max(0, town.rift.hp), maxHp: town.rift.maxHp, endAt: town.rift.endAt, n: Object.keys(town.rift.hits).length, top };
}
function riftBcast() { const v = riftView(); for (const o of online.values()) send(o, v); }
function riftStart(byName) {
  if (town.rift && town.rift.on) return false;
  const pop = Math.max(1, [...online.values()].filter(o => !o.guest).length);
  const maxHp = Math.min(6000, Math.max(500, pop * 220));
  town.rift = { on: 1, hp: maxHp, maxHp, endAt: now() + 10 * 60000, hits: {} };
  feed(`🌑⚡ รอยแยก 03:17 เปิดขึ้นเหนือน้ำพุกลางเมือง! ชาวเมืองทุกคนรีบมารวมพลังส่งแสงปิดรอยแยกภายใน 10 นาที! (${byName ? 'เปิดโดย ' + byName : 'อีเวนต์ประจำสัปดาห์'})`);
  const v = riftView();
  for (const o of online.values()) {
    send(o, v);
    toast(o, '🌑 รอยแยก 03:17 บุกน้ำพุกลางเมือง! แตะปุ่มด้านบนเพื่อช่วยกันปิดรอยแยก!', '🌑', true);
  }
  return true;
}
function riftFinish(won) {
  if (!town.rift || !town.rift.on) return;
  const hits = Object.values(town.rift.hits).sort((x, y) => y.dmg - x.dmg);
  town.rift.on = 0;
  if (won) {
    const top3 = new Set(hits.slice(0, 3).map(h => h.l));
    let rewarded = 0;
    for (const h of hits) {
      if (h.n < 2) continue;
      const o = accounts.get(h.l); if (!o || o.guest) continue;
      rewarded++;
      const isMvp = top3.has(h.l);
      const pay = 3500 + (isMvp ? 5000 : 0), gm = 10 + (isMvp ? 15 : 0);
      credit(o, pay); o.gems = (o.gems || 0) + gm; town.joy(o, 15);
      if (o.s2 && typeof o.s2 === 'object') o.s2.shards = (o.s2.shards || 0) + 1;
      o.sd = true; markMe(o);
      if (o.ws) toast(o, `🌅 ปิดรอยแยก 03:17 สำเร็จ! ${isMvp ? '🏆 MVP! ' : ''}รับ ${money(pay)} + 💎${gm}${o.s2 ? ' + 🧩1' : ''}`, '🌅', true);
    }
    const mvpNames = hits.slice(0, 3).map(h => h.name).join(', ') || '-';
    const msg = `🌅 ชาวเมือง ${rewarded} คนร่วมแรงปิดรอยแยก 03:17 สำเร็จ! MVP: ${mvpNames}`;
    feed(msg); paperAdd(msg, hits.slice(0, 2).map(h => h.l)); town.dirty = true;
  } else {
    feed('🌑 หมดเวลา! รอยแยก 03:17 ค่อยๆ จางหายไปเอง... รอบหน้ามารวมพลังกันใหม่นะชาวเมือง!');
  }
  riftBcast();
}
// 📅 big town events never overlap: one waits (up to its 30-min window) while another runs or the 20:00 fishing cup is about to start
function evBusy(me) {
  const th = new Date(now() + 7 * 3600e3), mins = th.getUTCHours() * 60 + th.getUTCMinutes(), cup = town.FC.hour * 60;
  return !!(town.wkBusy() || town.fc || town.rift?.on && me !== 'rift' || town.zn && me !== 'zn' || town.ww && me !== 'ww' || town.cu && me !== 'cu' || me !== 'rift' && mins >= cup - 8 && mins < cup);
}
function riftTick() {
  if (town.rift && town.rift.on && now() >= town.rift.endAt) return riftFinish(false);
  if (!town.rift || !town.rift.on) {
    const dt = new Date(now() + 7 * 3600000), dow = dt.getUTCDay(), h = dt.getUTCHours(), m = dt.getUTCMinutes();
    const key = town.dayKey() + '_21';
    if ((dow === 3 || dow === 6) && h === 21 && m < 30 && town.riftLastKey !== key && !evBusy('rift')) {
      town.riftLastKey = key; town.dirty = true;
      riftStart('');
    }
  }
}
const paperSeen = l => { if (l.startsWith('npc:')) { const f = town.FOLK_DEF[l.slice(4)]; return f ? { n: f.name.replace(/\s*\(.*$/, ''), g: f.g, lk: NLOOK.vary({ ...f.look }, f.id + f.name, f.g, f.name), of: town.npcs.find(x => x.fid === f.id)?.of || '' } : null; } const o = accounts.get(l); return o && !o.ban ? { n: o.name, g: o.gender, lk: o.look, of: town.outfitOf(o) } : null; };
function paperView() {
  const d = town.dayKey();
  if (paperRich.d !== d) paperRich = { d, top: [...accounts.values()].filter(o => !isAdmin(o) && !o.ban).map(o => [o.name, Math.round((o.money || 0) + (o.bank || 0)), lk(o)]).sort((p, q) => q[1] - p[1]).slice(0, 3) };
  return PAPER.view({ logs: town.paperLogs, who: town.paperWho, ads: town.paperAds, today: d, rich: paperRich.top, seen: paperSeen, bday: Object.values(town.FOLK_DEF).filter(town.folkBday).map(def => def.name.replace(/\s*\(.*$/, '')) });
}
// 🏮 night market at the square, 12:00–13:00 and 21:00–22:00 Thai time (stock refills each round): a few things in limited stock for the whole town + a lucky bag
const NM = { wins: [[12, 13], [21, 22]], near: 9, bag: 3000, bagMax: 3,
  items: [{ id: 'petegg', price: 25000, n: 3 }, { id: 'gshard', price: 8000, n: 8 }, { id: 'crystal', price: 600, n: 20 }, { id: 'amulet', price: 999, n: 15 }] };
const nmWin = () => { const h = bkHour(); return NM.wins.findIndex(([f, t]) => h >= f && h < t); };
const nmOpen = () => nmWin() >= 0;
const nmNext = () => { const h = bkHour(); return NM.wins.find(([f, t]) => h < t) || NM.wins[0]; };
function nmNow() { const d = town.dayKey() + ':' + nmWin(); if (town.nm.d !== d) { town.nm = { d, left: Object.fromEntries(NM.items.map(x => [x.id, x.n])) }; town.dirty = true; } return town.nm; }
const nmView = a => ({ t: 'nm', open: nmOpen() ? 1 : 0, from: nmNext()[0], to: nmNext()[1], hrs: NM.wins.map(([f, t]) => `${f}:00–${t}:00`).join(' และ '), items: NM.items.map(x => ({ ...x, left: nmNow().left[x.id] || 0 })), bag: NM.bag, bagLeft: Math.max(0, NM.bagMax - (a.nmBag?.d === town.dayKey() ? a.nmBag.n : 0)) });
function nmOp(a, m) {
  if (m.op === 'view' || !nmOpen()) return send(a, nmView(a));
  const sq = ST.square; if (!sq || areaId(a) !== sq.area || dist(a, sq) > NM.near) return toast(a, '🏮 ต้องมาที่ตลาดนัดหน้าศาลาประชาคมก่อน', '🏮', false);
  const n = nmNow();
  if (m.op === 'buy') {
    const it = NM.items.find(x => x.id === m.id); if (!it) return;
    if (!(n.left[it.id] > 0)) return toast(a, 'หมดแล้ว! พรุ่งนี้มาไวๆ นะ', '🏮', false);
    if (!town.pay(a, it.price)) return;
    n.left[it.id]--; town.addItem(a, it.id, 1); markMe(a); town.dirty = true; ledSweep(a, '🏮 ตลาดนัดกลางคืน');
    const I = D.ITEMS[it.id]; toast(a, `🏮 ได้ ${I.icon}${I.name} แล้ว`, '🏮');
    if (it.id === 'petegg') { feed(`🏮 ${a.name} คว้า${I.icon}${I.name}ที่ตลาดนัดได้! เหลืออีก ${n.left[it.id]} ใบ`); paperAdd(`🏮 ${a.name} ได้${I.name}จากตลาดนัดกลางคืน`, [lk(a)]); }
  } else if (m.op === 'bag') {
    const b = a.nmBag?.d === town.dayKey() ? a.nmBag : (a.nmBag = { d: town.dayKey(), n: 0 }); if (b.n >= NM.bagMax) return toast(a, `ถุงสุ่มซื้อได้คืนละ ${NM.bagMax} ถุง`, '🎁', false);
    if (!town.pay(a, NM.bag)) return; b.n++;
    const r = Math.random(), got = r < .03 ? ['petegg', 1] : r < .15 ? ['gshard', 1] : r < .45 ? ['crystal', 4] : [pick(['amulet', 'umbrella', 'choco', 'malai']), 3];
    town.addItem(a, got[0], got[1]); markMe(a); ledSweep(a, '🏮 ถุงสุ่มตลาดนัด'); const I = D.ITEMS[got[0]];
    toast(a, `🎁 ถุงสุ่มได้ ${I.icon}${I.name} x${got[1]}!`, '🎁'); if (got[0] === 'petegg') feed(`🎁 ${a.name} เปิดถุงสุ่มตลาดนัดได้${I.icon}${I.name}!! โชคดีสุดๆ`);
  }
  send(a, nmView(a));
}
let nmWas = false;
setInterval(() => { try { const o = nmOpen(); if (o && !nmWas) { nmNow(); feed(`🏮 ตลาดนัดเปิดแล้วที่หน้าศาลาประชาคม! ของมีจำกัด ถึง ${nmNext()[1]}:00 น.`); for (const p of online.values()) send(p, nmView(p)); } else if (!o && nmWas) for (const p of online.values()) send(p, nmView(p)); nmWas = o; } catch (e) { console.error('nm', e); } }, 20000).unref?.();

return {
  NM, evBusy, nmOp, nmView, paperAdd, paperView, riftBcast, riftFinish, riftStart, riftTick, riftView,
};
};
