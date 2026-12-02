'use strict';
// 📦 home storage box: move items between the bag (a.inv) and the box (a.box). Pure, so box.test.js can run it.
const CAP = 500;   // pieces in the box, all kinds together
const used = a => Object.values(a.box || {}).reduce((s, q) => s + q, 0);
const mv = (from, to, id, n) => { from[id] -= n; if (from[id] <= 0) delete from[id]; to[id] = (to[id] || 0) + n; };

function move(a, dir, id, n, D) {
  const it = D.ITEMS[id]; if (!it || it.kind === 'gear') return { ok: false, msg: 'ของนี้เก็บใส่กล่องไม่ได้' };
  a.box = a.box || {};
  const put = dir === 'put', src = put ? a.inv : a.box, have = src[id] || 0;
  n = Math.min(have, Math.max(1, Math.floor(+n) || 1));
  if (!have) return { ok: false, msg: put ? 'ไม่มีของนี้ในกระเป๋า' : 'ไม่มีของนี้ในกล่อง' };
  if (put) { n = Math.min(n, CAP - used(a)); if (n <= 0) return { ok: false, msg: `กล่องเต็มแล้ว (${CAP} ชิ้น)` }; }
  mv(src, put ? a.box : a.inv, id, n);
  return { ok: true, n, msg: `${put ? '📦 เก็บ' : '🎒 หยิบ'} ${it.icon}${it.name} x${n} ${put ? 'ใส่กล่อง' : 'ออกจากกล่อง'}แล้ว (กล่อง ${used(a)}/${CAP})` };
}

module.exports = { move, used, CAP };
