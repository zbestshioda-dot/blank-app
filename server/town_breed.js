'use strict';
// 🥚 pet breeding at ลุงทุ่ง's: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const BR = require('./breed'), D = require('./data'), PUSH = require('./push');
module.exports = town => {
const {
  ST, accounts, areaId, broadcast, dist, feed, gdirty, godNoCd, ledSweep, lk, markMe, money, now, send, toast,
} = town;

// 🥚 pet breeding (rules: server/breed.js): both pets at the full bond level, standing at ลุงทุ่ง's office; the egg is laid there and fetched there
const brdBook = () => BR.book(D.PETS, Object.fromEntries(Object.entries(town.brdFirst).map(([k, l]) => [k, accounts.get(l)?.name || ''])));
const brdHere = a => [ST.ranch, ST.staff_rancher].some(s => s && areaId(a) === s.area && dist(a, s) <= BR.NEAR);
const brdFast = a => godNoCd(a);
function brdNo(a, id, who = '') {   // why this pet cannot be a parent, in words ('' = it can)
  const q = BR.no(a, id, D.PETS, now()), nm = D.PETS[id] ? a.pnames?.[id] || D.PETS[id].name : 'สัตว์เลี้ยง';
  return !q || q === 'rest' && brdFast(a) ? '' : who + { none: 'ยังไม่ได้เลือกสัตว์เลี้ยง', kind: `${nm}ผสมพันธุ์ไม่ได้ ใช้ได้เฉพาะตัวที่ขายเป็นเงิน LC`, lv: `${nm}ต้องสนิทเต็มเลเวล ${BR.LV} ก่อน`, rest: `${nm}กำลังพักอยู่ พรุ่งนี้ค่อยมาใหม่` }[q];
}
function brdBoth(a, o, x, y) {   // a's pet x with o's pet y: '' or the reason why not
  if (!brdHere(a) || !brdHere(o)) return 'ต้องยืนอยู่กับลุงทุ่งที่ฟาร์มปศุสัตว์ทั้งสองคน';
  if (a.guest || o.guest) return 'ต้องเป็นบัญชีจริงทั้งสองคน';
  if (a.brd?.egg) return 'ไข่ของคุณยังอยู่ในตู้ฟัก รับลูกก่อนนะ'; if (o.brd?.egg) return `ไข่ของ ${o.name} ยังอยู่ในตู้ฟัก`;
  return brdNo(a, x) || brdNo(o, y, `ของ ${o.name}: `) || (BR.worth(a, x, y, D.PETS) || BR.worth(o, x, y, D.PETS) ? '' : 'คู่นี้ไม่มีตัวใหม่ให้ใครแล้ว ลองคู่อื่นนะ');
}
function brdPay(a, n) { ledSweep(a); if (!town.pay(a, n)) return false; ledSweep(a, '🥚 ค่ารังผสมพันธุ์สัตว์'); return true; }
function brdTwo(f, a, r) {   // the friend said yes: each pays half, each gets an egg of their own
  const q = brdBoth(f, a, r.x, r.y); if (q) { toast(f, q, '🥚', false); return toast(a, q, '🥚', false); }
  if (!brdPay(a, r.fee)) return toast(f, `${a.name} เงินไม่พอค่ารัง`, '💸', false);
  if (!brdPay(f, r.fee)) { ledSweep(a); a.money += r.fee; ledSweep(a, '🥚 คืนค่ารังผสมพันธุ์สัตว์'); markMe(a); return toast(a, `${f.name} เงินไม่พอค่ารัง คืนเงินให้แล้ว`, '💸', false); }
  for (const [p, w, id] of [[f, a, r.x], [a, f, r.y]]) {
    BR.lay(p, r.x, r.y, D.PETS, now(), Math.random(), { mine: [id], w: w.name, paid: r.fee, fast: brdFast(p) }); town.joy(p, 5); markMe(p); send(p, { t: 'brd', laid: 1 });
  }
}
function brdMsg(a, m) {
  if (!town.cd(a, 'brd', 500, true)) return;
  if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะผสมพันธุ์สัตว์ได้', '🥚', false);
  if (!brdHere(a)) return toast(a, 'ต้องไปหาลุงทุ่งที่ฟาร์มปศุสัตว์ก่อน', '🥚', false);
  if (m.op === 'pair') {
    const x = String(m.x || ''), y = String(m.y || ''); if (x === y) return toast(a, 'เลือกสองตัวที่ต่างกัน', '🥚', false);
    if (a.brd?.egg) return toast(a, 'ไข่ใบเดิมยังอยู่ในตู้ฟัก รับลูกก่อนนะ', '🥚', false);
    const q = brdNo(a, x) || brdNo(a, y); if (q) return toast(a, q, '🥚', false);
    if (!BR.worth(a, x, y, D.PETS)) return toast(a, 'คู่นี้ไม่มีตัวใหม่ให้คุณแล้ว ลองคู่อื่นนะ', '🥚', false);
    const n = BR.fee(x, y, D.PETS); if (!brdPay(a, n)) return;
    BR.lay(a, x, y, D.PETS, now(), Math.random(), { paid: n, fast: brdFast(a) }); town.joy(a, 5); markMe(a); return send(a, { t: 'brd', laid: 1 });
  }
  if (m.op !== 'hatch') return;
  const e = a.brd?.egg, r = BR.hatch(a, D.PETS, now(), Math.random());
  if (!r) return toast(a, e ? 'ไข่ยังไม่ฟัก รออีกหน่อยนะ' : 'ยังไม่มีไข่ในตู้ฟัก', '🥚', false);
  if (!r.id) { ledSweep(a); a.money += r.back; ledSweep(a, '🥚 คืนค่ารังผสมพันธุ์สัตว์'); markMe(a); return toast(a, `คุณมีสัตว์ที่คู่นี้ให้ได้ครบแล้ว ลุงทุ่งคืนค่ารัง ${money(r.back)}`, '🥚'); }
  const P = D.PETS[r.id]; a.pet = r.id; town.joy(a, 8 + P.rar * 3); markMe(a); town.sendRoster();
  if (r.mix && !town.brdFirst[r.id]) { town.brdFirst[r.id] = lk(a); gdirty(); broadcast({ t: 'brd', book: brdBook() }); feed(`🐣 ${a.name} เป็นคนแรกของเมืองที่ผสมพันธุ์ได้ ${P.icon}${P.name}!`); }
  else if (r.mix || P.rar >= 4) feed(`🐣 ${a.name} ผสมพันธุ์สัตว์ได้ ${P.icon}${P.name}!`);
  send(a, { t: 'hatch', id: r.id, rar: P.rar, egg: 1, brd: 1, ...(r.mix ? { mix: 1 } : {}), ...(r.near ? { near: 1 } : {}) });
}
// 🔔 the egg is ready while its owner is away: the phone says so once
setInterval(() => { try { const t = now(); for (const o of accounts.values()) { const e = o.brd?.egg; if (e && !e.s && e.t <= t) { e.s = 1; o.sd = true; town.dirty = true; if (o.ws) markMe(o); else if (o.push?.length) PUSH.send(o, '🐣 ไข่ฟักแล้ว!', 'ลูกสัตว์ตัวใหม่รอคุณอยู่กับลุงทุ่ง', { tag: 'brd' }); } } } catch (e) { console.error('brdTick', e.message); } }, 60e3).unref?.();

return {
  brdBook, brdBoth, brdMsg, brdTwo,
};
};
