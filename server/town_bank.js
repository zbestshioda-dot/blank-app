'use strict';
// 🏦 company cards and the bank: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const COACH = require('./coach'), D = require('./data'), SK = require('./stocks'), path = require('path');
module.exports = town => {
const {
  accrue, feed, ledAdd, markMe, money, pay, stat, toast,
} = town;

// ------------------------------------------------------------------ stock market
const mkt = D.STOCKS.map(s => ({ ...s, lp: Math.log(s.base), hist: [] }));
const STOCK_V2 = Math.floor((Date.parse('2026-11-23T00:00:00+07:00') - D.STOCK.epoch) / D.STOCK.candleMs);   // candles from here on use the calmer model
const STOCK_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data'), STOCK_CAP = 150000, STOCK_V3 = Math.floor((Date.parse('2026-12-02T00:00:00+07:00') - D.STOCK.epoch) / D.STOCK.candleMs), STOCK_SALT = SK.salt(STOCK_DIR);   // v3: secret noise from 2 Dec   // most a player may have in one stock (at today's price): the market is a side bet, not a money press
// prices go on from the file on the data volume (v4, server/stocks.js); no file yet = the old prices are played up to now once, so v4 starts where they stood
{ const n = Math.floor((Date.now() - D.STOCK.epoch) / D.STOCK.candleMs), i0 = SK.load(STOCK_DIR, mkt);
  if (i0 < 0) for (let i = 1; i <= n; i++) SK.candle(mkt, i, null, STOCK_V2, STOCK_V3, STOCK_SALT, D.STOCK.keep); else for (let i = i0; i < n; i++) SK.candle4(mkt, D.STOCK.keep);
  town.stockI = Math.max(n, i0); SK.keepState(STOCK_DIR, mkt, town.stockI); }
