'use strict';
// 📈 stock market trade rules (pure): what a buy costs and what a sale pays. index.js does the paying and toasts.
// A sale's profit pays a tax that grows with the day's profit (STEPS); a loss pays none. cur = [shares held, average price paid].
// 🪜 [up to this much profit a day, tax on that part]: small players pay the old 15%, only what goes past a step pays more (user-set 25 Dec). 0 = no end
const STEPS = [[30000, .15], [60000, .35], [100000, .55], [0, .75]];
function taxFor(done, gain) {   // done = today's profit before this sale
  let tax = 0, at = Math.max(0, done), left = gain;
  for (const [top, rate] of STEPS) { if (left <= 0) break; const part = top ? Math.min(left, Math.max(0, top - at)) : left; tax += part * rate; at += part; left -= part; }
  return Math.round(tax);
}
// a.stkP = { d: day, p: profit of that day before tax }; a loss takes some of it back, never below 0
const today = (a, day) => a.stkP?.d === day ? a.stkP.p : 0;
const note = (a, day, gain) => { a.stkP = { d: day, p: Math.max(0, today(a, day) + gain) }; };

const feeOf = (gross, S) => Math.max(S.feeMin, Math.round(gross * S.fee));

function buyCost(p, q, S) { const gross = p * q, fee = feeOf(gross, S); return { gross, fee, total: Math.ceil(gross) + fee }; }

function sellPay(p, q, cur, S, done = 0) {
  const gross = p * q, fee = feeOf(gross, S);
  const pl0 = Math.round(gross - q * cur[1]) - fee;            // profit after the trading fee
  const tax = pl0 > 0 ? taxFor(done, pl0) : 0;
  return { gross, fee, tax, gain: pl0, get: Math.floor(gross) - fee - tax, pl: pl0 - tax };
}

