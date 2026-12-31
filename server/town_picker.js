'use strict';
// 🧺 ป้าสอย the hired picker, and 🏠 the pets that live in the house (30 Dec, user asks; a part, how it is joined: server/cmd.js `join`).
// Rules of the picker = PICKER / pickable in farm.js, she herself = public/picker.js; the pets = public/homepets.js.
// a.pk = { t hired until, n pieces picked in this hire, s 1 = into the shipping box, c LC from the box }; a.hpet = ids of the pets at home, a.ypet = those of them that are out in the garden (31 Dec, user ask)
const D = require('./data'), FARM = require('./farm'), { HOME_PETS } = require('./homeup');
module.exports = town => {
const {
  cd, fbase, furnOf, markMe, money, now, pay, petBondLv, pickCell, send, sendRoster, toast,
} = town;
const save = a => { a.sd = true; town.dirty = true; town.wdAt = 0; markMe(a); };
const boxOut = a => a.fpos?.yship?.[0] === town.YARD_FL && furnOf(a).includes('yship');
function pickHire(a) {
  const t = now(); if (!furnOf(a).some(o => a.fpos?.[o]?.[0] === town.YARD_FL && D.FURNITURE[fbase(o)]?.field)) return toast(a, 'ต้องมีแปลงดินในสวนก่อน', '🌱', false);
  const old = a.pk?.t > t ? a.pk : null, to = FARM.hireMore(old?.t, t, FARM.PICKER.max); if (!to) return toast(a, `จ้างล่วงหน้าได้ไม่เกิน ${FARM.PICKER.max} วัน`, '🧺', false);
  if (!pay(a, FARM.PICKER.price)) return;
  a.pk = { t: to, n: old?.n || 0, s: a.pk?.s || 0, c: old?.c || 0 }; save(a);
  return toast(a, 'ป้าสอยมาแล้ว ผักโตเมื่อไรป้าเก็บให้เอง', '🧺');
}
function pickTo(a) {   // her basket goes to: the bag <-> the shipping box
  if (!a.pk) return; if (!a.pk.s && !boxOut(a)) return toast(a, 'วางกล่องส่งขายในสวนก่อน', '📦', false);
  a.pk.s = a.pk.s ? 0 : 1; save(a);
}
function pickTick(a, t) {   // every 3 s while you are in town, and once as you come in (all that got ripe while you were away)
  if (!a.pk || !(a.house >= 0) || t < (a._pkAt || 0)) return; a._pkAt = t + 3000;
  const L = FARM.pickable(a, t); if (!L.length) return; const ship = a.pk.s && boxOut(a), at = [];
  for (const k of L) { if (!D.FURNITURE[fbase(k)]?.field || !furnOf(a).includes(k)) continue; const r = pickCell(a, k, ship); a.pk.n += r.n; a.pk.c = (a.pk.c || 0) + r.paid; at.push(r.at); }
  if (!at.length) return; save(a); if (D.areaAt(a.x, a.y)?.id === D.YARDS[a.house].id) send(a, { t: 'hvst', c: at.slice(0, 24) });
}
// 🏠 pets at home: walk about on the ground floor, everybody who comes in sees them; the one that follows you is not there
const petsHome = h => (h.hpet || []).filter(id => id !== h.pet && D.PETS[id] && (h.pets || []).includes(id)).map(id => [id, petBondLv(h, id), h.pnames?.[id] || '', ...((h.ypet || []).includes(id) ? [1] : [])]);   // 4th = 1: in the garden
function petHome(a, m) {
  const id = String(m.id || ''); if (!(a.pets || []).includes(id) || !cd(a, 'pethome', 300)) return; if (!a.hown) return toast(a, 'ต้องมีบ้านของตัวเองก่อน', '🏡', false);
  const L = (a.hpet || []).filter(k => (a.pets || []).includes(k)), nm = a.pnames?.[id] || D.PETS[id].name;
  const out = (a.ypet || []).filter(k => k !== id && L.includes(k)), y = !!(m.on && m.y);
  if (!m.on) { a.hpet = L.filter(k => k !== id); a.ypet = out; save(a); return toast(a, `${nm}ไม่ได้เดินเล่นที่บ้านแล้ว`, '🐾', false); }
  if (!L.includes(id)) { if (L.length >= HOME_PETS) return toast(a, `เลี้ยงไว้ที่บ้านได้ ${HOME_PETS} ตัว รวมในสวนด้วย`, '🐾', false); L.push(id); }
  a.hpet = L; a.ypet = y ? [...out, id] : out; if (a.pet === id) { a.pet = ''; sendRoster(); } save(a);   // save-ok: it stays in a.pets, it only stops following
  return toast(a, y ? `${nm}ออกไปเดินเล่นในสวนแล้ว` : `${nm}เข้าไปอยู่ในบ้านแล้ว`, '🐾');
}

return {
  petHome, petsHome, pickHire, pickTick, pickTo,
};
};
