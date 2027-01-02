'use strict';
// 📋 three missions of the job lie on its giver's desk, the player takes one (25 Dec; it was one at random). They stay until one is taken or given up.
const N = 3;
// list = the job's missions, recent = the ones done lately (left out while enough others remain) -> indexes
function offers(list, recent = [], rnd = Math.random) {
  const all = list.map((_, i) => i), fresh = all.filter(i => !recent.includes(i)), L = fresh.length >= N ? fresh : all, out = [];
  while (out.length < Math.min(N, L.length)) { const kind = i => list[i][3][0][0], left = L.filter(i => !out.includes(i)), other = left.filter(i => !out.some(o => kind(o) === kind(i))), P = other.length ? other : left; out.push(P[Math.floor(rnd() * P.length)]); }   // three that begin differently, when there are
  return out;
}
// 🌱 the sign's very first job (the goal 'work1' of nextgoal.js): the mission's own first two steps, close by, no warm-up
const first = a => a.nx?.g === 'work1';
const short = raw => raw.filter(s => !s.warm).slice(0, 2).map(s => s.map((v, i) => i === 1 && v === 'far' ? 'near' : v));
const view = (list, L, one) => L.map(i => ({ i, t: list[i][0], icon: list[i][1], s: list[i][2], k: [...new Set((one ? short(list[i][3]) : list[i][3]).map(x => x[0]))] }));
// ⏭️ a job just finished: the next one can be taken from where you stand for ON ms, no walk back to the desk (user-set 28 Dec: players said missions took too long). Only ordinary missions of your own job; the exam and the job's story stay at the desk
const ON = 180000;
const onward = (a, car, t, mode) => !mode && !!car && car === a.career && (a.misOn || 0) > t;
module.exports = { N, ON, offers, onward, view, first, short };