const stockPrice = id => { const s = mkt.find(x => x.id === id); return s ? s.hist[s.hist.length - 1][3] : 0; };
function stockTick() {
  const n = Math.floor((Date.now() - D.STOCK.epoch) / D.STOCK.candleMs);
  if (town.stockI >= n) return; while (town.stockI < n) { town.stockI++; SK.candle4(mkt, D.STOCK.keep); town.wdAt = 0; } SK.keepState(STOCK_DIR, mkt, town.stockI);
}
const stockView = () => ({ i: town.stockI, ms: D.STOCK.candleMs, l: mkt.map(s => { const h = s.hist, c = h[h.length - 1][3], p = h[Math.max(0, h.length - 49)][3]; return [s.id, c, +((c / p - 1) * 100).toFixed(2), h.slice(-24).map(x => x[3])]; }) });
const stockValue = a => Object.entries(a.stocks || {}).reduce((t, [id, [q]]) => t + q * stockPrice(id), 0);
function bankOp(a, m) {   // deposit / withdraw / borrow / repay: at the bank counter or from the phone
  accrue(a);
  let amt = Number.isFinite(+m.amt) ? Math.floor(+m.amt) : 0;
  if (amt <= 0) return toast(a, 'ใส่จำนวนเงินก่อน', '⚠️', false);
  if (m.a === 'deposit') { amt = Math.min(amt, Math.floor(a.money)); if (amt <= 0) return toast(a, 'ไม่มีเงินสดให้ฝาก', '💸', false); a.money -= amt; a.bank += amt; toast(a, `ฝากเงิน ${money(amt)}`, '🏦');
    { const fk = COACH.bankGift(a); if (fk && D.FURNITURE[fk]) { if (a.hown) a.furniture = [...(a.furniture || []), fk]; else a.keep = [...(a.keep || []), fk]; a.sd = true; toast(a, `🎁 ธนาคารมอบของขวัญเปิดบัญชี: ${D.FURNITURE[fk].icon || '🪴'} ${D.FURNITURE[fk].name} (อยู่ในคลังบ้าน)`, '🏦'); } } }   // 🧭 coach: first deposit = 1 furniture
  if (m.a === 'withdraw') { amt = Math.min(amt, Math.floor(a.bank)); if (amt <= 0) return toast(a, 'ไม่มีเงินในบัญชี', '💸', false); a.bank -= amt; a.money += amt; toast(a, `ถอนเงิน ${money(amt)}`, '🏦'); }
  if (m.a === 'borrow') {
    const room = Math.floor((D.BANK.loanMax - a.loan) / (1 + D.BANK.loanFee)); amt = Math.min(amt, room);
    if (amt <= 0) return toast(a, `กู้ได้สูงสุด ${money(D.BANK.loanMax)} (รวมค่าธรรมเนียมและดอกเบี้ย) ใช้คืนก่อนนะ`, '🏦', false);
    a.money += amt; a.loan += Math.ceil(amt * (1 + D.BANK.loanFee)); toast(a, `กู้เงิน ${money(amt)} (ยอดหนี้ ${money(amt * (1 + D.BANK.loanFee))} · ดอกเบี้ย ${D.BANK.loanRate * 100}% ต่อวันเกม ใช้คืนเร็วเสียน้อย)`, '🏦');
  }
  if (m.a === 'repay') { amt = Math.min(amt, Math.floor(a.money), Math.ceil(a.loan)); if (amt <= 0) return toast(a, a.loan > 0 ? 'เงินสดไม่พอ' : 'คุณไม่มีหนี้', 'ℹ️', false); a.money -= amt; a.loan -= amt; toast(a, `ชำระหนี้ ${money(amt)}${a.loan <= 0 ? ' — ปลดหนี้แล้ว! 🎉' : ''}`, '🏦'); }
  a.loan = Math.max(0, a.loan); return markMe(a);
}
function stockTrade(a, m) {
  const s = mkt.find(x => x.id === m.id); if (!s) return;
  const p = stockPrice(s.id), q = Math.floor(+m.qty);
  if (!(q > 0) || q > 100000) return toast(a, 'ใส่จำนวนการ์ดบริษัทให้ถูกต้อง', '📈', false);
  a.stocks = { ...(a.stocks || {}) }; const cur = a.stocks[s.id] || [0, 0];
  if (m.op === 'buy') {
    const { gross, fee, total } = SK.buyCost(p, q, D.STOCK);
    if ((cur[0] + q) * p > STOCK_CAP) return toast(a, `ถือการ์ดบริษัทตัวเดียวได้ไม่เกิน ${money(STOCK_CAP)} (ซื้อ ${s.id} เพิ่มได้อีก ${Math.max(0, Math.floor(STOCK_CAP / p) - cur[0]).toLocaleString()} การ์ดบริษัท)`, '📈', false);
    if (!pay(a, total)) return;
    a.stocks[s.id] = [cur[0] + q, +((cur[0] * cur[1] + gross) / (cur[0] + q)).toFixed(4)]; stat(a, 'trades');
    toast(a, `ซื้อ ${s.icon}${s.id} ${q.toLocaleString()} การ์ดบริษัท @${p.toFixed(2)} รวม ${money(total)} (ค่าธรรมเนียม ${money(fee)})`, '📈');
  } else {
    if (cur[0] < q) return toast(a, `มี ${s.id} แค่ ${cur[0].toLocaleString()} การ์ดบริษัท`, '📉', false);
    const { get, pl, tax, gain } = SK.sellPay(p, q, cur, D.STOCK, SK.today(a, town.dayKey())); SK.note(a, town.dayKey(), gain);
    a.money += get + tax; if (tax) { a.money -= tax; ledAdd(a, -tax, '🧾 ภาษีกำไรการ์ดบริษัท'); } if (cur[0] - q > 0) a.stocks[s.id] = [cur[0] - q, cur[1]]; else delete a.stocks[s.id]; stat(a, 'trades'); // save-ok (text rename only)
    if (pl >= 5000) feed(`📈 ${a.name} ขายการ์ดบริษัท ${s.id} กำไร ${money(pl)}!`);
    toast(a, `ขาย ${s.icon}${s.id} ${q.toLocaleString()} การ์ดบริษัท @${p.toFixed(2)} ได้ ${money(get)} · ${pl >= 0 ? 'กำไร' : 'ขาดทุน'} ${money(Math.abs(pl))}${tax ? ` (หักภาษีกำไรแล้ว ${money(tax)})` : ''}`, pl >= 0 ? '💹' : '📉');
  }
  markMe(a); town.dirty = true;
}

return {
  bankOp, mkt, stockTick, stockTrade, stockValue, stockView,
};
};
