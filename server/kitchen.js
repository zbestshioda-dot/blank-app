'use strict';
// 🍳 cooking battle: carry each ingredient around the kitchen (pantry -> board / pan / pot / grill -> plate -> serve).
// Rules only: each call returns what happened; index.js toasts, sends and saves.
const OP_AT = { chop: 'board', fry: 'pan', boil: 'pot', grill: 'grill' };
const AT_NAME = { board: 'เขียง', pan: 'กระทะ', pot: 'หม้อ', grill: 'เตาย่าง' };
const OP_NAME = { chop: 'สับ', fry: 'ผัด', boil: 'ต้ม', grill: 'ย่าง' };
const no = (say, icon) => ({ say, icon, ok: false });
// tap a kitchen station. c = the order (a.cook), where = 'pantry'|'plate'|'board'|'pan'|'pot'|'grill'
// o = { t: now, item: id => D.ITEMS[id], has: ing => a spare in the bag, other: group => another fish that will do (server/anyfish.js), grillMax }
// returns { mark (save), fx (sound/anim), say/icon/ok (toast), use (take one ing from the bag), fail (order lost) }
function use(c, where, o) {
  const held = typeof c.hand === 'number' && c.hand >= 0 ? c.comps[c.hand] : null, I = o.item;
  const nextOp = cp => cp.ops[cp.k];
  if (where === 'pantry') {
    if (held && held.k === 0 && !held.ready) { held.at = 'pantry'; c.hand = -1; return { mark: 1 }; }       // put it back
    if (held || c.hand === 'plate') return no('มือเต็มแล้ว วางของในมือก่อน', '✋');
    const i = c.comps.findIndex(cp => cp.at === 'pantry'); if (i < 0) return no('หยิบวัตถุดิบครบแล้ว', 'ℹ️');
    c.hand = i; c.comps[i].at = 'hand'; return { mark: 1, fx: 'pick' };
  }
  if (where === 'plate') {
    if (held) {
      if (held.k < held.ops.length) return no(`${I(held.ing).name}ยังไม่พร้อม ต้อง${OP_NAME[nextOp(held)]}ก่อน`, '⚠️');
      held.at = 'plate'; c.hand = -1;
      if (c.comps.every(cp => cp.at === 'plate')) { c.plated = true; return { mark: 1, fx: 'plated', say: `จัดจาน ${I(c.rid).icon}${I(c.rid).name} เสร็จ! ยกไปเสิร์ฟที่เคาน์เตอร์ด้านบน`, icon: '🍽️', ok: true }; }
      return { mark: 1, fx: 'drop' };
    }
    if (c.plated && c.hand === -1) { c.hand = 'plate'; return { mark: 1, fx: 'pick' }; }
    return no(c.plated ? 'มือเต็มแล้ว' : 'เอาวัตถุดิบที่ทำเสร็จแล้วมาวางจัดจาน', 'ℹ️');
  }
  // board / pan / pot / grill
  const here = c.comps.map((cp, i) => [cp, i]).filter(([cp]) => cp.at === where);
  if (held) {
    if (OP_AT[nextOp(held)] !== where) return no(held.k >= held.ops.length ? `${I(held.ing).name}พร้อมแล้ว เอาไปวางที่ 🍽️ โต๊ะจัดจาน` : `${I(held.ing).name}ต้องไปที่${AT_NAME[OP_AT[nextOp(held)]]}`, '⚠️');
    if ((where === 'board' || where === 'pan') && here.length) return no(`${AT_NAME[where]}ไม่ว่าง`, '✋');
    if (where === 'grill' && here.length >= o.grillMax) return no('เตาย่างเต็มแล้ว', '✋');
    held.at = where; held.t = o.t; held.prog = 0; held.ready = false; held.burnt = false; c.hand = -1;
    return { mark: 1, fx: where };
  }
  if (c.hand === 'plate') return no('ถือจานอยู่ เอาไปเสิร์ฟที่เคาน์เตอร์', '🍽️');
  if (!here.length) return no(`${AT_NAME[where]}ว่างอยู่`, 'ℹ️');
  const [cp, i] = here.find(([x]) => x.ready || x.burnt) || here[0], bad = where === 'grill' ? 'ไหม้' : 'เละ';
  if (cp.burnt) {                                       // ruined: throw it out and start that ingredient again (if you still have one)
    const was = I(cp.ing).name; if (!o.has(cp.ing) && cp.any && o.other?.(cp.any)) cp.ing = o.other(cp.any);
    if (!o.has(cp.ing)) return { fail: 1, mark: 1, fx: 'fail', ...no(`💀 ${I(cp.ing).name}${bad} และไม่มีวัตถุดิบสำรอง ออเดอร์ล้มเหลว!`, '🍳') };
    Object.assign(cp, { k: 0, at: 'pantry', t: 0, prog: 0, ready: false, burnt: false });
    return { use: cp.ing, mark: 1, ...no(`🗑️ ทิ้ง${was}ที่${bad} ใช้วัตถุดิบสำรองจากกระเป๋าเริ่มใหม่ (หยิบที่ตู้วัตถุดิบ)`, '🍳') };
  }
  if (!cp.ready) return no(where === 'board' || where === 'pan' ? `ยืนอยู่ตรงนี้เพื่อ${where === 'board' ? 'สับ' : 'ผัด'}ให้เสร็จก่อน` : `${I(cp.ing).name}ยังไม่สุก รออีกนิด`, '⏳');
  cp.k++; cp.ready = false; cp.at = 'hand'; c.hand = i; return { mark: 1, fx: 'pick' };
}
// time passes (dt s) at t ms: chopping / stir-frying only while standing there (near(at) = close to that station);
// boiling / grilling on their own, burnt if left too long. COOK = D.COOK.
// returns { changed, live (someone is chopping/frying), ev: [{ fx: 'ready' } | { fx: 'burnt', ing, at }] }
function tick(c, t, dt, near, COOK) {
  let live = false, changed = false; const ev = [];
  for (const cp of c.comps) {
    const op = cp.ops[cp.k];
    if ((cp.at === 'board' || cp.at === 'pan') && !cp.ready && near(cp.at)) {
      cp.prog += dt; live = true; if (cp.prog >= COOK[op]) { cp.ready = true; changed = true; ev.push({ fx: 'ready' }); }
    }
    if ((cp.at === 'pot' || cp.at === 'grill') && !cp.burnt) {
      const el = (t - cp.t) / 1000;
      if (!cp.ready && el >= COOK[op]) { cp.ready = true; changed = true; ev.push({ fx: 'ready' }); }
      if (el >= COOK[op] + COOK.window[op]) { cp.burnt = true; cp.ready = false; c.bad = 1; changed = true; ev.push({ fx: 'burnt', ing: cp.ing, at: cp.at }); }
    }
  }
  return { changed, live, ev };
}
module.exports = { OP_AT, AT_NAME, use, tick };
