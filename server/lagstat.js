'use strict';
// 🐌 who plays smoothly and who does not (owner, 2 Jan): the rules. A page that has been played for 3 minutes sends how it went (public/lagmeter.js); here it is checked and
// added up per day. Sums only: no name, no login, no exact phone ever goes in. What runs in town: server/town_lag.js, shown in God → 📊 วัดผล → ความลื่น. Test: server/lagstat.test.js
const KEEP = 14, DEV = ['and', 'ios', 'pc'], R_BAD = 450, MAXP = 60, MAXB = 400;   // R_BAD: the answer of the server takes this long (ms) = slow line
const num = (v, lo, hi) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo; };
// f = pictures a second while moving, s = % of them late (over 55 ms), z = stops over 0.3 s, r = ms to the server and back (0 = never answered), d = kind of device, w = a weak one, e = the game had already made itself lighter
const clean = m => ({ f: num(m.f, 1, 240), s: num(m.s, 0, 100), z: num(m.z, 0, 99), r: num(m.r, 0, 20000), d: DEV.includes(m.d) ? m.d : 'pc', w: m.w ? 1 : 0, e: m.e ? 1 : 0 });
const dev = q => q.f < 24 || q.s > 15 || q.z > 4, net = q => q.r > R_BAD;
const row = (o, k) => Object.hasOwn(o, k) ? o[k] : (o[k] = [0, 0, 0, 0, 0, 0, 0]);   // times · slow device · slow line · sum of f · sum of r · how many r · slow although already lighter
const fresh = () => ({ t: [0, 0, 0, 0, 0, 0, 0], d: {}, p: {}, sv: [0, 0, 0], b: {} });   // sv: minutes watched · minutes the server stood still · the longest stop (ms) · b: where people bump into something, "x,y" → [bumps, reports]
function dayOf(log, day) { if (!log[day]) { log[day] = fresh(); for (const k of Object.keys(log)) if (+k <= day - KEEP) delete log[k]; } return log[day]; }
function add(log, day, m, place) {
  const q = clean(m), D = dayOf(log, day), b = dev(q), n = net(q), p = String(place || '?').slice(0, 30), L = [D.t, row(D.d, q.d + (q.w ? '-w' : ''))];
  if (Object.hasOwn(D.p, p) || Object.keys(D.p).length < MAXP) L.push(row(D.p, p));
  for (const r of L) { r[0]++; r[1] += b; r[2] += n; r[3] += Math.round(q.f); if (q.r) { r[4] += Math.round(q.r); r[5]++; } r[6] += b && q.e; }
  return q;
}
// 🧱 b = [[x, y, times], …]: the tiles this player was stopped at. ok(x, y) = a tile of a map, no home (town_lag.js)
function bumps(log, day, b, ok) {
  const B = dayOf(log, day).b ||= {}; if (!Array.isArray(b)) return;
  for (const q of b.slice(0, 8)) { const [x, y, n] = Array.isArray(q) ? q : []; if (!Number.isInteger(x) || !Number.isInteger(y) || !(n > 0) || !ok(x, y)) continue; const k = x + ',' + y; if (!B[k] && Object.keys(B).length >= MAXB) continue; const r = B[k] ||= [0, 0]; r[0] += Math.round(num(n, 1, 20)); r[1]++; }
}
function server(log, day, max) { const s = dayOf(log, day).sv; s[0]++; if (max > 250) s[1]++; s[2] = Math.max(s[2], Math.round(max)); }   // once a minute
// the last 7 days together + every day's share of slow times, for the chart (null = nothing measured that day)
function view(log, today, name, spot = k => k) {
  const T = fresh(), bump = {}, sum = (a, b) => b.forEach((v, i) => { a[i] += v; }), out = (k, r) => ({ k, n: r[0], dev: r[1], net: r[2], fps: r[0] ? Math.round(r[3] / r[0]) : 0, ms: r[5] ? Math.round(r[4] / r[5]) : 0, full: r[6] });
  for (const [k, D] of Object.entries(log)) if (+k > today - 7 && +k <= today) { sum(T.t, D.t); for (const x of ['d', 'p']) for (const [p, r] of Object.entries(D[x])) sum(row(T[x], x === 'p' ? name(p) : p), r); T.sv[0] += D.sv[0]; T.sv[1] += D.sv[1]; T.sv[2] = Math.max(T.sv[2], D.sv[2]); for (const [p, r] of Object.entries(D.b || {})) sum(bump[p] ||= [0, 0], r); }
  return { all: out('', T.t), dev: Object.entries(T.d).map(([k, r]) => out(k, r)).sort((a, b) => b.n - a.n), place: Object.entries(T.p).map(([k, r]) => out(k, r)).filter(r => r.dev && r.n > 2).sort((a, b) => b.dev - a.dev).slice(0, 8),
    bump: Object.entries(bump).filter(r => r[1][1] > 1).sort((a, b) => b[1][1] - a[1][1] || b[1][0] - a[1][0]).slice(0, 12).map(([p, r]) => ({ k: spot(p), n: r[0], w: r[1] })),
    sv: T.sv, day: Array.from({ length: KEEP }, (_, i) => { const r = log[today - KEEP + 1 + i]?.t; return r?.[0] ? [Math.round(r[1] / r[0] * 100), Math.round(r[2] / r[0] * 100)] : null; }) };
}
module.exports = { clean, add, bumps, server, view, dev, net, KEEP };
