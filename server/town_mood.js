'use strict';
// 😊 happiness, moods, birthdays, giving, looks: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), EER = require('./eerie'), EG = require('./eggs'), GDC = require('./gdecor'), GR = require('./gear'), LOOKS = require('./looks'),
  NBM = require('./newbie'), Q = require('./quests'), VITALS = require('./vitals');
module.exports = town => {
const {
  FISH_RATE, RAR, ST, addItem, addXp, allJobs, areaId, billUp, boost, cd, clamp, comfort, credit, dayKey, dist, earn, eggOf, ev, fcCatch, feed, fishKg, fishLv,
  folkBday, friendsOf, funEgg, gangOf, godLock, hasUmb, hourNow, inMyHq, infect, jobPay, lbNote, lk, markMe, money, nearPlayer, now, npcBuyPrice, paperAdd, partyIn,
  pay, pick, quest, rint, rnd, seaKey, send, stat, tenants, toast, townRec,
} = town;

// ------------------------------------------------------------------ happiness
const depressed = a => (a.happy ?? 80) < D.HAPPY.low;
function joy(a, n) {
  if (godLock(a)) { a.happy = 100; return; }
  const was = depressed(a);
  a.happy = clamp((a.happy ?? 80) + n, 0, 100); markMe(a);
  if (!was && depressed(a)) { toast(a, 'คุณรู้สึกซึมเศร้า ไม่มีจิตใจจะทำอะไร... ทำงานไม่ได้จนกว่าจะมีความสุขขึ้น', '😞', false); town.sendRoster(); }
  if (was && !depressed(a)) { toast(a, 'รู้สึกดีขึ้นแล้ว! กลับมามีแรงใจทำงาน', '😊'); town.sendRoster(); }
}
// things you can be craving: everything edible
const CRAVE = Object.keys(D.ITEMS).filter(k => D.ITEMS[k].eat && D.ITEMS[k].kind !== 'goods' || k === 'snack');
function ate(a, id) {
  town.wkEv(a, 'eat', id);
  joy(a, D.ITEMS[id].kind === 'meal' ? 3 : 1);
  if (a.craving && a.craving.item === id) {
    joy(a, D.HAPPY.crave); stat(a, 'cravings');
    toast(a, `ได้กิน${D.ITEMS[id].name}ที่อยากกินแล้ว! มีความสุขมาก 😋 (+${D.HAPPY.crave})`, '😋');
    a.craving = null; a.craveNext = now() + rnd(5, 10) * 60000;
  }
}
const WORK = new Set(['rbarn.use', 'icu.start', 'chair.sit', 'warehouse.buy', 'warehouse.auction', 'kitchen.cook', 'pier.cast', 'bed.treat', 'bed.revive', 'restaurant.pickup', 'sdesk.sit']);
function holdsHome(a) {
  if (a.house >= 0 && !tenants[a.house]) return a.house;
  if (a.rent && a.rent.until > now()) return a.rent.idx;
  return -1;
}

// 🎂 a townsperson's birthday: tell the town once when the (game) day starts
let bdayKey = '', seaK = '';
setInterval(() => { try {
  const g = D.dateAt(now()), k = `${g.year}-${g.month}-${g.day}`; if (k === bdayKey) return; const first = !bdayKey; bdayKey = k;
  const q = seaKey(), turn = seaK && q !== seaK; seaK = q; if (first) return;
  if (turn) { const S = RAR.SEASONS[RAR.seasonOf(g.month)]; feed(`${S[1]} เข้า${S[0]}แล้ว! ปลาประจำฤดูชุดใหม่กับปลาหิมพานต์มาถึงแล้ว อยู่ 2 วัน`); }   // 🎣 a new season's fish
  for (const def of Object.values(town.FOLK_DEF)) if (folkBday(def)) feed(`🎂 วันนี้วันเกิด${def.name}! ให้ของขวัญวันนี้ได้ความสนิท x2`);
} catch (e) { console.error('bday', e); } }, 5000).unref?.();
function himmaCaught(a, id, first, info, fishStat) {   // 🔱 one of the six: told to the town, on the front page, and its statue the first time
  const it = D.ITEMS[id], n = RAR.HIMMA.filter(k => a.fishdex[k]).length, r = RAR.mem(a); r.m[id] = seaKey(); RAR.found(a, id); a.sd = true; send(a, { t: 'egg', k: 'legend', him: 1 });
  fishStat('himma', n, true);
  if (first) {
    const k = RAR.STATUE(id); if (D.FURNITURE[k] && !(a.furniture || []).includes(k) && !(a.keep || []).includes(k)) { if (a.hown) a.furniture = [...(a.furniture || []), k]; else a.keep = [...(a.keep || []), k]; info.bonuses.push({ msg: `ได้${D.FURNITURE[k].name} เอาไปวางที่บ้านได้`, icon: '🏛️' }); }
  }
  const msg = town.fishRecs[id] ? `🔱 ${a.name} ตก${it.name}จากป่าหิมพานต์ได้!` : `🔱 ${a.name} ตก${it.name}จากป่าหิมพานต์ได้ เป็นคนแรกของเมือง!`; feed(msg); paperAdd(msg, [lk(a)]);
}
function giveCatch(a, id) {
  if (id && EER.fishVoice(hourNow(), Math.random())) { markMe(a); return toast(a, EER.TXT.fishVoice, '🎣', false); }   // 🌙
  if (id && a.nb && !a.nb.ev?.fish1) NBM.mark(a, 'fish1', now());
  if (NBM.firstFish(a) && id) { a.nb.f1 = 1; send(a, { t: 'nbfish', id }); }   // 🎉 the phone celebrates the first fish
  // Keep rewards local to this catch. Nothing is stored on the account.
  const info = { achievements: [], quests: [], bonuses: [] };
  const bonus = (msg, icon) => id ? info.bonuses.push({ msg, icon }) : toast(a, msg, icon);
  const fishStat = (key, n, absolute) => stat(a, key, n, absolute, info);
  const before = fishLv(a);
  a.xp.fisher = (a.xp.fisher || 0) + 1;
  if (fishLv(a) > before) {
    bonus(`เลเวลตกปลาเพิ่มเป็น Lv.${fishLv(a)}!${fishLv(a) >= D.FISHING.maxLv ? '' : ` (เลเวลสูงสุด ${D.FISHING.maxLv} ได้ชุดนักตกปลา)`}`, '🎣');
    if (fishLv(a) >= D.FISHING.maxLv && !(a.outfits || []).includes('fisher')) {
      a.outfits = [...(a.outfits || []), 'fisher']; joy(a, 15);
      bonus('ตกปลาถึงเลเวลสูงสุด! ได้รับรางวัล 🎽 ชุดนักตกปลา ใส่ได้ที่ ⚙️ ตั้งค่า → ชุด', '🏆');
      feed(`🎣 ${a.name} เป็นนักตกปลาระดับสูงสุด ได้รับชุดนักตกปลา!`);
    }
  }
  infect(a, 'injury', 0.02);
  if (ev('rain') && !hasUmb(a)) infect(a, 'cold', 0.03, EER.TXT.rainSym);
  if (!id) { a._fishBad = (a._fishBad || 0) + 1; if (a._fishBad >= 5) { a._fishBad = 0; funEgg(a, 'fish_unlucky'); } markMe(a); return toast(a, 'ได้ขยะ 🥫 ... ไม่มีราคา', '🥫', false); }
  addItem(a, id, 1); markMe(a);
  Q.ensure(a);
  const dailyFish = a.quests.fishing;
  const showDaily = dailyFish && !dailyFish.done;
  quest(a, 'fish', 1, info); fishStat('fish');
  { const pk = GR.fishDrop(a); if (pk) bonus(`ได้ ${D.ITEMS[pk].icon}${D.ITEMS[pk].name} จากการตกปลา`, '🔩'); }
  if (id === 'shark') fishStat('shark'); if (id === 'chest') fishStat('chest'); if (id === 'goldenfish') fishStat('goldenfish');
  const it = D.ITEMS[id], rar = it.rar || 1, rn = D.FISH_RARITY[rar] || '';
  if (rar === 1 && (it.base || 0) <= 40) { a._fishBad = (a._fishBad || 0) + 1; if (a._fishBad >= 5) { a._fishBad = 0; funEgg(a, 'fish_unlucky'); } } else a._fishBad = 0;
  { const h = hourNow(), atLake = a.cast?.pool === 'lake' || (areaId(a) === 'town' && ST.lk_float && dist(a, ST.lk_float) < 18); if (atLake && (h >= 19 || h < 4) && !EG.storeOf(a).lake_watch && Math.random() < 0.12) funEgg(a, 'lake_watch'); }
  if (rar >= 4) fishStat('epicfish');
  a.fishdex = a.fishdex || {}; const first = !a.fishdex[id]; a.fishdex[id] = (a.fishdex[id] || 0) + 1;
  fishStat('fishdex', Object.keys(a.fishdex).filter(k => D.ITEMS[k]?.rar).length, true);
  if (it.rar === 6) himmaCaught(a, id, first, info, fishStat);
  else if (it.legend) { eggOf(a).ld = dayKey(); fishStat('legendfish'); feed(`🎉 ${a.name} พบปลาในตำนาน! ${it.icon} ${it.name}`); send(a, { t: 'egg', k: 'legend' }); }
  else if (rar >= 4 || it.base >= 1000) feed(`${it.icon} ${a.name} ตกได้ ${it.name} [${rn}]!!`);
  if (rar >= 4 || it.legend) for (const o of friendsOf(a)) lbNote(o, '🎣', `${a.name} เพื่อนของคุณตกได้ ${it.icon}${it.name} [${rn}]!`);

  let kg = fishKg(id); const bait = town.fc && now() < town.fc.end && (a.inv.fcbait || 0) > 0;
  if (bait) { addItem(a, 'fcbait', -1); kg = Math.round(kg * (1.2 + Math.random() * .3) * 100) / 100; }   // 🪱 contest bait: 20–50% heavier
  const rec = (a.fishRec || {})[id] || 0, pb = kg > rec;   // ⚖️ every fish has a weight; the heaviest of each kind is your record
  if (pb) { a.fishRec = { ...(a.fishRec || {}), [id]: kg }; a.sd = true; }
  const fcNote = fcCatch(a, id, kg) + (bait ? ` · 🪱 เหลือเหยื่อ ${a.inv.fcbait || 0}` : '');
  const tr = townRec(a, id, kg);
  send(a, { t: 'catch', item: id, first, kg, clubPrice: D.ITEMS[id].nosell ? null : Math.round(npcBuyPrice(a, id, FISH_RATE)), pb: pb && rec > 0 ? 1 : 0,
    ...info, note: tr + fcNote, daily: showDaily ? a.quests.fishing : undefined });
}
function moodTick(a, t, indoors) {
  // happiness drifts down; good things push it up, hardship pushes it down
  let d = -D.HAPPY.decay;
  if (a.hunger < 20) d -= 0.02;
  d -= 0.01 * (a.dz || []).length;
  if (a.down) d -= 0.02;
  if (a.utilOff) d -= 0.01;
  if (a.pose === 'seat') d += 0.09;
  if (a.pose === 'rest') d += 0.01;
  if (a.afk) d = Math.max(d, 0);                  // away from the screen: nothing drifts down
  if (a.call) d += 0.04;
  if (holdsHome(a) >= 0 && D.roomAt(a.x, a.y)?.house === holdsHome(a)) d += 0.03 + 0.005 * comfort(a);
  else if (inMyHq(a)) { const g = gangOf(a); d += 0.03 + 0.005 * GDC.lux(g) + (partyIn(a, g) ? .05 : 0); }   // 🏴 hanging out in your gang's HQ cheers you up like home
  joy(a, d);
  // cravings: "I really want to eat X" (admins have no needs)
  if (!a.down && !godLock(a) && !VITALS.OFF.happy) {   // (cravings only feed happiness: off with it)
    if (!a.craving && t > (a.craveNext || 0)) {
      if (!a.craveNext) a.craveNext = t + rnd(1, 3) * 60000;
      else { const id = pick(CRAVE); a.craving = { item: id, until: t + 6 * 60000 }; send(a, { t: 'crave', item: id }); toast(a, `อยากกิน${D.ITEMS[id].icon}${D.ITEMS[id].name}จัง! กินภายใน 6 นาทีจะมีความสุขเพิ่มมาก`, '🤤'); markMe(a); }
    } else if (a.craving && t > a.craving.until) {
      toast(a, `ไม่ได้กิน${D.ITEMS[a.craving.item].name}ที่อยากกิน... เศร้าจัง`, '😔', false); joy(a, -5);
      a.craving = null; a.craveNext = t + rnd(5, 10) * 60000;
    }
  }
  // monthly water & electricity bills
  billUp(a);
  // begging: passers-by drop coins now and then
  const begNow = a.pose === 'beg' && a.begAt && t >= a.begAt;
  if (a.pose === 'beg' && (a.career === 'beggar' || allJobs(a)) && (begNow || Math.random() < 0.025 * (1 + boost(a, 'beggar')) * begSpot(a))) {
    if (begNow) a.begT = t; a.begAt = 0;
    const ar = areaId(a), who = town.npcs.filter(n => n.area === ar && !n.custOf && Math.hypot(n.x - a.x, n.y - a.y) < 9).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0]; if (who) send(a, { t: 'tfx', kind: 'coin', x: who.x, y: who.y });   // 🪙 thrown by whoever is walking past
    const c = Math.round(rint(4, 14) * jobPay(a)); earn(a, c); if (Math.random() < .5) addXp(a, .5); stat(a, 'alms'); toast(a, `${String(who?.name || pick(D.NPC_NAMES)).replace(/\s*\(.*$/, '')} หยอดเงินให้ ${money(c)}`, '🪙');
  }
  if (a.alms) town.almsTick(a, t);
}

