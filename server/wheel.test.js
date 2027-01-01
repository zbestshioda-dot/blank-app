'use strict';
const A = require('assert'), W = require('./wheel'), D = require('./data'), GC = require('./gacha');
A.equal(W.PRIZES.length, 8); A.equal(W.PRIZES.reduce((t, p) => t + p.w, 0), 1000, 'chances add up to 100%');
for (const p of [...W.PRIZES, ...W.MILE]) { const [k, id] = p.k.split(':'); A(k === 'm' || k === 'i' && D.ITEMS[id], p.k + ' is in the game'); A(!GC.GOLD.some(g => g.k === p.k), 'no gold prize of the 💎 machine'); }
// a sink: LC and what can be sold again never bring back half of the price, the points' presents counted in
const worth = p => (p.k === 'm' ? 1 : D.ITEMS[p.k.slice(2)].nosell ? 0 : D.ITEMS[p.k.slice(2)].base) * p.n, back = W.PRIZES.reduce((t, p) => t + worth(p) * p.w / 1000, 0) + W.MILE.reduce((t, p) => t + worth(p), 0) / W.LAST;
A(back > W.COST * .25 && back < W.COST * .5, 'back: ' + back);
// one free, then ten for LC, then tomorrow
{ let b = W.state(null, 'd1'); A(W.free(null, 'd1') && W.free(b, 'd1')); A.equal(W.price(b), 0); W.spin(b, 0, 1); A(!W.free(b, 'd1') && W.free(b, 'd2')); for (let i = 0; i < W.MAX; i++) { A.equal(W.price(b), W.COST); W.spin(b, 999, 1); } A.equal(W.price(b), -1);
  b = W.state(b, 'd2'); A.equal(W.price(b), 0); A.equal(b.p, 0 + 11, 'points stay'); A.equal(b.t, 11); }
// each field comes at its own numbers; the first and the last number of the dice
{ A.equal(W.spin(W.state(null, 'd'), 0, 1).i, 0); A.equal(W.spin(W.state(null, 'd'), 999, 1).i, 7); const n = Array(8).fill(0); for (let r = 0; r < 1000; r++) n[W.spin(W.state(null, 'd'), r, 1).i]++; A.deepEqual(n, W.PRIZES.map(p => p.w)); }
// the points: each present once in a hundred, then from the start
{ const b = W.state(null, 'd'), at = []; for (let i = 1; i <= 210; i++) { const s = W.spin(b, 500, i); if (s.got[1]) at.push(i); } A.deepEqual(at, [10, 30, 60, 100, 110, 130, 160, 200, 210]); A.equal(b.p, 10); A.equal(b.h.length, 30); }
// the New Year ticket: once, not for guests, from the second day of a new account, until 15 January
{ const t = W.NY.end - 5 * 864e5; A(W.nyDue({}, t)); A(!W.nyDue({ guest: 1 }, t)); A(!W.nyDue({ gc: { y: 1 } }, t)); A(!W.nyDue({ created: t - 1e6 }, t)); A(!W.nyDue({}, W.NY.end)); }
// the machine's own rules leave the wheel alone
{ const g = GC.state({ b: W.state(null, 'd'), y: 1 }); W.spin(g.b, 5, 1); GC.pull(g, 10, () => false, n => n - 1, 1); A.equal(g.b.t, 1); A.equal(GC.state(g).b, g.b); A.equal(g.y, 1); }
console.log(`ok   wheel: 1 free a day + ${W.MAX} for ${W.COST} LC, ${Math.round(back / W.COST * 100)}% comes back, sure things at ${W.MILE.map(m => m.at)}`);
