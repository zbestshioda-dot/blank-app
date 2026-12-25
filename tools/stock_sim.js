'use strict';
// node tools/stock_sim.js [--runs 24] [--days 21] : how much a clever player makes a day with company cards, on the real price code (server/stocks.js), town events included.
// Simple rules that only use what a player can see; fee, stepped tax and the 150,000 LC limit per company as in the game. Prints LC a day: average, worst, best, runs that lost money.
const D = require('../server/data'), SK = require('../server/stocks'), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : +process.argv[i + 1]; };
const DAY = 2880, CAP = 150000, S = D.STOCK;
const RULES = {   // [name, looks every n candles, buy when, sell when]; p price, b the middle price, m average of the last two days
  base2h: [240, (p, b) => p < b * .95, (p, b) => p > b], mean2h: [240, (p, b, m) => p < m * .95, (p, b, m) => p > m], daily: [DAY, (p, b) => p < b * .95, (p, b) => p > b],
  trend2h: [240, (p, b, m) => p > m * 1.03, (p, b, m) => p < m], blind: [DAY, () => true, () => true],
};
function run(days, cap, rnd = Math.random) {
  const mkt = D.STOCKS.map(s => ({ ...s, lp: Math.log(s.base), hist: [] })), P = mkt.map(() => []), ids = D.EVENTS.map(e => e.id), N = days * DAY; let next = 5;
  for (let i = 1; i <= N; i++) { SK.candle4(mkt, 3, rnd); if (i >= next) { SK.jump(mkt, ids[Math.floor(rnd() * ids.length)], ids); next = i + 9 + Math.floor(rnd() * 5); } if (i % 240 === 0) mkt.forEach((s, j) => P[j].push(s.hist.at(-1)[3])); }
  const out = {};
  for (const [name, [every, buy, sell]] of Object.entries(RULES)) {
    const a = {}, H = P.map(() => null); let net = 0;
    const close = (j, p, d) => { const h = H[j], x = SK.sellPay(p, h[0], h, S, SK.today(a, d)); SK.note(a, d, x.gain); net += x.get - h[2]; H[j] = null; };
    for (let k = 24; k < P[0].length; k += every / 240) P.forEach((L, j) => { const p = L[k], m = L.slice(k - 24, k).reduce((x, y) => x + y, 0) / 24, b = mkt[j].base; if (H[j]) { if (sell(p, b, m)) close(j, p, Math.floor(k / 12)); } else if (buy(p, b, m)) { const q = Math.floor(cap / p), c = SK.buyCost(p, q, S).total; H[j] = [q, p, c]; } });
    H.forEach((h, j) => h && close(j, P[j].at(-1), 1e9)); out[name] = net / (days - 2);
  }
  out.end = mkt.map((s, j) => P[j].at(-1) / s.base);
  return out;
}
function sim(runs, days, cap = CAP, rnd) { const R = Array.from({ length: runs }, () => run(days, cap, rnd)); return Object.fromEntries(Object.keys(RULES).map(k => { const L = R.map(r => r[k]).sort((x, y) => x - y); return [k, { avg: Math.round(L.reduce((x, y) => x + y, 0) / runs), low: Math.round(L[0]), high: Math.round(L.at(-1)), lost: L.filter(x => x < 0).length }]; }).concat([['end', D.STOCKS.map((s, j) => [s.id, +(R.reduce((t, r) => t + r.end[j], 0) / runs).toFixed(2)])]])); }
if (require.main === module) for (const cap of [CAP, 10000]) { console.log('money in each company', cap); const r = sim(arg('runs', 24), arg('days', 21), cap), { end, ...T } = r; console.table(T); console.log('price at the end / middle price:', end.map(x => x.join(' ')).join(' · ')); }
module.exports = { sim };
