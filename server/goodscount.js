'use strict';
// 📦 what the town's people have in hand, for God → 📊 วัดผล → ของในเมือง: how much wood, cloth, shell, food… there is before a building asks for it
// (docs/design/build_goods.md, next_plan.md 3). Sums only: no name, no login ever goes in here. Test: server/goodscount.test.js
// Bag + unsold goods on the central market + goods on an open stall (they come back to the bag when it closes).
const D = require('./data');
const GIVE = 40;   // pieces of a kind one person may hand in a day (build_goods.md)
const kind = k => id => D.ITEMS[id]?.kind === k, one = x => id => id === x;
// [key, name, what counts, how many the building wants, which building]
const ROWS = [
  ['wood', 'ไม้', one('wood'), 800, 1], ['cloth', 'ผ้า', one('cloth'), 400, 1], ['shell', 'เปลือกหอยมุก', one('shell'), 200, 1], ['meal', 'อาหารปรุงเอง', kind('meal'), 100, 1],
  ['crop', 'ผักผลไม้และของฟาร์ม', kind('crop'), 1500, 2], ['fish', 'ปลา', kind('fish'), 500, 2], ['in_cu', 'ทองแดงถลุง', one('in_cu'), 60, 2],
  ['in_ag', 'เงินถลุง', one('in_ag'), 40, 3], ['crystal', 'เศษคริสตัล', one('crystal'), 100, 3],
  ['or_cu', 'เศษแร่ทองแดง', one('or_cu'), 0, 0], ['or_ag', 'เศษแร่เงิน', one('or_ag'), 0, 0], ['snack', 'อาหารจากร้าน', id => D.ITEMS[id]?.kind === 'goods' && !!D.ITEMS[id].eat, 0, 0],
];
const OF = {}; for (const id of Object.keys(D.ITEMS)) { const L = ROWS.filter(r => r[2](id)).map(r => r[0]); if (L.length) OF[id] = L; }
// what one person has: { row key: pieces }
function has(a, stall) {
  const o = {}, add = (id, q) => { q = Math.floor(+q); if (q > 0 && Object.hasOwn(OF, id)) for (const k of OF[id]) o[k] = (o[k] || 0) + q; };
  for (const [id, q] of Object.entries(a.inv || {})) add(id, q);
  for (const x of [...(a.listings || []), ...(stall?.items || [])]) if (x) add(x.item, x.qty);
  return o;
}
// everybody together, once a day into the town's money book (ecostat.js): { row key: pieces }
const stock = (people, stallOf) => { const o = {}; for (const a of people) for (const [k, q] of Object.entries(has(a, stallOf(a)))) o[k] = (o[k] || 0) + q; return o; };
// people = every player, on(a) = played in the last 7 days, log = { day: { st } }
function view(people, on, stallOf, log) {
  const R = Object.fromEntries(ROWS.map(([k, name, , want, b]) => [k, { k, name, want, b, all: 0, act: 0, n: 0, top: 0, cap: 0 }])); let wN = 0;
  for (const a of people) { const w = on(a); if (w) wN++; for (const [k, q] of Object.entries(has(a, stallOf(a)))) { const r = R[k]; r.all += q; if (w) { r.act += q; r.n++; r.top = Math.max(r.top, q); r.cap += Math.min(GIVE, q); } } }
  const days = Object.keys(log).sort().filter(d => log[d].st).slice(-8);
  return { wN, give: GIVE, days, rows: ROWS.map(([k]) => ({ ...R[k], d: days.map(x => log[x].st[k] || 0) })) };
}
module.exports = { GIVE, ROWS, has, stock, view };
