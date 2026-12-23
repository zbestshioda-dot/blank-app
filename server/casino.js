'use strict';
// 🎰 casino rules (split out of index.js, 12 Dec; in-game baht only). Plain functions: index.js takes the bet, pays the win,
// toasts and sends. `rnd` is Math.random unless a test passes its own. Payout tables live in D.CASINO (cz).
const roll = (cz, rnd = Math.random) => { const tot = cz.sym.reduce((t, s) => t + s[1], 0); let r = rnd() * tot; for (const [k, w] of cz.sym) if ((r -= w) < 0) return k; return cz.sym[0][0]; };
// slot: three of a kind pays P3, the first two alike pays P2
const slotMul = (cz, r) => r[0] === r[1] && r[1] === r[2] ? cz.P3[r[0]] : r[0] === r[1] ? cz.P2[r[0]] : 0;
const HILO = /^(hi|lo|eleven|triple|n[1-6])$/;
function hiloWin(cz, pick, d, bet) {   // three dice: hi 11+, lo 10-, (a triple loses both), exactly 11, any triple, or a number (1 + times it shows)
  const sum = d[0] + d[1] + d[2], tri = d[0] === d[1] && d[1] === d[2];
  if (pick === 'hi') return sum >= 11 && !tri ? bet * cz.hilo.hl : 0;
  if (pick === 'lo') return sum <= 10 && !tri ? bet * cz.hilo.hl : 0;
  if (pick === 'eleven') return sum === 11 ? bet * cz.hilo.eleven : 0;
  if (pick === 'triple') return tri ? bet * cz.hilo.triple : 0;
  if (pick[0] === 'n') { const n = d.filter(x => x === +pick[1]).length; return n ? bet * (1 + n) : 0; }
  return 0;
}
const roulOk = pick => /^(red|black|odd|even|low|high|\d{1,2})$/.test(pick) && !(/^\d/.test(pick) && +pick > 36);
function roulWin(cz, pick, n, bet) {   // 0 loses every outside bet; a single number pays 36x, the rest 2x
  const red = cz.red.includes(n);
  const hit = /^\d/.test(pick) ? n === +pick : n > 0 && ({ red, black: !red, odd: n % 2 === 1, even: n % 2 === 0, low: n <= 18, high: n >= 19 })[pick];
  return hit ? bet * (/^\d/.test(pick) ? 36 : 2) : 0;
}
// blackjack: an endless shoe (A = 1, 11-13 = J Q K), dealer draws to 17, a natural pays 2.5x
const bjCard = (rnd = Math.random) => 1 + Math.floor(rnd() * 13);
const bjVal = cs => { let t = 0, ace = 0; for (const c of cs) { t += Math.min(10, c); if (c === 1) ace = 1; } return ace && t + 10 <= 21 ? t + 10 : t; };
function bjSettle(b, card = bjCard) {   // finishes the hand in place: dealer draws, sets b.res and b.win (what is paid back, bet included)
  b.done = 1;
  const pv = bjVal(b.p), pbj = pv === 21 && b.p.length === 2;
  if (pv <= 21 && !pbj) while (bjVal(b.d) < 17) b.d.push(card());
  const dv = bjVal(b.d), dbj = dv === 21 && b.d.length === 2;
  b.res = pv > 21 ? 'bust' : pbj && !dbj ? 'bj' : dbj && !pbj ? 'lose' : dv > 21 || pv > dv ? 'win' : pv === dv ? 'push' : 'lose';
  b.win = b.res === 'bj' ? b.bet * 2.5 : b.res === 'win' ? b.bet * 2 : b.res === 'push' ? b.bet : 0;
  return b;
}
// 📣 worth telling the town: big money and really rare (hi-lo's exact 11 comes 1 roll in 8, three cherries 1 spin in 46: no jackpots)
const jackpot = (cz, bet, win) => win >= cz.announce && win >= bet * cz.jack;
module.exports = { jackpot, roll, slotMul, HILO, hiloWin, roulOk, roulWin, bjCard, bjVal, bjSettle };
