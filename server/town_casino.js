'use strict';
// 🎰 the casino tables: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data');
module.exports = town => {
const {
  cd, dayKey, feed, ledAdd, markMe, money, send, stat, toast,
} = town;

// ------------------------------------------------------------------ 🎰 casino (in-game baht only)
const CZ = D.CASINO;
function czDay(a) { const d = dayKey(); if (!a.cz || a.cz.d !== d) a.cz = { d, net: 0 }; return a.cz; }
// take a bet: whole baht in range, the player can afford it and has not hit today's loss limit
function czBet(a, v) {
  const bet = Math.floor(+v || 0), c = czDay(a);
  if (!(bet >= CZ.min && bet <= CZ.max)) { toast(a, `แทงได้ครั้งละ ${money(CZ.min)}–${money(CZ.max)}`, '🎰', false); return 0; }
  if (-c.net + bet > CZ.dayLoss) { toast(a, `วันนี้เสียไปเกือบถึงเพดาน ${money(CZ.dayLoss)} แล้ว พักก่อนนะ พรุ่งนี้มาใหม่`, '🛑', false); return 0; }
  if (a.money < bet) { toast(a, `เงินไม่พอ (ต้องใช้ ${money(bet)})`, '💸', false); return 0; }
  a.money -= bet; c.net -= bet; ledAdd(a, -bet, '🎰 คาสิโน (แทง)'); stat(a, 'casino'); a.sd = true;
  return bet;
}
function czPay(a, win, game, bet) {
  if (win <= 0) return; win = Math.round(win);
  a.money += win; czDay(a).net += win; ledAdd(a, win, '🎰 คาสิโน (ได้)'); a.sd = true;
  if (CZR.jackpot(CZ, bet, win)) feed(`🎰 ${a.name} ได้แจ็คพอต${game} ${money(win)}!!`);
}
const CZR = require('./casino');   // 🎰 rules: server/casino.js
const czRoll = () => CZR.roll(CZ), bjCard = () => CZR.bjCard(), bjVal = CZR.bjVal;
function bjView(a) { const b = a.bj; return b ? { bet: b.bet, p: b.p, d: b.done ? b.d : [b.d[0], 0], pv: bjVal(b.p), dv: b.done ? bjVal(b.d) : null, done: b.done || 0, res: b.res || '', win: b.win || 0 } : null; }
function bjEnd(a) { const b = CZR.bjSettle(a.bj, bjCard); czPay(a, b.win, 'แบล็กแจ็ก', b.bet); }
function czAct(a, s, m) {
  const k = s.type + '.' + m.a;
  if (!cd(a, 'casino', 400, true)) return;
  if (k === 'slot.spin') {
    const bet = czBet(a, m.bet); if (!bet) return markMe(a);
    const r = [czRoll(), czRoll(), czRoll()], m3 = CZR.slotMul(CZ, r), win = bet * m3;
    czPay(a, win, 'สล็อต', bet); markMe(a);
    return send(a, { t: 'cz', g: 'slot', r, bet, win, mul: m3 });
  }
  if (k === 'hilo.roll') {
    const pick = String(m.pick || ''); if (!CZR.HILO.test(pick)) return;
    const bet = czBet(a, m.bet); if (!bet) return markMe(a);
    const d = [1, 2, 3].map(() => 1 + Math.floor(Math.random() * 6)), sum = d[0] + d[1] + d[2];
    const win = CZR.hiloWin(CZ, pick, d, bet);
    czPay(a, win, 'ไฮโล', bet); markMe(a);
    return send(a, { t: 'cz', g: 'hilo', d, sum, pick, bet, win });
  }
  if (k === 'roul.spin') {
    const pick = String(m.pick ?? ''); if (!CZR.roulOk(pick)) return;
    const bet = czBet(a, m.bet); if (!bet) return markMe(a);
    const n = Math.floor(Math.random() * 37), red = CZ.red.includes(n), win = CZR.roulWin(CZ, pick, n, bet);
    czPay(a, win, 'รูเล็ต', bet); markMe(a);
    return send(a, { t: 'cz', g: 'roul', n, red, pick, bet, win });
  }
  if (k === 'bj.deal') {
    if (a.bj && !a.bj.done) return send(a, { t: 'cz', g: 'bj', bj: bjView(a) });
    const bet = czBet(a, m.bet); if (!bet) return markMe(a);
    a.bj = { bet, p: [bjCard(), bjCard()], d: [bjCard(), bjCard()] };
    if (bjVal(a.bj.p) === 21 || bjVal(a.bj.d) === 21) bjEnd(a);
    markMe(a); return send(a, { t: 'cz', g: 'bj', bj: bjView(a) });
  }
  if (/^bj\.(hit|stand|double)$/.test(k)) {
    const b = a.bj; if (!b || b.done) return send(a, { t: 'cz', g: 'bj', bj: bjView(a) });
    if (m.a === 'double') {
      if (b.p.length !== 2) return;
      const more = czBet(a, b.bet); if (!more) return markMe(a);
      b.bet += more; b.p.push(bjCard()); bjEnd(a);
    } else if (m.a === 'hit') { b.p.push(bjCard()); if (bjVal(b.p) >= 21) bjEnd(a); }
    else bjEnd(a);
    markMe(a); return send(a, { t: 'cz', g: 'bj', bj: bjView(a) });
  }
}

return {
  czAct,
};
};