// the market's secret: a random number kept on the data volume, made once. Mixed into each candle's noise from the cutover on,
// so nobody can work out future prices from the (public) code. Same number every restart, so the replayed history never changes.
function salt(dir, fs = require('fs'), path = require('path')) {
  try { const f = path.join(dir, 'stock_salt'); if (!fs.existsSync(f)) fs.writeFileSync(f, String(1 + Math.floor(Math.random() * 1e9))); return (+fs.readFileSync(f, 'utf8') | 0) || 0; } catch { return 0; }
}
// 📈 price model (moved from index.js): deterministic per candle index
const sHash = (i, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(k + 1, 668265263) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const sGauss = (i, k) => Math.sqrt(-2 * Math.log(Math.max(1e-9, sHash(i, k)))) * Math.cos(2 * Math.PI * sHash(i, k + 7919));
// a slow wandering level under the fair value: a new random target every 12 hours, eased into
const stockLevel = (i, si, vol) => { const K = 1440, k = Math.floor(i / K), f = (1 - Math.cos(Math.PI * (i / K - k))) / 2, r = j => (sHash(j, si * 17 + 9) - 0.5) * 2 * vol * 25; return r(k) * (1 - f) + r(k + 1) * f; };
// one new candle for every stock (i = candle index, bias = per-stock event push); v2/v3 = model switch candles, salt = secret noise
function candle(mkt, i, bias, STOCK_V2, STOCK_V3, STOCK_SALT, keep) {
  for (let si = 0; si < mkt.length; si++) {
    // v2 (from STOCK_V2): the fair value used to be the same big, regular wave for every stock (even the 'stable' bank swung ±35%
    // every ~4 days, so buying the trough was free money) and prices snapped back to it hard (MOON dips were a sure bounce).
    // Now the wave scales with each stock's volatility, wanders on a slow random level, and the pull back is gentle.
    const s = mkt[si], v2 = i >= STOCK_V2, vol = v2 ? s.vol2 || s.vol : s.vol;
    const fair = Math.log(s.base) + (v2 ? vol * 12 * (0.6 * Math.sin(i / 2300 + si * 2.1 + 0.8 * Math.sin(i / 5300 + si)) + 0.4 * Math.sin(i / 880 + si * 1.3)) + stockLevel(i, si, vol)
      : 0.3 * Math.sin(i / 1700 + si * 2.1) + 0.12 * Math.sin(i / 370 + si));
    const trend = (sHash(Math.floor(i / 160), si * 13 + 3) - 0.5) * vol * 0.35, pull = v2 ? 0.0006 : 0.004;
    const o = Math.exp(s.lp); let hi = o, lo = o;
    for (let k = 0; k < 5; k++) {
      s.lp += pull * (fair - s.lp) + (trend + (bias?.[si] || 0)) / 5 + vol / 2.236 * sGauss(i * 5 + k, si * 101 + (i >= STOCK_V3 ? STOCK_SALT : 0));
      const p = Math.exp(s.lp); hi = Math.max(hi, p); lo = Math.min(lo, p);
    }
    if (sHash(i, si * 31 + 5) < 0.003) { s.lp += (sHash(i, si * 31 + 6) < 0.5 ? -1 : 1) * vol * (4 + 4 * sHash(i, si * 31 + 7)); const p = Math.exp(s.lp); hi = Math.max(hi, p); lo = Math.min(lo, p); }   // news
    s.lp = Math.max(Math.log(s.base * 0.12), Math.min(Math.log(s.base * 8), s.lp));
    const c = Math.exp(s.lp), v = Math.round(1000 * (0.5 + sHash(i, si * 57)) * (1 + Math.abs(Math.log(c / o)) * 60));
    s.hist.push([+o.toFixed(2), +hi.toFixed(2), +lo.toFixed(2), +c.toFixed(2), v]); if (s.hist.length > keep) s.hist.shift();
  }
}
// 📈 v4 (25 Dec): nobody can work out where a price goes next. The old prices ran in waves round a fixed middle, so buying low and waiting won
// almost every time (about 250,000 LC a day). Now: a calm random walk (CALM of the old swing), its average worth stays level (- vol²/2),
// and only a very weak pull (half the way home in about five days) keeps a price from wandering off for good. Events: see jump().
const CALM = .35, PULL = .00005, rnd01 = Math.random, gauss = r => Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * Math.PI * r());
const keepIn = s => { s.lp = Math.max(Math.log(s.base * .12), Math.min(Math.log(s.base * 8), s.lp)); };
function candle4(mkt, keep, r = rnd01) {
  for (const s of mkt) {
    const vol = (s.vol2 || s.vol) * CALM, o = Math.exp(s.lp); let hi = o, lo = o;
    for (let k = 0; k < 5; k++) { s.lp += (PULL * (Math.log(s.base) - s.lp) - vol * vol / 2) / 5 + vol / 2.236 * gauss(r); const p = Math.exp(s.lp); hi = Math.max(hi, p); lo = Math.min(lo, p); }
    keepIn(s); const c = Math.exp(s.lp);
    s.hist.push([+o.toFixed(2), +hi.toFixed(2), +lo.toFixed(2), +c.toFixed(2), Math.round(1000 * (.5 + r()) * (1 + Math.abs(Math.log(c / o)) * 170))]); if (s.hist.length > keep) s.hist.shift();
  }
}
// 📣 an event in town moves its companies at once, before anybody can read about it. Every other event takes a little back, so that over
// all of `ids` (each comes equally often) a card is worth the same on average: no free climb, nothing to earn by buying after the news.
const EV_JUMP = 4;
function jump(mkt, id, ids) {
  for (const s of mkt) {
    if (!s.ev) continue; const up = k => (s.ev[k] || 0) * EV_JUMP, mean = Math.log(ids.reduce((t, k) => t + Math.exp(up(k)), 0) / ids.length);
    s.lp += up(id) - mean; keepIn(s); const c = +Math.exp(s.lp).toFixed(2), h = s.hist[s.hist.length - 1]; if (h) { h[3] = c; h[1] = Math.max(h[1], c); h[2] = Math.min(h[2], c); }
  }
}
// 💾 where the prices stand, on the data volume: they go on from here after a restart (random numbers cannot be played again)
const FILE = 'stock_state.json';
const pack = (mkt, i) => JSON.stringify({ v: 4, i, s: Object.fromEntries(mkt.map(s => [s.id, [s.lp, s.hist]])) });
function load(dir, mkt, fs = require('fs'), path = require('path')) {   // fills mkt, -> the last candle's index, or -1 when there is nothing usable
  try {
    const o = JSON.parse(fs.readFileSync(path.join(dir, FILE), 'utf8')); if (o.v !== 4 || !Number.isInteger(o.i) || !mkt.every(s => Number.isFinite(o.s[s.id]?.[0]) && o.s[s.id][1]?.length)) return -1;
    for (const s of mkt) [s.lp, s.hist] = o.s[s.id]; return o.i;
  } catch { return -1; }
}
function keepState(dir, mkt, i, fs = require('fs'), path = require('path')) {   // written beside, then swapped in: a crash in the middle never leaves half a file
  try { const f = path.join(dir, FILE); fs.writeFileSync(f + '.tmp', pack(mkt, i)); fs.renameSync(f + '.tmp', f); return true; } catch (e) { console.error('stock state', e.message); return false; }
}
module.exports = { STEPS, taxFor, today, note, feeOf, buyCost, sellPay, salt, sHash, candle, CALM, PULL, candle4, jump, EV_JUMP, load, keepState };

