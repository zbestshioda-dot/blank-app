'use strict';
// 🏗️ gang base: the gang bank buys 24 h buffs for every member and builds the base part by part (each up to Lv.3,
// a part's level can't pass the gang house level). Money spent here leaves the town (a sink for full gang banks).
const GB = {
  buffs: {
    pay: { n: '💰 รายได้ +5%', mul: .05, cost: 30000 },
    xp: { n: '⭐ XP อาชีพ +10%', mul: .10, cost: 25000 },
  },
  buffH: [24, 30, 36, 48],   // buff hours by training yard level
  parts: {
    box: { n: '📦 กล่องเก็บของ', d: 'ฝาก-หยิบของใช้ร่วมกันในแก๊ง', cost: [15000, 50000, 150000] },
    wh: { n: '🏭 โกดัง', d: 'กล่องเก็บของจุเพิ่ม + ของแจกฟรีทุกวัน', cost: [30000, 90000, 250000] },
    lounge: { n: '🛋️ ที่นั่งเล่น', d: 'พักที่บ้านแก๊งได้ถี่ขึ้น + ความสุขเพิ่ม', cost: [20000, 60000, 180000] },
    kitchen: { n: '🍳 ครัวแก๊ง', d: 'กินข้าวฟรีวันละมื้อ อิ่มขึ้นตามเลเวล', cost: [20000, 60000, 180000] },
    yard: { n: '🏋️ ลานฝึก', d: 'บัฟแก๊งอยู่นานขึ้น', cost: [40000, 120000, 300000] },
  },
  boxKinds: [0, 6, 12, 20], whKinds: [0, 6, 14, 24],   // kinds of item the box holds: box level + warehouse level
  supply: [null, ['fried_rice', 1], ['fried_rice', 2], ['kaprao_moo', 2]],   // warehouse daily gift per member
  meal: [0, 30, 50, 80],                          // kitchen: hunger refill once a day
  restMin: [30, 25, 20, 15], restJoy: [0, 5, 10, 15],   // lounge: rest cooldown (min) + happiness
  stack: 999,                                     // max of one item in the box
};
const lv = (g, k) => (g.base && g.base[k]) || 0;
const buffMul = (g, k, t) => (g.buff && g.buff[k] > t ? GB.buffs[k].mul : 0);
const boxCap = g => GB.boxKinds[lv(g, 'box')] + GB.whKinds[lv(g, 'wh')];
// can this part be built up one level? → { cost } or { err }
function canBuild(g, k) {
  const P = GB.parts[k]; if (!P) return { err: 'ไม่มีสิ่งก่อสร้างนี้' };
  const L = lv(g, k); if (L >= P.cost.length) return { err: 'สร้างเต็มเลเวลแล้ว' };
  if (k === 'wh' && !lv(g, 'box')) return { err: 'ต้องสร้างกล่องเก็บของก่อน' };
  if (L + 1 > g.lvl) return { err: 'อัปเกรดบ้านแก๊งก่อน (เลเวลส่วนนี้สูงกว่าบ้านแก๊งไม่ได้)' };
  if (g.bank < P.cost[L]) return { err: 'เงินคลังไม่พอ' };
  return { cost: P.cost[L] };
}
// buy a buff: extends from now (or from the current end if still on). → { cost, until } or { err }
function canBuff(g, k, t) {
  const B = GB.buffs[k]; if (!B) return { err: 'ไม่มีบัฟนี้' };
  if (g.bank < B.cost) return { err: 'เงินคลังไม่พอ' };
  const until = Math.max(t, (g.buff && g.buff[k]) || 0) + GB.buffH[lv(g, 'yard')] * 3600e3;
  if (until - t > 72 * 3600e3) return { err: 'บัฟนี้ยังเหลืออีกนาน ซื้อเพิ่มได้ไม่เกิน 3 วัน' };
  return { cost: B.cost, until };
}
// put n of item id into the box: → { n } (how many fit) or { err }
function canPut(g, id, n, have) {
  n = Math.min(Math.floor(n) || 0, have); if (n <= 0) return { err: 'ไม่มีของชิ้นนี้' };
  const st = g.store || {};
  if (!st[id] && Object.keys(st).length >= boxCap(g)) return { err: 'กล่องเต็มแล้ว (สร้างโกดังเพื่อจุเพิ่ม)' };
  n = Math.min(n, GB.stack - (st[id] || 0)); if (n <= 0) return { err: 'ของชิ้นนี้ในกล่องเต็มแล้ว' };
  return { n };
}
module.exports = { GB, lv, buffMul, boxCap, canBuild, canBuff, canPut };
