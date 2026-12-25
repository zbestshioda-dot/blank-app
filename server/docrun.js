'use strict';
// 📄 the office messenger's envelopes: three lie on the desk, one is taken: near, 🔴 urgent (a clock runs: in time = 25% more, late = the normal fee), far.
// Plain rules; server/index.js does the toasts, sends and saving, the fee by distance is docFee in workpay.js, the stars on the way are chase.js.
const RUSH = .25;
// seconds an urgent one may take: a walk (3 tiles a second, a third longer than the straight line) and some air
const limit = d => Math.round(d / 3 * 1.35 + 20);
// three different doors: { k: 'near' | 'rush' | 'far', dest, d }; `last` = where the last one went
function offers(dests, from, last, rnd = Math.random) {
  const L = dests.filter(s => s.id !== last).map(s => ({ dest: s.id, d: Math.hypot(s.x - from.x, s.y - from.y), r: rnd() })).sort((a, b) => a.r - b.r).slice(0, 3).sort((a, b) => a.d - b.d);
  return L.map((o, i) => ({ k: ['near', 'rush', 'far'][i], dest: o.dest, d: o.d }));
}
// what an urgent one brings on top, by the seconds it took
const rush = (j, secs) => j.lim && secs <= j.lim ? RUSH : 0;
module.exports = { RUSH, limit, offers, rush };
