'use strict';
// 🗺️ gang districts: the town is cut into 6 districts. A gang member earns influence for the gang in the district
// they are in (money earned there + 1 a minute just being there, max DS.cap a day each). Every night at 22:00 Thai time
// the gang with the most influence (at least DS.min) holds each district, max 2 districts a gang; then influence halves.
// The holder's members get +5% job pay there, and the place sign says it's their turf.
const DS = {
  // at: { map: [[x0, y0, x1, y1], …] or 1 = the whole map }. Borders follow the streets and cut no building (district.test.js).
  // Drawn again 23 Dec for the town as it was laid out on 21 Dec (townplan.js); the ids stay, so holders and influence do too
  list: [
    { id: 'bank', n: 'ถนนธนาคาร', at: { town: [[0, 0, 97, 20]] } },
    { id: 'square', n: 'น้ำพุ', at: { town: [[0, 20, 58, 37]] } },
    { id: 'market', n: 'ตลาด', at: { town: [[58, 20, 97, 37]] } },
    { id: 'lake', n: 'ริมน้ำ', at: { town: [[0, 37, 52, 80], [97, 0, 110, 125]] } },   // the lake and the whole beach
    { id: 'fun', n: 'สวนสนุก', at: { town: [[0, 80, 97, 125]] } },
    { id: 'temple', n: 'วัด', at: { town: [[52, 37, 97, 80]], temple: 1 } },   // the pond park (user-set 25 Dec), the temple front + ranch in town, and the temple itself
  ],
  start: Date.parse('2026-12-07T22:00:00+07:00'),   // influence counts from here; the first night is 24 h later
  hour: 22, cap: 200, min: 30, max: 2, perLC: 50, pay: .05,
};
const TH = 7 * 3600e3;
const inR = (r, x, y) => x >= r[0] && x < r[2] && y >= r[1] && y < r[3];
// district id at (area, x, y), or null
const at = (area, x, y) => DS.list.find(d => d.at[area] === 1 || d.at[area]?.some(r => inR(r, x, y)))?.id || null;
// the borders until 23 Dec: a gang HQ put down back then keeps the district it was built in, wherever the new borders run
const OLD = { bank: [0, 0, 110, 20], square: [0, 20, 52, 40], market: [52, 20, 110, 40], lake: [0, 40, 110, 90], fun: [0, 90, 110, 125] };
const oldAt = (area, x, y) => area === 'town' ? Object.keys(OLD).find(k => inR(OLD[k], x, y)) || null : at(area, x, y);
// date key of the last 22:00 (Thai) at or before t
const nightKey = t => new Date(t + TH - DS.hour * 3600e3).toISOString().slice(0, 10);
const fresh = () => ({ pts: {}, hold: {}, last: '' });
// how many of n points a member may still add today (pp = their { d, n } counter, updated)
function take(pp, day, n) {
  if (pp.d !== day) { pp.d = day; pp.n = 0; }
  const k = Math.max(0, Math.min(n, DS.cap - pp.n)); pp.n += k; return k;
}
function add(st, did, gid, n) { const p = st.pts[did] || (st.pts[did] = {}); p[gid] = (p[gid] || 0) + n; }
// the nightly result: new holders (alive(gid) = the gang still exists), then influence halves. Returns [{ did, from, to }] for changes
function judge(st, alive) {
  const cand = [];
  for (const d of DS.list) for (const [g, p] of Object.entries(st.pts[d.id] || {})) if (p >= DS.min && alive(g)) cand.push([d.id, g, p]);
  cand.sort((x, y) => y[2] - x[2]);
  const hold = {}, cnt = {};
  for (const [did, g] of cand) if (!hold[did] && (cnt[g] || 0) < DS.max) { hold[did] = g; cnt[g] = (cnt[g] || 0) + 1; }
  for (const d of DS.list) { const old = st.hold[d.id]; if (!hold[d.id] && old && alive(old) && (cnt[old] || 0) < DS.max) { hold[d.id] = old; cnt[old] = (cnt[old] || 0) + 1; } }   // nobody strong enough: the holder stays
  const ch = DS.list.filter(d => (st.hold[d.id] || null) !== (hold[d.id] || null)).map(d => ({ did: d.id, from: st.hold[d.id] || null, to: hold[d.id] || null }));
  st.hold = hold;
  for (const p of Object.values(st.pts)) for (const g of Object.keys(p)) { p[g] = Math.floor(p[g] / 2); if (!p[g]) delete p[g]; }
  return ch;
}
module.exports = { DS, at, oldAt, nightKey, fresh, take, add, judge };
