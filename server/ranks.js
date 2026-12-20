'use strict';
// 🏆 town ranks: rich list, fish records, top 3 per career (split out of index.js 17 Dec)
// rows = [{ name, av, c, w, lv, x, on, ti, g:{n,i,col}|null }] built by index.js from accounts (admins already left out)
const pick = ({ name, av, c, w, lv, on, ti, g, fr, fk }) => ({ name, av, c, w, lv, on, ti, g, fr, fk });
const rich = (rows, n = 10) => rows.slice().sort((p, q) => q.w - p.w).slice(0, n).map(pick);
// 🎣 fish: town records held (fr), then heaviest fish ever (fk kg); players who never caught a fish are left out
const fish = (rows, n = 10) => rows.filter(r => r.fk > 0).sort((p, q) => q.fr - p.fr || q.fk - p.fk).slice(0, n).map(pick);
function careers(rows, ok, n = 3) {
  const by = {};
  for (const r of rows) if (r.c && r.c !== 'none' && ok(r.c)) (by[r.c] ||= []).push(r);
  return Object.fromEntries(Object.entries(by).map(([c, L]) => [c, L.sort((p, q) => q.lv - p.lv || q.x - p.x).slice(0, n).map(({ name, lv, on, av, g }) => ({ name, lv, on: on ? 1 : 0, av, g }))]));
}
// Freeze only public leaderboard fields, including a copy of the equipped look.
function statues(previous, day, board) {
  if (previous?.day === day && previous.top?.length) return previous;
  return { day, top: board.slice(0, 3).map(({ name, w, ch }) =>
    ({ name, w, ch: { g: ch.g, of: ch.of, lk: { ...ch.lk } } })) };
}
module.exports = { statues, rich, fish, careers };
