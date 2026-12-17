'use strict';
// 🏆 town ranks: rich list, job level list, top 3 per career (split out of index.js 17 Dec)
// rows = [{ name, av, c, w, lv, x, on, ti, g:{n,i,col}|null }] built by index.js from accounts (admins already left out)
const pick = ({ name, av, c, w, lv, on, ti, g }) => ({ name, av, c, w, lv, on, ti, g });
const rich = (rows, n = 10) => rows.slice().sort((p, q) => q.w - p.w).slice(0, n).map(pick);
const level = (rows, n = 10) => rows.filter(r => r.c && r.c !== 'none').sort((p, q) => q.lv - p.lv || q.x - p.x).slice(0, n).map(pick);
function careers(rows, ok, n = 3) {
  const by = {};
  for (const r of rows) if (r.c && r.c !== 'none' && ok(r.c)) (by[r.c] ||= []).push(r);
  return Object.fromEntries(Object.entries(by).map(([c, L]) => [c, L.sort((p, q) => q.lv - p.lv || q.x - p.x).slice(0, n).map(({ name, lv, on, av, g }) => ({ name, lv, on: on ? 1 : 0, av, g }))]));
}
module.exports = { rich, level, careers };
