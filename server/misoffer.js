'use strict';
// 📋 three missions of the job lie on its giver's desk, the player takes one (25 Dec; it was one at random). They stay until one is taken or given up.
const N = 3;
// list = the job's missions, recent = the ones done lately (left out while enough others remain) -> indexes
function offers(list, recent = [], rnd = Math.random) {
  const all = list.map((_, i) => i), fresh = all.filter(i => !recent.includes(i)), L = fresh.length >= N ? fresh : all, out = [];
  while (out.length < Math.min(N, L.length)) { const kind = i => list[i][3][0][0], left = L.filter(i => !out.includes(i)), other = left.filter(i => !out.some(o => kind(o) === kind(i))), P = other.length ? other : left; out.push(P[Math.floor(rnd() * P.length)]); }   // three that begin differently, when there are
  return out;
}
const view = (list, L) => L.map(i => ({ i, t: list[i][0], icon: list[i][1], s: list[i][2], k: [...new Set(list[i][3].map(x => x[0]))] }));
module.exports = { N, offers, view };
