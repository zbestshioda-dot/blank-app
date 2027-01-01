'use strict';
// 🏅 achievements, titles, the monthly card: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const CR = require('./craft'), D = require('./data'), GR = require('./gear'), MONK = require('./monk'), MR = require('./marry'), MS = require('./mainstory'),
  PAY = require('./pay'), Passport = require('./passport'), SF = require('./safety');
module.exports = town => {
const {
  ADMIN_TITLE, areaId, feed, isAdmin, lvl, markMe, now, online, petBuff, send, toast,
} = town;

// ------------------------------------------------------------------ achievements
function stat(a, key, n = 1, absolute = false, catchInfo = null) {
  if (!absolute && n > 0) { Passport.record(a, key, now(), online, areaId, markMe, toast); town.tourHint(a, key); }
  a.stats = a.stats || {};
  const _msSt = a.ms && !a.ms.end ? MS.CH[a.ms.ch]?.steps?.[a.ms.st] : null;
  if (_msSt?.k === 'do' && _msSt.stat === key) town.msProg(a, a.ms, _msSt);
  a.stats[key] = absolute ? Math.max(a.stats[key] || 0, n) : (a.stats[key] || 0) + n;
  if (a.ws && _msSt?.k === 'do' && _msSt.stat === key) send(a, town.msView(a));
  if (!absolute) try { town.repFrom(a, key, n); } catch {}
  if (!absolute && D.MAT_DROPS[key] && a.inv) { const got = CR.drop(a, key, D); if (petBuff(a).drop > 0 && Math.random() < petBuff(a).drop) { const b = CR.drop(a, key, D); if (b.length) { got.push(...b); toast(a, '🐾 สัตว์เลี้ยงช่วยหาวัตถุดิบเพิ่ม!', '🐾'); } } if (got.length) toast(a, 'ได้วัตถุดิบคราฟ ' + got.map(k => D.ITEMS[k].icon + D.ITEMS[k].name).join(' ') + ' · ไปคราฟที่โรงช่าง 🔨', '🧰'); }
  for (const ac of D.ACHIEVEMENTS) {
    if (ac.stat !== key || (a.ach || []).includes(ac.id) || a.stats[key] < ac.n) continue;
    a.ach = [...(a.ach || []), ac.id];
    if (catchInfo) catchInfo.achievements.push(ac.id);
    else {
      const hint = ac.nt ? `รับ 💎${ac.g} ได้ที่หน้าความสำเร็จ` : 'ตั้งเป็นฉายาบนหัวได้ที่เมนู 🏅';
      toast(a, `ปลดล็อกความสำเร็จ "${ac.title}" — ${ac.desc} (${hint})`, '🏅');
      send(a, { t: 'ach', id: ac.id });
    }
    if (ac.nt) { town.joy(a, 5); continue; }
    if (!a.title) a.title = ac.id;
    town.joy(a, 10);
    feed(`🏅 ${a.name} ได้รับฉายา "${ac.title}"`);
    town.sendRoster();
  }
  if (!absolute && STORY_STATS.has(key) && a.folk && town.cd(a, 'stp', 2500, true)) send(a, town.folksView(a));   // 📖 a story step counting this (fish, prayers...) shows its new count
  markMe(a);
}
const STORY_STATS = new Set(['fish', 'rides', 'pray', 'harvest', 'calls', 'mails', 'trades', 'cravings', 'drinks', 'merit', 'arcade']);
// catch up achievements whose stat was already past the goal (added later, or a goal lowered): stat() only checks when the number goes up
// equipment counts (absolute): job-tool upgrade levels, maxed tools, vehicles, rods
function eqSweep(a) {
  const tl = Object.keys(GR.TYPES).filter(t => GR.TYPES[t].career).map(t => GR.best(a, t));   // 🛠️ career tools are bag items now
  for (const [k, v] of [['toolup', tl.reduce((s, x) => s + (+x || 0), 0)], ['tooltop', tl.filter(x => x >= 3).length], ['garage', (a.vehicles || []).length], ['rods', (a.rods || []).length]])
    if (v > (a.stats?.[k] || 0)) stat(a, k, v, true);
}
function achSweep(a) {
  try { eqSweep(a); for (const c of Object.keys(a.xp || {})) if (D.CAREERS[c] && c !== 'office' && lvl(a, c) > (a.stats?.['lv_' + c] || 0)) stat(a, 'lv_' + c, lvl(a, c), true); } catch {}
  if (!a.stats) return;
  const st = a.stats, ks = new Set(D.ACHIEVEMENTS.filter(ac => !(a.ach || []).includes(ac.id) && (st[ac.stat] || 0) >= ac.n).map(ac => ac.stat));
  for (const k of ks) stat(a, k, st[k], true);
}
// admins: every job unlocked unless they switch it off; the mayor title can be switched off too (then their own title shows)
const allJobs = a => isAdmin(a) && a.god?.alljobs !== false;
const ADM_CHAT = ['rain', 'gold', 'fire', 'ice', 'pink', 'jade'], admCol = a => ADM_CHAT.includes(a?.god?.cc) ? a.god.cc : 'rain';   // 🌐 the colour of an admin's name in the world chat (God → หน้าตา)
const adminTitle = a => isAdmin(a) && !a.god?.notitle;
const vipOn = a => (a.vipT || 0) > now();
// 💳 monthly card: 💎100 when bought, then 💎20 for each day it is claimed (days not claimed are lost); buying again adds 30 days
const MCARD = () => PAY.PACKS.find(p => p.kind === 'card');
const cardOn = a => (a.card?.until || 0) > now();
function cardClaim(a) {
  const C = MCARD(); if (!C || !cardOn(a)) return toast(a, 'ยังไม่มีบัตรรายเดือน (ซื้อได้ที่ 💎 เติมเงิน)', '💳', false);
  const d = town.dayKey(); if (a.card.last === d) return toast(a, 'วันนี้รับเพชรบัตรรายเดือนแล้ว พรุ่งนี้มาใหม่นะ', '💳', false);
  a.card.last = d; a.gems = (a.gems || 0) + C.daily; a.sd = true; markMe(a);
  return toast(a, `💳 รับเพชรบัตรรายเดือนวันนี้ +💎${C.daily} · เหลืออีก ${Math.ceil((a.card.until - now()) / 864e5)} วัน`, '💎');
}
const MOD_TITLE = { id: 'mod', title: '🛡️ ผู้ดูแลหมู่บ้าน', r: 6 };   // only while the player is a helper
const titleDef = id => D.ACHIEVEMENTS.find(x => x.id === id) || D.LUX_TITLES.find(x => x.id === id) || (id === 'vip' ? D.PAY_TITLE : id === 'mod' ? MOD_TITLE : id === 'tid' ? MONK.TID : null);
const myTitle = a => a.title === 'vip' && !vipOn(a) || a.title === 'mod' && !SF.isMod(a, town.mods) ? null : titleDef(a.title);   // the supporter title disappears when it runs out
const fcKing = a => (a.fcKing || 0) > now();
const cpKing = a => (a.cpKing || 0) > now();
const dgKing = a => (a.dgKing || 0) > now();
const richKing = a => (a.richKing || 0) > now();   // 💰 last week's #1 on the rich list   // 🗝️ last week's deepest cave diver   // 👑 last week's top couple
const homeKing = a => (a.homeKing || 0) > now();
const cfKing = a => (a.cfKing || 0) > now();
const phKing = a => (a.phKing || 0) > now();   // 📸 last week's most photo stars   // 👨‍🍳 last week's most stars in the kitchen   // 🏡 last week's most-liked home wears the title for 7 days   // 🎣 yesterday's fishing contest winner wears the title for a day
// 🏆 contest titles (weekly / daily winners): the player picks which one shows (a.kpick), 'none' = their own title instead
// a.wkKing = [until, 1–3]: one of the three who brought the most for the story of last week (town_week.js)
const KINGS = [['fc', fcKing, '🎣 ราชาตกปลา'], ['home', homeKing, '🏡 บ้านสวยที่สุดในเมือง'], ['cp', cpKing, '👑 คู่รักแห่งเมือง'], ['dg', dgKing, '🗝️ นักล่าสมบัติ'], ['rich', richKing, '💰 เศรษฐีอันดับ 1 ของเมือง'], ['cf', cfKing, '👨‍🍳 เชฟประจำสัปดาห์'], ['ph', phKing, '📸 ช่างภาพประจำสัปดาห์'], ['wk', a => (a.wkKing?.[0] || 0) > now(), a => `🏮 คนปั้นเมืองอันดับ ${a.wkKing[1]}`]];
const kingsOf = a => KINGS.filter(([, on]) => on(a)).map(([k, , t]) => [k, typeof t === 'function' ? t(a) : t]);
const kingTitle = a => { const ks = kingsOf(a); if (!ks.length || a.kpick === 'none') return ''; return (ks.find(([k]) => k === a.kpick) || ks[0])[1]; };
const titleBase = a => adminTitle(a) ? ADMIN_TITLE : town.isMayor(a) ? '🏛️ นายกเมือง' : kingTitle(a) || myTitle(a)?.title || '';
const titleOf = a => { const t = titleBase(a), s = !a.hideSp && a.spouse; return s ? (t ? t + '\n' : '') + `${D.RINGS[s.ring]?.icon || '💞'} ${MR.tier(s.lp || 0).name}ของ ${s.name}` : t; }   // 💞 married: the ring and the partner's name on a line of their own (\n: the page draws two short lines, not one long one)
const titleRar = a => adminTitle(a) ? 6 : town.isMayor(a) ? 5 : kingTitle(a) ? 5 : Math.max(myTitle(a)?.r || 0, a.spouse && !a.hideSp ? Math.max(a.spouse.ring === 'diamond' ? 5 : a.spouse.ring === 'gold' ? 4 : 3, [0, 4, 5][MR.tier(a.spouse.lp || 0).i]) : 0);

return {
  ADM_CHAT, MCARD, achSweep, admCol, allJobs, cardClaim, cardOn, eqSweep, kingsOf, phKing, stat, titleDef, titleOf, titleRar, vipOn,
};
};
