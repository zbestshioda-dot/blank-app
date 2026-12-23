'use strict';
// node server/casino.test.js — casino payouts (slot, hi-lo, roulette, blackjack)
const assert = require('node:assert/strict');
const C = require('./casino'), CZ = require('./data').CASINO;
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('slot: three alike pays P3, two pays P2, none 0', () => { const k = CZ.sym[0][0], o = CZ.sym[1][0]; assert.equal(C.slotMul(CZ, [k, k, k]), CZ.P3[k]); assert.equal(C.slotMul(CZ, [k, k, o]), CZ.P2[k] || 0); assert.equal(C.slotMul(CZ, [o, k, k]), 0); });
T('slot roll stays on the reel', () => { const ks = CZ.sym.map(s => s[0]); for (const r of [0, .3, .999999]) assert.ok(ks.includes(C.roll(CZ, () => r))); });
T('the town hears "jackpot" only for rare wins: 7x hi-lo and 9x cherries at the top bet are not, triples and 30x+ are', () => {
  const W = CZ.sym.reduce((t, s) => t + s[1], 0), rare = Object.entries(CZ.P3).filter(([, m]) => C.jackpot(CZ, CZ.max, CZ.max * m)).reduce((p, [k]) => p + (CZ.sym.find(s => s[0] === k)[1] / W) ** 3, 0);
  assert.ok(!C.jackpot(CZ, 5000, 35000) && !C.jackpot(CZ, 5000, 45000) && !C.jackpot(CZ, 10, 360)); assert.ok(C.jackpot(CZ, 5000, 150000) && C.jackpot(CZ, 700, 25200)); assert.ok(rare < 1 / 300, 'slot jackpots stay rare: 1 in ' + Math.round(1 / rare));
});
T('every game keeps a small edge for the house, also with the numbers as they are now', () => {
  const W = CZ.sym.reduce((t, s) => t + s[1], 0); let slot = 0; for (const [a, x] of CZ.sym) for (const [b, y] of CZ.sym) for (const [c, z] of CZ.sym) slot += x * y * z / W ** 3 * C.slotMul(CZ, [a, b, c]);
  assert.ok(slot > .9 && slot < .97, 'slot returns ' + slot.toFixed(3));
  for (const p of ['hi', 'lo', 'eleven', 'triple', 'n3']) { let e = 0; for (let i = 0; i < 216; i++) e += C.hiloWin(CZ, p, [1 + i % 6, 1 + (i / 6 | 0) % 6, 1 + (i / 36 | 0)], 1) / 216; assert.ok(e > .8 && e < .98, p + ' returns ' + e.toFixed(3)); }
  for (const p of ['red', 'low', '17']) { let e = 0; for (let n = 0; n < 37; n++) e += C.roulWin(CZ, p, n, 1) / 37; assert.ok(e < .98, p); }
});
T('hi-lo: a triple loses hi and lo', () => { assert.equal(C.hiloWin(CZ, 'hi', [4, 4, 4], 10), 0); assert.equal(C.hiloWin(CZ, 'lo', [2, 2, 2], 10), 0); assert.equal(C.hiloWin(CZ, 'triple', [2, 2, 2], 10), 10 * CZ.hilo.triple); });
T('hi-lo: hi 11+, lo 10-, eleven, numbers', () => { assert.equal(C.hiloWin(CZ, 'hi', [6, 3, 2], 10), 10 * CZ.hilo.hl); assert.equal(C.hiloWin(CZ, 'lo', [6, 3, 1], 10), 10 * CZ.hilo.hl); assert.equal(C.hiloWin(CZ, 'eleven', [6, 3, 2], 10), 10 * CZ.hilo.eleven); assert.equal(C.hiloWin(CZ, 'n3', [3, 3, 1], 10), 30); assert.equal(C.hiloWin(CZ, 'n5', [3, 3, 1], 10), 0); });
T('roulette: 0 loses outside bets, number pays 36x', () => { assert.equal(C.roulWin(CZ, 'even', 0, 10), 0); assert.equal(C.roulWin(CZ, '0', 0, 10), 360); assert.equal(C.roulWin(CZ, 'high', 19, 10), 20); assert.equal(C.roulWin(CZ, 'low', 19, 10), 0); });
T('roulette: picks checked', () => { assert.ok(C.roulOk('red') && C.roulOk('36')); assert.ok(!C.roulOk('37') && !C.roulOk('blue')); });
T('blackjack values: aces soft or hard', () => { assert.equal(C.bjVal([1, 13]), 21); assert.equal(C.bjVal([1, 9, 5]), 15); assert.equal(C.bjVal([1, 1]), 12); });
T('blackjack: natural 2.5x, bust 0, push back', () => {
  assert.equal(C.bjSettle({ bet: 10, p: [1, 12], d: [9, 7] }, () => 2).win, 25);
  assert.equal(C.bjSettle({ bet: 10, p: [10, 9, 5], d: [9, 7] }).res, 'bust');
  const b = C.bjSettle({ bet: 10, p: [10, 6], d: [10, 7] }); assert.equal(b.res, 'lose'); assert.equal(b.win, 0);
  assert.equal(C.bjSettle({ bet: 10, p: [10, 7], d: [10, 7] }).win, 10);
  const c = C.bjSettle({ bet: 10, p: [10, 9], d: [10, 6] }, () => 10); assert.equal(c.res, 'win'); assert.equal(c.win, 20);   // dealer draws 10 and busts
});
