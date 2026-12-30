'use strict';
// 🏡 every way a home grows: the house level (looks + room size), upper floors, more yard. One page in the game (public/myhome.js).
// LV = D.HOME_LV ([{ spr, name, price }], price = cost to reach that level). Pure so homeup.test.js can run it.
const lvOf = (a, LV) => Math.max(1, Math.min(LV.length, Math.floor(a?.hown?.lv) || 1));
// next level for this home -> { lv, price, name } or null at the top
function next(a, LV) { const lv = lvOf(a, LV); return lv < LV.length ? { lv: lv + 1, price: LV[lv].price, name: LV[lv].name } : null; }
// apply a paid upgrade (call after the money is taken): paid grows so selling back still gives part of it
function apply(a, LV) { const n = next(a, LV); if (!n || !a.hown) return null; a.hown = { ...a.hown, lv: n.lv, paid: (a.hown.paid || 0) + n.price }; return n; }
// what one step costs, before any money moves: op 'lv' | 'floor' | 'zone' (z = which part of the yard, 5 x 3) -> { price } or { no: why not }
function quote(a, op, z, D) {
  if (!a.hown) return { no: 'รับบ้านกระท่อมฟรีกับคุณจิ๋มก่อนนะ' };
  if (op === 'lv') { const n = next(a, D.HOME_LV); return n ? { price: n.price } : { no: 'บ้านของคุณอัปเกรดสูงสุดแล้ว 👑' }; }
  if (op === 'floor') { const to = 2 + (a.hlv || 0); return to <= D.HOUSE_FLOORS ? { price: D.FLOOR_PRICE[to] } : { no: `ต่อเติมครบ ${D.HOUSE_FLOORS} ชั้นแล้ว` }; }
  if (op === 'zone') {
    const got = a.yz || []; if (!Number.isInteger(z) || z < 0 || z >= D.YARD.n) return { no: 'เลือกพื้นที่ในผังสวนก่อน' };
    if (D.YARD.start.includes(z) || got.includes(z)) return { no: 'พื้นที่นี้ปลดล็อกแล้ว' };
    const by = D.zoneNext(z); if (by >= 0 && !D.YARD.start.includes(by) && !got.includes(by)) return { no: 'เปิดแปลงที่อยู่ติดกันก่อน' };
    return { price: D.YARD.price[got.length] };
  }
  return { no: 'ทำแบบนี้ไม่ได้' };
}
// do it (the money is already taken) -> what changed, for the "your home grew" card: { op, from, to, name }
function grow(a, op, z, D) {
  if (op === 'lv') { const from = lvOf(a, D.HOME_LV), n = apply(a, D.HOME_LV); return { op, from, to: n.lv, name: n.name }; }
  if (op === 'floor') { a.hlv = (a.hlv || 0) + 1; return { op, from: a.hlv, to: a.hlv + 1, name: `ชั้น ${a.hlv + 1}` }; }
  a.yz = [...(a.yz || []), z]; return { op: 'zone', from: 2 + a.yz.length, to: 3 + a.yz.length, z, name: `สวน ${3 + a.yz.length}/${D.YARD.n} ส่วน` };
}
const HOME_PETS = 8;   // 🏠 how many pets can live in the house (town_picker.js)
module.exports = { HOME_PETS, lvOf, next, apply, quote, grow };
