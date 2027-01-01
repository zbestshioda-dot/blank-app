'use strict';
// 🗓️ every contest of this week on one page (1 Jan, user ask): who leads, where you stand. It only reads what the contests keep themselves (chef.js, photo.js, homes.js, dungeon.js, marry.js, cab.js, townweek.js), nothing is paid or saved here. Test weekranks.test.js
// a row = [login, name, how much, second login of a couple]. W = { wk: this week's key, story: town.week.cur, cab: town.week.cab }
const key = a => String(a.login).toLowerCase(), of = (k, n) => (A, wk) => A.filter(a => a[k]?.w === wk && a[k][n] > 0).map(a => [key(a), a.name, a[k][n]]);
const KINDS = {
  town: (A, wk, W) => Object.entries(W.story?.by || {}).map(([l, x]) => [l, x[1], x[0]]),
  home: of('hl', 'n'), chef: of('kst', 's'), photo: of('phst', 's'), cave: of('dgw', 'f'),
  love(A, wk) { const seen = new Set(), out = []; for (const a of A) { const s = a.spouse; if (!s || s.wl?.w !== wk || !(s.wl.n > 0) || seen.has(key(a))) continue; seen.add(s.login); out.push([key(a), `${a.name} 💞 ${s.name}`, s.wl.n, s.login]); } return out; },
  cab: (A, wk, W) => Object.entries(W.cab?.b || {}).map(([l, x]) => [l, x[1], x[0]]),
};
// → { kind: every row, best first }. ok(login) = false: an admin, somebody banned
function all(A, W, ok = () => true) { return Object.fromEntries(Object.entries(KINDS).map(([k, f]) => [k, f(A, W.wk, W).filter(r => r[2] > 0 && ok(r[0])).sort((x, y) => y[2] - x[2])])); }
// what one player gets: [[kind, [[name, how much, face] × 3], [my place, how much] or 0]], face only of the first
const view = (R, login, face = () => 0) => Object.entries(R).map(([k, L]) => { const i = L.findIndex(r => r[0] === login || r[3] === login); return [k, L.slice(0, 3).map((r, j) => [r[1], r[2], j ? 0 : face(r[0])]), i < 0 ? 0 : [i + 1, L[i][2]]]; });
module.exports = { KINDS, all, view };
