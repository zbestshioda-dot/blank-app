'use strict';
// 🍲 shabu pot at home: the owner sets a pot (broth costs COST), everyone in the house drops in one
// ingredient (crop / fish / meal), then each one who put something in eats once: more friends = more energy.
const COST = 300, POT_MS = 10 * 60e3, CD_MS = 20 * 60e3, CAP_MS = 30 * 60e3, KINDS = new Set(['crop', 'fish', 'meal']);
// eating raises the energy ceiling for CAP_MS (user-set 17 Dec: a cap boost, not a refill): 1 cook +10 · 2 → +15 · 3 → +20 … 5+ → +30
const gainOf = n => 10 + 5 * Math.min(Math.max(n, 1) - 1, 4);
const capOf = (a, t) => a.sbT > t ? a.sbC || 0 : 0;
// a bigger boost wins; any boost restarts the 30 minutes
function boost(a, gain, t) { a.sbC = Math.max(gain, capOf(a, t)); a.sbT = t + CAP_MS; return a.sbC; }
const live = (pot, t) => !!pot && t < pot.until;
// pots: Map house -> pot · owner: is a the owner of house h · t: now
function start(pots, h, a, owner, t) {
  if (!owner) return { err: 'เฉพาะเจ้าของบ้านที่ตั้งหม้อได้' };
  const p = pots.get(h);
  if (live(p, t)) return { err: 'หม้อกำลังเดือดอยู่แล้ว ใส่วัตถุดิบได้เลย' };
  if (p && t < p.until + CD_MS) return { err: `เพิ่งล้างหม้อ รออีก ${Math.ceil((p.until + CD_MS - t) / 60e3)} นาที` };
  if ((a.money || 0) < COST) return { err: `ค่าน้ำซุป ${COST} LC เงินไม่พอ` };
  const pot = { h, by: a.name, until: t + POT_MS, add: {}, ate: [] };
  pots.set(h, pot); return { pot, cost: COST };
}
// item: the item def being added (or undefined), has: how many a holds
function add(pot, a, id, item, has, t) {
  if (!live(pot, t)) return { err: 'ยังไม่มีหม้อเดือดในบ้านนี้' };
  if (pot.add[a.name]) return { err: 'คุณใส่วัตถุดิบไปแล้ว รอกินได้เลย' };
  if (!item || !KINDS.has(item.kind)) return { err: 'ใส่ได้แค่ผัก ปลา หรืออาหาร' };
  if (!(has > 0)) return { err: 'ไม่มีของชิ้นนี้ในกระเป๋า' };
  pot.add[a.name] = id; return { ok: 1 };
}
function eat(pot, a, t) {
  if (!live(pot, t)) return { err: 'ยังไม่มีหม้อเดือดในบ้านนี้' };
  if (!pot.add[a.name]) return { err: 'ใส่วัตถุดิบลงหม้อก่อนนะ แล้วค่อยกิน' };
  if (pot.ate.includes(a.name)) return { err: 'คุณกินไปแล้ว อิ่มแปล้!' };
  pot.ate.push(a.name); const n = Object.keys(pot.add).length;
  return { gain: gainOf(n), n };
}
module.exports = { COST, POT_MS, CD_MS, CAP_MS, gainOf, capOf, boost, live, start, add, eat };
