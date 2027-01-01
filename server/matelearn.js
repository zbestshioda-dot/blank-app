'use strict';
// 🧠 what real players do, learnt while they play (2 Jan, owner): rules only, the town's own players (town_mates.js) live by it.
// Sums only, never who: how often each thing is done, what comes after it, how long it lasts, where in town, which shops and jobs. Old habits fade (FADE), so they follow the town.
const ACTS = ['work', 'walk', 'fish', 'shop', 'sit', 'ride'], CELL = 8, FADE = .985, SPOTS = 120;   // FADE: an hour; half is forgotten after about two days of play
// before anything is learnt: [how likely, how long in seconds]. The owner wants them long at the job's counter, so work never falls under FLOOR
const PRIOR = { work: [30, 480], walk: [14, 15], fish: [6, 120], shop: [6, 40], sit: [3, 60], ride: [2, 60] }, LIM = { work: [240, 1200], walk: [3, 60], fish: [40, 420], shop: [10, 180], sit: [20, 240], ride: [30, 150] }, FLOOR = .45;
const fresh = () => ({ act: {}, next: {}, stay: {}, spot: {}, shop: {}, job: {} });
const add = (o, k, n = 1) => { o[k] = +((o[k] || 0) + n).toFixed(3); };
// one look at one player: s = { k: what they do, x, y (only out in town), shop, job }, was = what was seen of them last time (kept in memory only) → what to remember
function see(L, s, was, t) {
  if (!ACTS.includes(s.k)) return null;
  add(L.act, s.k); if (s.job) add(L.job, s.job, .05); if (s.shop) add(L.shop, s.shop);
  if (s.x !== undefined) add(L.spot, Math.floor(s.x / CELL) + ',' + Math.floor(s.y / CELL));
  if (was && was.k === s.k && t - was.seen < 90e3) return { ...was, seen: t };
  if (was && t - was.seen < 90e3) { add(L.next[was.k] ||= {}, s.k); const q = L.stay[was.k] ||= [0, 0]; q[0] += (t - was.t) / 1000; q[1]++; }
  return { k: s.k, t, seen: t };
}
function fade(L) {
  const f = o => { for (const k in o) { const v = o[k]; if (Array.isArray(v)) { v[0] = +(v[0] * FADE).toFixed(1); v[1] = +(v[1] * FADE).toFixed(3); } else if (typeof v === 'object') f(v); else if ((o[k] = +(v * FADE).toFixed(3)) < .05) delete o[k]; } };
  f(L); const S = Object.entries(L.spot); if (S.length > SPOTS) L.spot = Object.fromEntries(S.sort((a, b) => b[1] - a[1]).slice(0, SPOTS));
}
// a pick by weight; L = [[thing, weight]]
function draw(L, r = Math.random) { const sum = L.reduce((s, [, w]) => s + w, 0); let q = r() * sum; for (const [k, w] of L) if ((q -= w) < 0) return k; return L[L.length - 1]?.[0]; }
const sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
// what to do after `last`, out of `can`: what people do next counts more and more as it is seen more often (40 sightings = as much as the start values)
// mine(k) = how good it has been for this one so far (1 = as good as the rest)
function next(L, last, can, r = Math.random, mine = () => 1) {
  const N = L.next[last] || {}, n = sum(N), a = sum(L.act), P = ACTS.reduce((s, k) => s + PRIOR[k][0], 0), w = k => (PRIOR[k][0] / P * 40 + (N[k] || 0) + (a ? (L.act[k] || 0) / a * Math.min(40, a / 10) : 0)) / (40 + n + Math.min(40, a / 10));
  const W = can.map(k => [k, w(k) * mine(k)]), i = W.findIndex(x => x[0] === 'work'), all = W.reduce((s, x) => s + x[1], 0);
  if (i >= 0 && last !== 'work' && W[i][1] < all * FLOOR) W[i][1] = (all - W[i][1]) * FLOOR / (1 - FLOOR);
  return draw(W, r);
}
// how long they stay at it, in seconds
function secs(L, k, r = Math.random) { const q = L.stay[k] || [0, 0], m = (PRIOR[k][1] * 10 + q[0]) / (10 + q[1]), [lo, hi] = LIM[k]; return Math.max(lo, Math.min(hi, m * (.6 + r() * .9))); }
module.exports = { ACTS, CELL, fresh, see, fade, draw, next, secs };