// how good a place is for begging: busy streets near shops > quiet corners > indoors; night is slow
function begSpot(a) {
  const area = areaId(a); if (area !== 'town' && area !== 'housing') return 0.3;
  let m = area === 'town' ? 0.7 : 0.45;
  if (D.STATIONS.some(s => s.type === 'door' && s.house === undefined && s.area === area && Math.hypot(s.x - a.x, s.y - a.y) < 6)) m = 1;
  const h = hourNow(); if (h >= 22 || h < 6) m *= 0.4;
  return m;
}

// ------------------------------------------------------------------ beggars, thieves and police
function donate(a, m) {
  if (a.down || !cd(a, 'donate', 5000)) return;
  const bn = town.npcs.find(n => n.id === +m.to && n.c === 'beggar' && (n.bot || n.worker && n.on));
  if (bn) {   // 🥣 ตาผล is always there, so only the first gifts of a day count (happiness, title, good name); giving more is still fine
    if (bn.area !== areaId(a) || dist(a, bn) > 5) return toast(a, 'เดินเข้าไปใกล้ก่อน', '⚠️', false);
    const amt = clamp(Math.floor(+m.amt) || 0, 1, 100000), d = dayKey(), nm = bn.name.split(' (')[0]; if (!pay(a, amt)) return;
    if (a.almD?.d !== d) a.almD = { d, n: 0 };
    const ok = a.almD.n++ < D.HAPPY.npcAlms; if (ok) { stat(a, 'donated'); joy(a, Math.min(D.HAPPY.donateMax, 4 + Math.floor(amt / 15))); }
    markMe(a); town.botSay(bn, pick(['ขอบคุณมากครับ 🙏', 'ขอให้รวยๆ นะ', 'บุญรักษานะครับ']));
    return toast(a, ok ? `ให้ทาน${nm} ${money(amt)} แล้ว อิ่มบุญ` : `ให้ทาน${nm} ${money(amt)} แล้ว วันนี้อิ่มบุญเต็มที่ ขอบคุณที่ยังให้นะ`, '🙏');
  }
  const o = nearPlayer(a, m.to, 5);
  if (!o) return toast(a, 'เดินเข้าไปใกล้ก่อน', '⚠️', false);
  if (o.career !== 'beggar') return toast(a, `${o.name} ไม่ได้เป็นขอทาน`, '⚠️', false);
  const amt = clamp(Math.floor(+m.amt) || 0, 1, 100000);
  if (!pay(a, amt)) return;
  credit(o, amt, a); stat(o, 'alms'); stat(a, 'donated'); joy(o, 4);
  const j = Math.min(D.HAPPY.donateMax, 4 + Math.floor(amt / 15)); joy(a, j);
  toast(a, `บริจาค ${money(amt)} ให้ ${o.name} อิ่มบุญ มีความสุข +${j}`, '🙏'); toast(o, `${a.name} บริจาคให้คุณ ${money(amt)}`, '🙏');
  if (amt >= 5000) feed(`🙏 ${a.name} ใจบุญ บริจาคให้ขอทาน ${money(amt)}`);
}
// ------------------------------------------------------------------ looks
function wear(a, m) {
  const cat = m.cat; if (!D.LOOKS[cat]) return;
  if (cat === 'skin') { if (!D.LOOKS.skin[m.id]) return; a.look = { ...a.look, skin: m.id }; markMe(a); town.sendRoster(); return toast(a, `เปลี่ยนเป็น${D.LOOKS.skin[m.id].name}แล้ว`, '🎨'); }   // skin tones are free
  if (m.id && !(a.wardrobe[cat] || []).includes(m.id) && !LOOKS.freeLook(cat, m.id)) return toast(a, 'ยังไม่มีชิ้นนี้ ซื้อที่ร้านแฟชั่น (ผมที่ร้านทำผม) ก่อน', '💇', false);
  if (!m.id) return;
  a.look = { ...a.look, [cat]: m.id || '' }; markMe(a); town.sendRoster();
}

return {
  WORK, ate, begSpot, depressed, donate, giveCatch, holdsHome, joy, moodTick, wear,
};
};
