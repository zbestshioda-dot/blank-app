'use strict';
// 🏡 home upgrades: everyone starts in the log cabin (level 1); each level up costs more and changes how the house looks.
// LV = D.HOME_LV ([{ spr, name, price }], price = cost to reach that level). Pure so homeup.test.js can run it.
const lvOf = (a, LV) => Math.max(1, Math.min(LV.length, Math.floor(a?.hown?.lv) || 1));
// next level for this home -> { lv, price, name } or null at the top
function next(a, LV) { const lv = lvOf(a, LV); return lv < LV.length ? { lv: lv + 1, price: LV[lv].price, name: LV[lv].name } : null; }
// apply a paid upgrade (call after the money is taken): paid grows so selling back still gives part of it
function apply(a, LV) { const n = next(a, LV); if (!n || !a.hown) return null; a.hown = { ...a.hown, lv: n.lv, paid: (a.hown.paid || 0) + n.price }; return n; }
module.exports = { lvOf, next, apply };
