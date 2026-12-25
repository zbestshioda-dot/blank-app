'use strict';
// 🥚 Life Book gems, secrets of the night: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), EG = require('./eggs'), LB = require('./lbook'), MS = require('./mainstory');
module.exports = town => {
const {
  addVirtue, areaId, feed, hourNow, markMe, now, online, send, toast,
} = town;

// 📖 Life Book: 💎 once for each completed collection (server/lbook.js)
const lbData = () => ({ items: D.ITEMS, pets: D.PETS, prizes: D.ARCADE.prizes, outfits: D.OUTFITS, eggBook: EG.BOOK, endOrder: MS.END_ORDER });
function lbClaim(a, m) {
  const r = LB.claim(a, String(m.k || ''), lbData(), now()); if (r.err) return toast(a, r.err, '📖', false);
  a.gems = (a.gems || 0) + r.gems; a.sd = true; town.dirty = true; markMe(a);
  if (r.gems >= 100) feed(`📖 ${a.name} สะสมสมุดชีวิตครบหมวด! รับ 💎${r.gems}`);
  return toast(a, r.again ? `🆕 สะสมของใหม่ครบ · ได้ 💎${r.gems}!` : `🏅 ปั๊มตราลงสมุดแล้ว · ได้ 💎${r.gems}!`, '💎');
}

// ------------------------------------------------------------------ easter eggs
const dayKey = () => new Date(now() + 7 * 3600e3).toISOString().slice(0, 10);   // Thai calendar day
const dayKeyAt = t => new Date(t + 7 * 3600e3).toISOString().slice(0, 10);
const eggOf = a => { a.egg = a.egg || {}; a.egg.s = a.egg.s || []; return a.egg; };
const ritualLog = new Map();   // 🕯️ 3-player fountain ritual at 03:00-04:00
let sig0337 = { day: '', until: 0 };
function funEgg(a, id, vars = {}, repeat = false) {
  const r = EG.trigger(a, id, vars, repeat, town.eggCounts); if (!r) return false;
  if (r.gems) a.gems = (a.gems || 0) + r.gems;
  if (r.cash) { a.money += r.cash; a.earned += r.cash; }
  if (r.joy) town.joy(a, r.joy);
  if (r.virtue) { addVirtue(a, r.virtue); town.sendRoster(); }
  if (r.rank) town.bugsDirty = true;
  a.sd = true; town.dirty = true; markMe(a);
  send(a, { t: 'egg', ...r });
  return true;
}
// 📡 03:37 phantom broadcast + 🪞 rare mirror glitch after midnight
setInterval(() => { try {
  const h = hourNow(), g = D.dateAt(now()), dk = `${g.year}-${g.month}-${g.day}`;
  if (h >= 3.60 && h < 3.68 && sig0337.day !== dk && online.size > 0) {
    sig0337.day = dk;
    if (Math.random() < 0.25) {
      sig0337.until = now() + 30000;
      feed('📡 [สัญญาณแทรก 03:37] ที่นั่ง 13 ยังว่าง... พิมพ์ "ฉันอยู่ตรงนี้" ในแชทโลกคนแรกภายใน 30 วินาที!');
    }
  }
} catch (e) { console.error('sig0337', e); } }, 15000).unref?.();
setInterval(() => { try {
  const h = hourNow(); if (h >= 5) return;
  for (const a of online.values()) {
    const ar = areaId(a);
    if ((ar === 'temple' || ar === 'toxic') && !EG.storeOf(a).mirror_self && Math.random() < 0.02) {
      send(a, { t: 'chat', id: a.id, name: a.name, av: a.avatar, c: a.career, text: `อย่าหันหลังกลับมานะ ${a.name}...`, ts: now() });
      funEgg(a, 'mirror_self', { name: a.name });
    }
  }
} catch (e) { console.error('mirrorEgg', e); } }, 60000).unref?.();
// the legendary fish: the east corner of the lake, around midnight in game, once a day per player
function legendRoll(a, c) {
  const L = D.EGG.legend, h = c.ch ?? hourNow();   // the hour you cast at
  if (c.pool !== 'lake' || Math.hypot(c.x - L.x, c.y - L.y) > L.r || !(h >= 23.75 || h < 1.25)) return null;
  if (eggOf(a).ld === dayKey() || Math.random() >= L.odds) return null;
  return 'mayorkoi';
}

return {
  dayKey, dayKeyAt, eggOf, funEgg, lbClaim, legendRoll, ritualLog, sig0337,
};
};
