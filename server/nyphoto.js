'use strict';
// 📸 the group picture of New Year's night (29 Dec, docs/design/newyear.md): whoever stands by the fountain during the first minute of the year is in it, as they looked then. Plain rules, town_nyphoto.js is the glue.
// town.neigh.snaps = [{ y: 2027, t: first look, done, L: [[login, name, face]] }], the last five years
const MIN = 6e4, SHOOT = MIN, CALL = 45e3, MAX = 60, YEARS = 5, NEAR = 14, SHOW = 3 * 864e5;
// S = fest.js show(): { mid, year } around midnight, else null. A look every few seconds: { call: 1 } once = "stand still", { snap } once = the picture is taken
function look(L, S, t, here) {
  if (!S || t < S.mid) return null; let P = L.find(x => x.y === S.year); if (P?.done) return null; if (!P) L.push(P = { y: S.year, t, done: 0, L: [] });
  const r = {}, age = t - P.t; for (const x of here) { const old = P.L.find(q => q[0] === x[0]); if (old) old.splice(0, 3, ...x); else if (P.L.length < MAX) P.L.push(x); }
  if (age >= CALL && !P.c) { P.c = 1; r.call = 1; }
  if (age >= SHOOT) { delete P.c; P.done = t; if (P.L.length) r.snap = P; else L.splice(L.indexOf(P), 1); L.splice(0, Math.max(0, L.length - YEARS)); }
  return r;
}
const last = L => L.findLast(x => x.done), fresh = (L, t) => { const P = last(L); return P && t - P.done < SHOW ? P.y : 0; };
module.exports = { MAX, YEARS, NEAR, SHOW, look, last, fresh };
