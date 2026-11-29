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

module.exports = { PROFIT_TAX, feeOf, buyCost, sellPay };
