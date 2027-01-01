'use strict';
// 💰 the money history, earning, tax, fuel, town money flow: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const BF = require('./buffs'), D = require('./data'), GD = require('./guard'), GDC = require('./gdecor'), MONEY = require('./money');
module.exports = town => {
const {
  ST, accounts, feed, godInf, isAdmin, lvl, markMe, money, moveCap, now, petBuff, riding, toast,
} = town;

// ------------------------------------------------------------------ money
// ---- money history: every change of a player's cash is written to a.ledger [time, amount, what, balance after], newest last.
// Explicit entries come from ledAdd; anything else is caught by ledSweep (after each message, and every tick) and named after
// what the player was doing (a.ledCtx) so nothing goes missing.
const LG = require('./ledger');   // 💰 money history merge rule
const LED_T = { sh: 'เข้ากะ', brd: 'ผสมพันธุ์สัตว์', fam: '👶 ลูก', vpaint: '🎨 ทำสีรถ', god: '👑 แอดมิน', chat: 'แชท', trade_confirm: 'แลกของกับผู้เล่น', stock: 'ซื้อขายการ์ดบริษัท', bankop: 'ธนาคาร', lotto: 'ลอตเตอรี่', luxbuy: 'ซื้อฉายาเศรษฐี', frame: 'กรอบรูป', wear: 'ชุด',
  use: 'ใช้ของ', ride: 'ซื้อ/ใช้ยานพาหนะ', p: 'เดินทาง', taxi: 'แท็กซี่', order: 'สั่งอาหาร', morder: 'สั่งของจากตลาด', donate: 'บริจาค', alms_give: 'ใส่บาตร', beg: 'ขอทาน',
  gang: 'แก๊ง', hplace: 'แต่งบ้าน', hstyle: 'แต่งบ้าน', decor: 'แต่งบ้าน', yfarm: 'สวนผัก', homeup: 'แต่งบ้าน', mailclaim: 'รับของจากจดหมาย', achclaim: 'รางวัลความสำเร็จ', mission: 'ภารกิจ',
  minigame: 'มินิเกม', jg: 'มินิเกม', paybills: 'ค่าน้ำค่าไฟ', rod: 'เบ็ดตกปลา', quest_reroll: 'เควสต์', quizans: 'ควิซในห้องเรียน', mayor: 'เลือกตั้งนายก', rest: 'พักผ่อน',
  work: 'ทำงาน', collect: 'เก็บเงิน', look: 'ชุด/หน้าตา', reset: 'รีเซ็ตตัวละคร', escort: 'คุ้มกัน', chase: 'ไล่จับ', refcode: 'ชวนเพื่อน', adreward: 'ดูโฆษณา', visit: 'เยี่ยมบ้าน',
  npctalk: 'คุยกับชาวเมือง', go: 'เดินทาง', rename: 'บัตรเปลี่ยนชื่อ', gift: 'ของขวัญ', run: 'วิ่ง', title: 'ฉายา', req_ans: 'คำขอจากผู้เล่น', enter: 'เข้าอาคาร', exit: 'ออกจากอาคาร',
  fair: 'เกมงานวัด', gemswap: '💎 แลกเพชรเป็นเงิน', umbbuy: 'ร้านลุงร่ม', fcbait: 'เหยื่อแข่งตกปลา', aucbid: 'ประมูลประจำสัปดาห์', transit: 'ค่ารถ', aura: 'ออร่าเดิน', stalltheme: 'แต่งแผงลอย', memlock: 'เนื้อเรื่อง', epilogue: 'เนื้อเรื่อง',
  s2: 'เนื้อเรื่อง', s3: 'เนื้อเรื่อง', treat: 'เลี้ยงทั้งเมือง', petcare: 'ดูแลสัตว์เลี้ยง', paperad: 'ประกาศในหนังสือพิมพ์', shabu: 'หม้อชาบู', bb: 'กระดานคำขอ', works: 'สร้างเมือง' };
const LED_A = { buy: 'ซื้อ', sell: 'ขาย', cook: 'รับออเดอร์อาหาร', serve: 'เสิร์ฟอาหาร', heal: 'รักษา', treat: 'รักษา', start: 'เริ่มงาน', go: 'เดินทาง', rent: 'เช่า', pay: 'จ่าย' };
function ledLabel(a, m) {
  if (m.t === 'act') { const s0 = m.st === 'water' ? { icon: '🎣', label: 'ตกปลา' } : ST[m.st]; if (s0) return `${s0.icon || ''} ${s0.label || s0.type}${LED_A[m.a] ? ' · ' + LED_A[m.a] : ''}`.trim(); }
  return LED_T[m.t] || m.t;
}
// 💰 town money flow per real day (admin 📊): every ledger line, summed by label; job pay summed by career.
// Trades between players show on both sides and cancel out in the net; the real change in money is `sup` (cash + bank) day to day.
const ECO = require('./ecostat'), ecoDay = () => ECO.day(town.econLog, town.dayKey());   // rules: server/ecostat.js
const GOODS = require('./goodscount'), stallOf = a => town.stalls.get(town.lk(a));   // 📦 the goods in hand, noted with the money
const ecoSup = () => { let n = 0; const L = [...accounts.values()].filter(x => x.login && x.login !== '__meta' && !isAdmin(x)), E = ecoDay(); for (const x of L) n += (+x.money || 0) + (+x.bank || 0); E.sup = Math.round(n); E.st = GOODS.stock(L, stallOf); };   // the last one of a day stands for that day
function ecoNote(a, d, what) {
  if (!a?.login || a.login === '__meta' || isAdmin(a)) return;
  ECO.note(ecoDay(), d, what);
}
function ledPush(a, d, what, bal) {
  if (!d) return;
  ecoNote(a, d, what);
  LG.push(a.ledger || (a.ledger = []), now(), d, what, bal);
  a.sd = true;
}
// 🩹 money must always be a real number: if anything turns it into NaN, put back the last good balance (and log where it happened)
function fixMoney(a) {
  if (typeof a.money === 'number' && isFinite(a.money)) return;
  const L = a.ledger || [], lb = L.length ? L[L.length - 1][3] : null;
  a.money = typeof a.ledBal === 'number' && isFinite(a.ledBal) ? a.ledBal : typeof lb === 'number' && isFinite(lb) ? lb : 0;
  if (!isFinite(a.earned)) a.earned = 0;
  a.sd = true; town.dirty = true; console.error('money was NaN, restored', a.login, a.money, new Error().stack.split('\n').slice(2, 5).join(' | '));
}
function ledSweep(a, what) {
  fixMoney(a);
  if (a.ledBal == null || !isFinite(a.ledBal)) { a.ledBal = a.money; return; }
  const d = Math.round(a.money - a.ledBal); if (d) ledPush(a, d, what || a.ledCtx || 'อื่นๆ', a.money); a.ledBal = a.money;
}
function ledAdd(a, d, what) {   // call right after changing a.money by d
  if (!isFinite(a.money)) return;
  if (a.ledBal == null) a.ledBal = a.money - d;
  const res = Math.round(a.money - d - a.ledBal); if (res) ledPush(a, res, a.ledCtx || 'อื่นๆ', a.money - d);
  ledPush(a, Math.round(d), what, a.money); a.ledBal = a.money;
}
function earn(a, amount, nocap, notax) {   // notax: rewards (pass) are not income
  fixMoney(a); if (!isFinite(amount)) amount = 0;   // a bad pay formula must never turn a player's money into NaN
  const capMul = amount > 0 && !nocap ? GD.payMul(a, town.dayKey()) : 1;
  if (capMul !== 1) amount *= capMul;   // 💤 daily soft cap: less pay after 3 / 5 hours of work today
  if (amount > 0 && (a.bless || 0) > now()) amount *= D.TEMPLEQ.blessMul;   // 🙏 blessed at the temple: a little extra on everything you earn
  if (amount > 0 && town.mayor?.pol === 'tax') amount *= 1 + town.MAYOR.tax;   // the mayor's low-tax policy
  if (amount > 0 && !notax && petBuff(a).pay > 0) amount *= 1 + petBuff(a).pay;   // 🐾 companion pet work-pay bonus
  if (amount > 0 && !nocap && town.spouseNear(a)) amount *= 1.1;   // 💞 working near your spouse pays 10% more
  if (amount > 0 && a.gang) { const g0 = town.gangOf(a), x = !nocap && !notax; if (g0) amount *= 1 + MONEY.gangBonus([town.GANG.lv[g0.lvl - 1].inc, x && town.dst.hold[town.distOf(a)] === g0.id ? town.DSC.pay : 0, x ? GDC.partyPay(g0, town.lk(a), now()) : 0, x ? BF.pay(a, now()) : 0]); }   // house level + our turf (district.js) + BBQ party + HQ buff, capped at +25%
  ledSweep(a);
  amount = Math.round(amount); const tx = amount > 0 && !notax ? taxOf(a, amount) : 0; amount -= tx; a.money += amount; a.earned += amount; markMe(a);
  ledPush(a, amount + tx, a.ledCtx || 'รายได้', a.money + tx); if (amount + tx > 0 && !isAdmin(a)) ECO.pay(ecoDay(), a.career || 'none', lvl(a), amount + tx); ledPush(a, -tx, '🧾 ภาษีรายได้', a.money); a.ledBal = a.money;
  let rp = 0;
  if (amount > 0) {
    town.quest(a, 'earn', amount); town.gangPts(a, amount); town.distPts(a, Math.max(1, Math.round(amount / town.DSC.perLC)));
    if (a.loan > 0) { rp = Math.min(a.loan, Math.ceil(amount * D.BANK.repayShare)); a.money -= rp; a.loan -= rp; ledAdd(a, -rp, '🏦 ผ่อนเงินกู้อัตโนมัติ'); }   // loans auto-repay from income
  }
  a.lastDed = { tax: tx, loan: rp, net: amount - rp, gross: amount + tx, cap: capMul };
  if (tx + rp > 0) {   // say where the missing money went (batched so small earnings don't spam)
    const p = a.dedPend || (a.dedPend = { tax: 0, loan: 0 }); p.tax += tx; p.loan += rp;
    if (town.cd(a, 'dedT', 8000, true)) { toast(a, `หัก${p.tax ? `ภาษี ${money(p.tax)}` : ''}${p.tax && p.loan ? ' · ' : ''}${p.loan ? `ผ่อนเงินกู้อัตโนมัติ ${money(p.loan)}` : ''}`, '🧾', false); a.dedPend = null; }
  }
  return amount;
}
// ---- the economy: fuel prices move day by day like a real pump board (a slow wave plus a little noise, never more than ±15%),
// and in a slow economy the government halves income tax. Taxes never go above the normal rates.
const ECON = require('./econ');   // ⛽ rules: server/econ.js
const econ = (dk = town.dayKey()) => ECON.econ(dk);
const nextDayKey = () => ECON.nextDay(town.dayKey());
const FUEL_BAHT = ECON.FUEL_BAHT;
const econView = () => ECON.view(town.dayKey());
let econDay = '';
setInterval(() => {
  const dk = town.dayKey(); if (dk === econDay) return; const first = !econDay; econDay = dk; if (first) return;
  const v = econView(), d = v.next - v.litre;
  feed(`⛽ ราคาน้ำมันวันนี้ ${v.litre.toFixed(2)} LC/ลิตร${v.mood === 'slow' ? ' · 📉 เศรษฐกิจซบเซา' : v.mood === 'boom' ? ' · 📈 เศรษฐกิจคึกคัก' : ''}`);
}, 60000);
// fuel: your own vehicles cost a little per tile driven (faster = thirstier); company vehicles (delivery bike, patrol car) are free
function fuel(a, d) {
  return;   // ⛽ driving is free now (no fuel bill)
  const v = riding(a); if (!v || a.ride === 'delivery' || a.ride === 'police' || !(d > 0) || d > 20 || godInf(a)) return;
  a.fuelDue = (a.fuelDue || 0) + d * 0.008 * v.speed * v.speed * econ().fuel;   // a bit cheaper than before, times today's pump price
  if (a.fuelDue < 5) return;
  const c = Math.floor(a.fuelDue);
  if (a.money < c) { a.fuelDue = 0; a.ride = ''; a.mvb = moveCap(a); markMe(a); town.sendRoster(); return toast(a, 'เงินไม่พอเติมน้ำมัน ⛽ ต้องลงเดินก่อน', '⛽', false); }
  a.money -= c; ledAdd(a, -c, '⛽ ค่าน้ำมัน'); a.fuelDue -= c; a.fuelDay = a.fuelDay?.d === town.dayKey() ? a.fuelDay : { d: town.dayKey(), c: 0 }; a.fuelDay.c += c; markMe(a);
}
// income tax by the real (Bangkok) day: the first 20,000 LC is free, then 10%, and 20% above 60,000 LC
const TAX = [[30000, 0], [100000, .05], [Infinity, .1]];   // lowered: 30k LC free, then 5%, 10% above 100k LC
function taxOf(a, amount) {
  return 0;   // 6 ธ.ค.: income tax removed from the game (user's call)
  if (!(amount > 0) || isAdmin(a)) return 0;
  const d = town.dayKey(), T = a.tax?.d === d ? a.tax : (a.tax = { d, e: 0, paid: 0 });
  let rest = amount, e = T.e, due = 0, lo = 0; const tm = econ().taxMul;
  for (const [hi, r] of TAX) { if (e < hi && rest > 0) { const part = Math.min(rest, hi - e); due += part * r * tm; rest -= part; e += part; } lo = hi; }
  const first = T.paid === 0 && due > 0;
  T.e += amount; due = Math.round(due); T.paid += due;
  if (first && a.ws) toast(a, `💸 วันนี้รายได้เกิน ${money(TAX[0][0])} แล้ว เริ่มเสียภาษี ${tm < 1 ? '2.5% (ลดครึ่งหนึ่ง เศรษฐกิจซบเซา)' : '5%'} · รีเซ็ตทุกเที่ยงคืน`, '🧾');
  return due;
}
function credit(o, amount, from) {    // pay someone who may be offline; from = the player whose money it is
  fixMoney(o); amount = Math.round(amount) || 0; if (from && !isAdmin(o) && !isAdmin(from)) ecoDay().p2p = (ecoDay().p2p || 0) + amount; o.money += amount; o.earned += amount; o.sd = true; town.dirty = true;
  if (o.ws) { town.quest(o, 'earn', amount); markMe(o); }
}

return {
  LED_T, credit, earn, ecoDay, ecoSup, econView, fixMoney, fuel, ledAdd, ledLabel, ledSweep,
};
};
