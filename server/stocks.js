'use strict';
// 📈 stock market trade rules (pure): what a buy costs and what a sale pays. index.js does the paying and toasts.
// A sale's profit pays a tax (PROFIT_TAX); a loss pays none. cur = [shares held, average price paid].
const PROFIT_TAX = 0.15;

const feeOf = (gross, S) => Math.max(S.feeMin, Math.round(gross * S.fee));

function buyCost(p, q, S) { const gross = p * q, fee = feeOf(gross, S); return { gross, fee, total: Math.ceil(gross) + fee }; }

function sellPay(p, q, cur, S) {
  const gross = p * q, fee = feeOf(gross, S);
  const pl0 = Math.round(gross - q * cur[1]) - fee;            // profit after the trading fee
  const tax = pl0 > 0 ? Math.round(pl0 * PROFIT_TAX) : 0;
  return { gross, fee, tax, get: Math.floor(gross) - fee - tax, pl: pl0 - tax };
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
module.exports = { PROFIT_TAX, feeOf, buyCost, sellPay, salt, sHash, candle };

