'use strict';
// 📈 energy, sleep, items, job EXP, licences, prices: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const BD = require('./bids'), BF = require('./buffs'), CHEF = require('./chef'), D = require('./data'), FARM = require('./farm'), GR = require('./gear'),
  JX = require('./jobxp'), MONEY = require('./money'), OB = require('./onboard'), RANK = require('./rank'), VITALS = require('./vitals'), WORTH = require('./worth');
module.exports = town => {
const {
  ST, allJobs, credit, eCap, ev, feed, godNoCd, infect, jobPay, lvXp, lvl, markMe, market, money, now, rkOk, stat, toast,
} = town;

// 🍗 eat: fills hunger, or (hunger off, server/vitals.js) gives energy instead; returns the energy gained
function eatFeed(a, hunger, why) {
  if (!hunger) return 0;
  if (!VITALS.OFF.hunger) { a.hunger = Math.min(100, (a.hunger || 0) + hunger); return 0; }
  const g = Math.max(0, Math.min(eCap(a), (a.energy || 0) + VITALS.foodEnergy({ hunger })) - (a.energy || 0));
  if (g > 0) { enLog(a, g, why); a.energy += g; }
  return g;
}
function enLog(a, d, why) {
  if (!d) return; const t = now(), L = a.enLog || (a.enLog = []);
  const last = L[L.length - 1]; if (last && last[2] === why && t - last[0] < 60000) { last[1] += d; last[3]++; return; }   // one row a minute per reason
  L.push([t, d, why, 1]); while (L.length && t - L[0][0] > 3600e3) L.shift(); if (L.length > 300) L.shift();
}
function enSum(a) {
  const L = (a.enLog || []).filter(r => now() - r[0] < 3600e3), by = {};
  for (const [, d, why, n] of L) { const k = d < 0 ? '-' + why : why; const o = by[k] || (by[k] = [k, 0, 0]); o[1] += d; o[2] += n; }
  return { now: Math.round(a.energy), rows: Object.values(by).map(([k, d, n]) => [k, Math.round(d * 10) / 10, n]).sort((p, q) => Math.abs(q[1]) - Math.abs(p[1])).slice(0, 8) };
}
function spend(a, e) {
  if (OB.on(a)) return true;   // 🎓 no energy cost while learning
  e = Math.ceil(e * D.ENERGY_MUL * BF.spend(a, now()));   // 💪 a chef dish makes work lighter   // work and quests tire you more: the amusement park is where you get it back
  if (a.energy < e) { toast(a, `พลังงานไม่พอ (ต้องใช้ ${e}) ไปเล่นสวนสนุก 🎡 หรือนอนพักที่เตียงในบ้าน 🛏️`, '😴', false); return false; }
  a.energy -= e; enLog(a, -e, 'ใช้ทำงาน/ภารกิจ');
  a.hunger = Math.max(0, a.hunger - e * 0.12);
  if (a.energy < 20) infect(a, 'exhaust', 0.1);
  return true;
}
function pay(a, amount) {
  const card = MONEY.takeCard(a, amount);   // 💳 short on cash: the rest is paid from the bank account
  if (card < 0) { toast(a, `เงินไม่พอ (ต้องใช้ ${money(amount)} · เงินสด+ในบัญชีไม่ถึง)`, '💸', false); return false; }
  if (card > 0) toast(a, `💳 ตัดบัตร ${money(card)} จากบัญชีธนาคาร`, '💳');
  if (amount > 0 && a.money === 0) town.funEgg(a, 'zero_cash');
  return true;
}
// 🛏️ every bed (home, condo, gang base) shares one 2-minute sleep wait; say clearly how long is left (user-set 10 Dec)
function sleepCd(a, quiet) { const t = now(), left = (a.cd.homesleep || 0) - t; if (left > 0 && !godNoCd(a)) { if (!quiet) toast(a, `😴 เพิ่งนอนไป ทุกเตียงใช้เวลาพักร่วมกัน · นอนได้อีกใน ${Math.ceil(left / 1000)} วินาที`, '⏳', false); return false; } return cd(a, 'homesleep', 120000, true); }
function cd(a, key, ms, quiet) {
  const t = now();
  if (godNoCd(a)) { a.cd[key] = 0; return true; }
  if ((a.cd[key] || 0) > t) { if (!quiet) toast(a, `รออีก ${Math.ceil((a.cd[key] - t) / 1000)} วินาที`, '⏳', false); return false; }
  a.cd[key] = t + ms; return true;
}
const hasUmb = a => (a.inv?.umbrella || 0) > 0;   // ☂️ an umbrella in the bag keeps you dry in the rain
function addItem(a, id, n) { a.inv[id] = (a.inv[id] || 0) + n; if (a.inv[id] <= 0) delete a.inv[id]; }
function need(a, career) {
  if (allJobs(a)) return true;                       // admins can do every job's work (switchable)
  if (a.career !== career) {
    const c = D.CAREERS[career], w = c.where && ST[c.where];
    toast(a, `ต้องเป็น${c.name}ก่อน — ไปสมัครงานที่ ${w ? w.label : '-'}`, '🚫', false); return false;
  }
  return true;
}
// 🎊 promotions = office titles reached (Lv.2 … CEO); counted from the level, so a jump of several levels or work past CEO still counts
const promoSync = a => { if (a.xp?.office) stat(a, 'promo', Math.min(lvl(a, 'office'), D.OFFICE_TITLES.length) - 1, true); };
function workPart(a, c, n = 1) { if (a.inv) { const pk = GR.workDrop(a, c, n); if (pk) toast(a, `ได้ ${D.ITEMS[pk].icon}${D.ITEMS[pk].name} · ใช้อัปเกรดอุปกรณ์ หรือขายที่ตลาดกลาง`, '🔩'); } }
function addXp(a, n = 1, c = a.career, raw) {   // raw: office shift (a whole office-XP)   // c: the job whose work this was (admins can do any job's work, so it may not be their own career)
  if (!c || c === 'none' || !D.CAREERS[c]) return;
  const before = lvl(a, c), g = JX.gain(c, before, n, raw) * BF.xp(a, now());   // 📚 gang HQ buff
  if (!(c === 'office' && raw)) workPart(a, c, n);   // the office's end-of-day XP already dropped its parts per delivery
  a.xp[c] = +((a.xp[c] || 0) + g).toFixed(3); markMe(a);
  if (c === 'office') promoSync(a);
  if (c !== 'office' && lvl(a, c) > (a.stats?.['lv_' + c] || 0)) stat(a, 'lv_' + c, lvl(a, c), true);
  if (c !== a.career) { if (lvl(a, c) > before) toast(a, `🎉 เลเวลอาชีพ${D.CAREERS[c].name}อัปเป็น Lv.${lvl(a, c)}!`, '🎉'); return; }
  if (c === 'office' && lvl(a) > before && lvl(a) <= D.OFFICE_TITLES.length) {   // 🎊 promotion, whatever gave the XP (shift, mission, typing game)
    const ti = D.OFFICE_TITLES[lvl(a) - 1]; feed(`🎊 ${a.name} ได้เลื่อนตำแหน่งเป็น${ti}`); toast(a, `🎊 ได้เลื่อนตำแหน่งเป็น${ti}! เงินเดือนขึ้น`, '🎊');
  }
  if (lvl(a) > before) town.offerStarter(a, 'lv');
  { const L = lvXp(c, a.xp[c] || 0), d = town.dayKey(), bL = lvXp(c, (a.xp[c] || 0) - g), ok = rkOk(a, c, bL), due = RANK.salaryDue(c, L, a.salD, d, ok);   // 💰 base salary: first work of the day
    if (due) { a.salD = d; credit(a, due); toast(a, `💰 เงินเดือนฐาน (${RANK.titleOf(c, RANK.held(L, ok))}) +${due.toLocaleString()} LC`, '💰'); }
    const rb = RANK.rankOf(bL), ra = RANK.rankOf(L);
    if (ra > rb && ra > ok) toast(a, `🎖️ เลเวลถึงแล้ว! ไปสอบเลื่อนขั้นเป็น${RANK.titleOf(c, ok + 1)}ที่ NPC อาชีพ`, '🎖️');   // the exam decides the promotion
  }
  if (c !== 'office' && lvl(a) > before) { toast(a, `🎉 เลเวลอาชีพ${D.CAREERS[c].name}อัปเป็น Lv.${lvl(a)}! ได้เงินจากงานเพิ่มเป็น +${Math.round((jobPay(a) - 1) * 100)}%`, '⭐'); if (lvl(a) % 5 === 0) feed(`⭐ ${a.name} เลเวล${D.CAREERS[c].name}ถึง Lv.${lvl(a)}`); }
}
const LICENSE_YEAR = 12 * D.MONTH_DAYS * D.DAY_MS;
const hasLic = (a, id) => (a.licenses || []).includes(id);   // 🪪 good for life (renewals ended)
// fishing is open to everyone; its own level comes from catches (stored as xp.fisher)
const rodOf0 = a => D.RODS[(a.rods || []).includes(a.rodEq) ? a.rodEq : (a.rods || [])[0]] || null;
const rodOf = rodOf0;   // the rod in hand (🎣 the upgraded reel helps the fight instead: FISHF.fight)
const fishLv = a => Math.min(D.FISHING.maxLv, 1 + Math.floor((a.xp?.fisher || 0) / D.FISHING.xpPerLv));

const NPC_BUY = 0.3;                         // NPC shops buy at a fraction of what players pay each other
const NPC_SELL = 2.5;
const FISH_RATE = 0.45;
// chefs: a dish sells to the restaurants for what its ingredients cost at the kitchen counter + a cook's fee
// (12 energy a dish, ~0.75 dishes a minute on natural energy => ~55 LC/min at Lv.1, on par with police; cheaper ingredients bought from players are extra profit)
const CHEF_MARGIN = 72;   // the old flat fee; dishes now pay by steps: chefM(id) (server/chef.js)
const R_BY = Object.fromEntries(D.RECIPES.map(r => [r.id, r])), chefM = id => R_BY[id] ? CHEF.margin(R_BY[id]) : CHEF_MARGIN;
const CHEF_COST = Object.fromEntries(D.RECIPES.map(r => [r.id, Object.entries(r.in).reduce((s, [k, q]) => s + Math.ceil(D.ITEMS[k].base * 1.3) * q, 0)]));                       // the fish club pays this share of the market price (fishing sits just above begging on the pay ladder)                         // ...and sell at a big markup
function marketPrice(id) {
  const it = D.ITEMS[id];
  let p = it.base * market[id].mult;
  if (ev('festival') && (it.kind === 'meal' || it.kind === 'goods')) p *= 1.2;
  if (ev('drought') && it.kind === 'crop') p *= 1.3;
  return p;
}
function npcBuyPrice(a, id, rate = FARM.npcRate(D.ITEMS[id], NPC_BUY)) {
  const it = D.ITEMS[id];
  let b = 1;
  if (a.career === 'merchant' && it.kind === 'goods') rate = 0.74 + Math.min(0.08, 0.01 * (lvl(a, 'merchant') - 1));   // shops restock from merchants
  else if (a.career === 'merchant') b += 0.05;
  if (a.career === 'chef' && it.kind === 'meal' && CHEF_COST[id]) return CHEF.worth(R_BY[id], CHEF_COST[id], it.base) * marketPrice(id) / it.base;   // restaurants pay chefs the ingredients (kitchen price) plus a fixed cook's fee, so every recipe pays about the same
  if (a.career === 'farmer' && it.kind === 'crop' && !it.ranch) b += 0.08;
  if (a.career === 'rancher' && it.ranch) b += 0.08;
  if (it.kind === 'fish') b += 0.01 * Math.min(8, fishLv(a) - 1);
  if (a.career === 'shaman' && it.kind === 'fish') b += 0.2;   // 🧿 nobody dares haggle with a shaman       // experienced anglers know the buyers
  return marketPrice(id) * rate * b;
}
const npcSellPrice = id => Math.ceil(D.ITEMS[id].base * NPC_SELL);
const worth = a => WORTH.worth(a, D, { stocks: town.stockValue(a), held: BD.held(a) });   // server/worth.js

return {
  CHEF_MARGIN, FISH_RATE, LICENSE_YEAR, NPC_BUY, addItem, addXp, cd, chefM, eatFeed, enLog, enSum, fishLv, hasLic, hasUmb, marketPrice, need, npcBuyPrice,
  npcSellPrice, pay, promoSync, rodOf, sleepCd, spend, workPart, worth,
};
};
