'use strict';
// 🎣 what bites, fish weights, the daily contest: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), GR = require('./gear'), NBM = require('./newbie');
module.exports = town => {
const {
  accounts, areaId, dist, ev, feed, fishLv, hourNow, lk, markMe, money, now, online, petBuff, pick, projBuilt, pushAll, rint, rnd, rodOf, send, stat, sysMail, toast,
} = town;

// ------------------------------------------------------------------ fishing
const RAR = D.RAREFISH;   // 🎣 what bites, and the fish that want a season, a spot, an hour (server/rarefish.js)
function fishLuck(a) {   // the rod in hand + everything that helps it
  const rod = rodOf(a) || D.RODS.bamboo; let { luck, junk } = rod;
  if (projBuilt('bridge13')) luck *= 1.15;   // 🌉 the town built the new bridge: rarer fish for everyone
  if (a.career === 'brahmin') luck *= 1.3;   // 🔱 a brahmin's blessing: rarer fish
  if ((a.merit || 0) > now()) { luck *= 1.3; junk *= .8; }
  return { luck: luck * Math.max(1, petBuff(a).fish || 1), junk };
}
const dayHour = h => h >= D.CLOCK.dawn && h < D.CLOCK.dusk;
const rollFish = (a, pool) => { const h = hourNow(); return RAR.common(D.FISH[pool] || D.FISH.lake, D.ITEMS, { ...fishLuck(a), lv: fishLv(a), h, day: dayHour(h), bloom: ev('bloom') }); };
const seaKey = () => RAR.seasonKey(D.dateAt(now()));
const rareCtx = (a, c) => { const h = c.ch ?? hourNow(); return { h, day: dayHour(h), se: RAR.seasonOf(D.dateAt(now()).month), zone: RAR.zoneOf(areaId(a), c.pool), x: c.x, y: c.y, rain: ev('rain'), ppe: GR.level(a, 'ppe') > 0,
  duo: c.pool === 'sea' && [...online.values()].some(o => o !== a && o.cast?.pool === 'sea' && dist(o, a) < 6) }; };
const rareRoll = (a, c) => RAR.roll(rareCtx(a, c), { luck: fishLuck(a).luck, mine: a.rf?.m, key: seaKey(), max: NBM.easyFish(a) ? 3 : 6 });
// 🌀 right spot, right hour: the water says so (once a game day), and the book writes the riddle's answer down
function rareSense(a, c) {
  const id = RAR.sense(rareCtx(a, c), { mine: a.rf?.m, key: seaKey() }), k = id + '|' + D.dayAt(now()); if (!id || a._rfK === k) return; a._rfK = k;
  const first = RAR.found(a, id), big = D.ITEMS[id].rar === 6; if (first) a.sd = true;
  toast(a, big ? (first ? 'เงาใหญ่เท่าเรือลอดใต้ทุ่นไป! จดที่กับเวลาลงสมุดปลาให้แล้ว' : 'เงาใหญ่เท่าเรือลอดใต้ทุ่นไป! มันมาแล้ว') : first ? 'น้ำตรงนี้หมุนแปลกๆ มีตัวอะไรวนอยู่ จดที่กับเวลาลงสมุดปลาให้แล้ว' : 'น้ำตรงนี้หมุนแปลกๆ มันมาแล้ว รีบตก', big ? '🔱' : '🌀');
}

// ------------------------------------------------------------------ station actions
// 📋 fish orders at the fishing club: a few open contracts for the whole town (first to deliver wins) paying about 4-5x the club's
// buying price, so anglers buy from each other on the market to fill them
const FO = { n: 4, life: 4 * 3600e3 };
let foSeq = 1;
const FO_POOL = [...new Set(Object.values(D.FISH).flat().map(x => x[0]))].filter(id => id && D.ITEMS[id]?.kind === 'fish' && (D.ITEMS[id].rar || 1) <= 3);
function foMake(t) {
  const id = pick(FO_POOL), it = D.ITEMS[id], r = it.rar || 1, qty = r === 1 ? rint(5, 10) : r === 2 ? rint(2, 4) : rint(1, 2);
  return { id: foSeq++, item: id, qty, pay: Math.max(50, Math.round(it.base * qty * rnd(1.8, 2.3) / 10) * 10), gems: r >= 3 ? 2 : 0, until: t + Math.round(FO.life * rnd(.6, 1.2)) };
}
function foTick() { const t = now(); town.fishOrders = town.fishOrders.filter(o => o.until > t); while (town.fishOrders.length < FO.n) town.fishOrders.push(foMake(t)); }
foTick(); setInterval(() => { try { foTick(); } catch (e) { console.error('foTick', e); } }, 60e3).unref?.();
// 📖 fish book goals: claim gems once each
function fishColDone(a, g) {   // (the 54 of 23 Dec have goals of their own: g.set. The old goals never got harder)
  const dex = a.fishdex || {}, all = Object.keys(D.ITEMS).filter(k => D.ITEMS[k].kind === 'fish' && D.ITEMS[k].rar);
  if (g.n) return all.filter(k => dex[k]).length >= g.n;
  const set = all.filter(k => g.set ? D.ITEMS[k].set === g.set : g.temple ? D.ITEMS[k].temple : D.ITEMS[k].rar === g.rar && !D.ITEMS[k].set);
  return set.length > 0 && set.every(k => dex[k]);
}
function fishCol(a, m) {
  const g = D.FISH_COL.find(x => x.id === m.id); if (!g) return;
  a.fcol = a.fcol || []; if (a.fcol.includes(g.id)) return toast(a, 'รับรางวัลนี้ไปแล้ว', '📖', false);
  if (!fishColDone(a, g)) return toast(a, `ยังไม่ครบ: ${g.name}`, '📖', false);
  a.fcol.push(g.id); a.gems = (a.gems || 0) + g.gems; a.sd = true; town.dirty = true; markMe(a);
  if (g.gems >= 40) feed(`📖 ${a.name} สะสม${g.name}! รับ 💎${g.gems}`);
  return toast(a, `📖 ${g.name} · ได้ 💎${g.gems}!`, '💎');
}

// ⚖️ fish weights (kg): by rarity, small kinds lighter and big ones heavier; most catches are on the light side, a few are monsters
const FISH_KG = { 1: [.1, 1.2], 2: [.4, 3.5], 3: [1, 9], 4: [4, 40], 5: [10, 80], 6: [60, 300] };
const FISH_SMALL = new Set(['shrimp', 'guppy', 'goldfish', 'clownfish', 'seahorse', 'anchovy', 'angelfish', 'goby', 'sfish', 'sardine', 'crab', 'tp_tapian']);
const FISH_BIG = new Set(['shark', 'hammerhead', 'swordfish', 'tuna', 'stingray', 'pangasius', 'tp_naga', 'mayorkoi']);
function fishKg(id) {
  const it = D.ITEMS[id], r = FISH_KG[Math.min(6, it?.rar || 1)] || FISH_KG[1];
  const mul = FISH_SMALL.has(id) ? .3 : FISH_BIG.has(id) ? 2 : 1, x = Math.random() < .03 ? 1 + Math.random() * .35 : Math.pow(Math.random(), 1.8);
  return Math.max(.05, Math.round((r[0] + (r[1] - r[0]) * x) * mul * 100) / 100);
}
const kgTxt = kg => `${kg.toFixed(2)} กก.`;
function townRec(a, id, kg) {
  const r = town.fishRecs[id]; if (r && r.kg >= kg) return '';
  town.fishRecs[id] = { n: a.name, l: lk(a), kg, t: now() }; town.bugsDirty = true; town.dirty = true;
  if (r) feed(`📜 ${a.name} ทำลายสถิติเมือง! ${D.ITEMS[id]?.icon || ''}${D.ITEMS[id]?.name || ''} ${kgTxt(kg)} (เดิม ${r.n} ${kgTxt(r.kg)})`);
  return r ? ' · 📜 สถิติเมืองใหม่!' : '';
}
function recView() { return { t: 'frecs', list: Object.entries(town.fishRecs).map(([id, r]) => ({ f: id, n: r.n, kg: r.kg, t: r.t })).sort((x, y) => y.kg - x.kg) }; }
// 🏆 the fishing contest: every day at 20:00 (Thai time) for 15 minutes; the heaviest single fish wins. Prizes come by mail.
const FC = { hour: 20, min: 15, warn: 10, prizes: [5000, 3000, 1500], join: 200 };
let fcWarned = '', fcSendAt = 0;
const thNow = () => { const d = new Date(Date.now() + 7 * 3600e3); return { day: d.toISOString().slice(0, 10), h: d.getUTCHours(), m: d.getUTCMinutes() }; };
function fcView(a) {
  if (!town.fc) return { t: 'fc', on: 0 };
  const top = fcTop(), me = a && town.fc.best[lk(a)];
  return { t: 'fc', on: 1, end: town.fc.end, top: top.slice(0, 10).map((e, i) => ({ n: e.n, kg: e.kg, f: e.id, ...(i < 3 && accounts.get(e.l) ? { p: town.faceOf(accounts.get(e.l)) } : {}) })),   // p = the three on the podium
    n: top.length,
    me: me ? { kg: me.kg, f: me.id, rank: top.findIndex(e => e.l === lk(a)) + 1 } : null, prizes: FC.prizes, join: FC.join };
}
const fcTop = () => Object.entries(town.fc.best).map(([l, e]) => ({ l, ...e })).sort((x, y) => y.kg - x.kg || x.t - y.t);
function fcSendAll() { for (const o of online.values()) send(o, fcView(o)); }
function fcStart(mins = FC.min) {
  town.fc = { start: now(), end: now() + mins * 60e3, best: {} }; town.bugsDirty = true; town.dirty = true;
  feed(`🏆🎣 การแข่งตกปลาเริ่มแล้ว! ${mins} นาที ใครตกปลาตัวที่หนักที่สุดชนะ ไปที่ท่าตกปลาได้เลย`);
  for (const o of online.values()) toast(o, `🏆 แข่งตกปลาเริ่มแล้ว! ${mins} นาที ปลาตัวหนักสุดชนะ ${FC.prizes[0].toLocaleString('en-US')} LC`, '🎣');
  fcSendAll();
}
function fcEnd() {
  const top = fcTop(); town.fc = null; town.bugsDirty = true; town.dirty = true;
  if (!top.length) { feed('🎣 การแข่งตกปลาจบแล้ว รอบนี้ไม่มีใครตกได้เลย พรุ่งนี้ 20:00 มาใหม่นะ'); fcSendAll(); return; }
  top.forEach((e, i) => {
    const o = accounts.get(e.l); if (!o) return;
    const prize = FC.prizes[i] || FC.join, it = D.ITEMS[e.id];
    sysMail(o, i < 3 ? `🏆 ยินดีด้วย! คุณได้อันดับ ${i + 1} การแข่งตกปลา ด้วย ${it?.icon || '🐟'}${it?.name || ''} หนัก ${kgTxt(e.kg)} รับรางวัล ${money(prize)}`
      : `🎣 ขอบคุณที่ร่วมแข่งตกปลา! ปลาตัวหนักสุดของคุณ ${it?.icon || '🐟'}${it?.name || ''} ${kgTxt(e.kg)} (อันดับ ${i + 1}) รับรางวัลร่วมสนุก ${money(prize)}`, { money: prize, ...(i < 3 ? { items: { gshard: 3 - i } } : {}) });   // top 3 also get 💎 shards for crafting
    if (i === 0) { stat(o, 'fcwin'); o.fcKing = now() + 24 * 3600e3; o.sd = true; town.dirty = true; if (o.ws) markMe(o); town.sendRoster(); }
  });
  const w = top[0], it = D.ITEMS[w.id];
  feed(`🏆 ผู้ชนะแข่งตกปลาวันนี้: ${w.n} กับ ${it?.icon || '🐟'}${it?.name || ''} หนัก ${kgTxt(w.kg)}!${top[1] ? ` · อันดับ 2 ${top[1].n} (${kgTxt(top[1].kg)})` : ''}${top[2] ? ` · อันดับ 3 ${top[2].n} (${kgTxt(top[2].kg)})` : ''}`);
  for (const o of online.values()) send(o, { ...fcView(o), last: { n: w.n, kg: w.kg, f: w.id } });
}
function fcCatch(a, id, kg) {
  if (!town.fc || now() > town.fc.end) return '';
  const l = lk(a), cur = town.fc.best[l];
  if (cur && cur.kg >= kg) return ' · 🏆 แข่งอยู่: ยังไม่หนักกว่าตัวเดิม';
  town.fc.best[l] = { n: a.name, kg, id, t: now() }; town.bugsDirty = true; town.dirty = true;
  const rank = fcTop().findIndex(e => e.l === l) + 1;
  if (rank === 1 && fcTop().length > 1) feed(`🎣 ${a.name} ขึ้นนำการแข่งตกปลา! ${D.ITEMS[id]?.icon || ''}${D.ITEMS[id]?.name || ''} ${kgTxt(kg)}`);
  fcSendAt = 0;
  return ` · 🏆 แข่งอยู่: อันดับ ${rank}`;
}
function fcTick() {
  const t = now(), th = thNow();
  if (town.fc) { if (t > town.fc.end) fcEnd(); else if (t > fcSendAt) { fcSendAt = t + 3000; fcSendAll(); } return; }
  if (th.h === FC.hour - 1 && th.m === 60 - FC.warn && fcWarned !== th.day) {
    fcWarned = th.day; feed(`📣 อีก ${FC.warn} นาที (20:00) แข่งตกปลา! ปลาตัวหนักที่สุดชนะ ${money(FC.prizes[0])} เตรียมเบ็ดไว้ให้พร้อม`);
    for (const o of online.values()) toast(o, `📣 อีก ${FC.warn} นาทีแข่งตกปลา (20:00) ไปรอที่ท่าตกปลาได้เลย`, '🎣');
    pushAll('🎣 อีก 10 นาทีแข่งตกปลา!', `20:00 ปลาตัวหนักที่สุดชนะ ${money(FC.prizes[0])} เข้าเกมไปรอที่ท่าตกปลาได้เลย`, 'fc');
  }
  if (th.h === FC.hour && th.m < FC.min && town.fcDay !== th.day && !town.zn && !town.ww && !town.rift?.on) { town.fcDay = th.day; fcStart(FC.min - th.m); }
}
setInterval(() => { try { fcTick(); } catch (e) { console.error('fcTick', e); } }, 1000).unref?.();

return {
  FC, RAR, fcCatch, fcEnd, fcStart, fcView, fishCol, fishKg, foTick, rareRoll, rareSense, recView, rollFish, seaKey, thNow, townRec,
};
};
