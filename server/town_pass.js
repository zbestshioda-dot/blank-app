'use strict';
// 🎟️ town pass, starter offer: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), PAY = require('./pay');
module.exports = town => {
const {
  addItem, dayKey, earn, markMe, money, now, payOn, send, sendRoster, toast,
} = town;

// ------------------------------------------------------------------ 🎟️ Town Pass (monthly season; free + premium track) and 🎁 the one-time starter pack offer
const passSeason = () => dayKey().slice(0, 7);
const passOn = () => now() >= D.PASS.from;   // 🎟️ the first season starts on 1 Dec
const passEnd = () => { const [y, m] = passSeason().split('-').map(Number); return Date.UTC(y, m, 1) - 7 * 3600e3; };
function passOf(a) { const s = passSeason(); if (a.tpass?.s !== s) a.tpass = { s, p: 0, f: [], g: [] }; return a.tpass; }
const passTier = a => Math.min(D.PASS.tiers, Math.floor(passOf(a).p / D.PASS.pts));
const passPrem = a => a.tpassP === passSeason() || a.tpassN === passSeason();
// 🎟️ bought in the last 3 days of a month: next month's premium comes with it (59 baht must never buy only a few hours)
const passNext = () => { const [y, m] = passSeason().split('-').map(Number); return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`; };
const passLate = () => passEnd() - now() < 3 * 864e5;
const passCanBuy = a => !passPrem(a) || passLate() && a.tpassN !== passNext();
const passPrz = a => { const id = D.PASS.pet[passOf(a).s]; return id ? D.PASS.prem.map((r, i) => i === D.PASS.petT - 1 ? { ...r, pet: id } : r) : D.PASS.prem; };   // the premium row of this month
const passView = a => { const P = passOf(a); return { t: 'tpass', s: P.s, p: P.p, f: P.f, g: P.g, prem: passPrem(a) ? 1 : 0, end: passEnd(), pts: D.PASS.pts, free: D.PASS.free, premR: passPrz(a), of: D.PASS.outfit[P.s] || '', ofG: D.PASS.ofGems, thb: D.PASS.thb, pay: payOn() ? 1 : 0, from: passOn() ? 0 : D.PASS.from }; };
function passPt(a) {
  if (!passOn()) return;
  const before = passTier(a); passOf(a).p++;
  const n = passTier(a); if (n <= before) return;
  toast(a, `🎟️ พาสเมืองขึ้นขั้น ${n}! กดรับรางวัลที่ปุ่ม 🎟️${passPrem(a) ? '' : ' (มีพาสพรีเมียมได้เพิ่มอีกช่อง)'}`, '🎟️');
  markMe(a);
}
function passGive(a, r) {
  const got = [];
  if (r.money) { earn(a, r.money, true, true); got.push(money(r.money)); }
  if (r.gems) { a.gems = (a.gems || 0) + r.gems; got.push(`💎${r.gems}`); }
  if (r.eggs) { addItem(a, 'petegg', r.eggs); got.push(`🥚 ไข่สัตว์เลี้ยง x${r.eggs}`); }
  if (r.outfit) {
    const of = D.PASS.outfit[passOf(a).s];
    if (of && D.OUTFITS[of] && !(a.outfits || []).includes(of)) { a.outfits = [...(a.outfits || []), of]; a.outfit = of; sendRoster(); got.push(`🎽 ${a.gender === 'f' && D.OUTFITS[of].nf || D.OUTFITS[of].name} (ใส่ให้แล้ว)`); }
    else { a.gems = (a.gems || 0) + D.PASS.ofGems; got.push(`💎${D.PASS.ofGems}`); }
  }
  if (r.pet) {
    const P = D.PETS[r.pet];
    if (P && !(a.pets || []).includes(r.pet)) { a.pets = [...(a.pets || []), r.pet]; a.pet = r.pet; sendRoster(); got.push(`${P.icon} ${P.name} (เดินตามคุณแล้ว)`); }
    else { a.gems = (a.gems || 0) + D.PASS.ofPet; got.push(`💎${D.PASS.ofPet}`); }
  }
  return got.join(' ');
}
function passOp(a, m) {
  if (m.op === 'claim' && passOn()) {
    const P = passOf(a), n = Math.floor(+m.n), all = m.n === 'all', both = all && m.tr === 'a', tr = m.tr === 'g' ? 'g' : 'f';
    if (tr === 'g' && !passPrem(a)) return toast(a, 'ช่องนี้สำหรับพาสพรีเมียม ซื้อได้ที่ 💎 เติมเงิน', '🎟️', false);
    const list = all ? Array.from({ length: passTier(a) }, (_, i) => i + 1) : [n];
    const got = [];
    for (const tr1 of both ? passPrem(a) ? ['f', 'g'] : ['f'] : [tr]) for (const t of list) {   // 'a' = both rows at once
      if (!(t >= 1 && t <= passTier(a)) || P[tr1].includes(t)) continue;
      P[tr1].push(t); got.push(passGive(a, (tr1 === 'g' ? passPrz(a) : D.PASS.free)[t - 1]));
    }
    if (!got.length) return toast(a, 'ยังไม่มีรางวัลให้รับในช่องนี้', '🎟️', false);
    a.sd = true; markMe(a); toast(a, got.length > 4 ? `รับรางวัลพาสเมืองแล้ว ${got.length} ชิ้น` : `🎟️ รับรางวัลพาสแล้ว: ${got.join(' · ')}`, '🎁');
  }
  send(a, passView(a));
}
function offerStarter(a, why) {
  if (!payOn() || a.stBuy || !a.ws || now() - (a.offT || 0) < 20 * 3600e3 || (a.offN || 0) >= 6) return;
  const pk = PAY.PACKS.find(p => p.kind === 'starter'); if (!pk) return;
  a.offT = now(); a.offN = (a.offN || 0) + 1; a.sd = true;
  setTimeout(() => { if (a.ws && !a.stBuy) send(a, { t: 'offer', why, pk }); }, 2500);   // after the level-up toast
}

return {
  offerStarter, passCanBuy, passLate, passNext, passOf, passOn, passOp, passPrem, passPt, passSeason, passTier,
};
};
