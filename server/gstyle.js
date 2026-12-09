'use strict';
// 🎨 gang HQ floor + wallpaper: the same styles as house interiors (data.js HOME_FLOORS / HOME_WALLS),
// bought once with the gang bank at MUL x the house price (boss only), switched any time by the boss or a vice.
// Stored on the gang: g.gfl / g.gwl = owned ids, g.gst = [floor, wall] in use (unset = the HQ's own look).
const MUL = 2;
// defs = { floors, walls } · m = { w: 'fl' | 'wl', id } → { err } or { paid, name }
function style(g, m, role, defs) {
  const fl = m.w === 'fl', D = fl ? defs.floors : defs.walls, id = String(m.id || ''), d = Object.hasOwn(D, id) && D[id];
  if (!d) return { err: 'ไม่มีลายนี้' };
  if (role !== 'boss' && role !== 'vice') return { err: 'เฉพาะหัวหน้า/รองหัวหน้า' };
  const key = fl ? 'gfl' : 'gwl', own = g[key] = Array.isArray(g[key]) ? g[key] : [], p = (d.price || 0) * MUL;
  let paid = 0;
  if (p && !own.includes(id)) {
    if (role !== 'boss') return { err: 'ลายใหม่ หัวหน้าเป็นคนซื้อ' };
    if ((g.bank || 0) < p) return { err: `เงินคลังไม่พอ (ต้องใช้ ${p.toLocaleString()} LC)` };
    g.bank -= p; own.push(id); paid = p;
  }
  g.gst = Array.isArray(g.gst) ? g.gst : [null, null]; g.gst[fl ? 0 : 1] = id;
  return { paid, name: d.name };
}
module.exports = { MUL, style };
