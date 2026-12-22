'use strict';
const assert = require('assert'), W = require('./workpay'), D = require('./data');
// 🔥 back to back: grows 5% a round, stops at 25%, starts again after a break or in another job
let s = null, t = 1e6; const seen = [];
for (let i = 0; i < 8; i++) { s = W.next(s, 'chef', t += 60e3); seen.push(Math.round(W.bonus(s) * 100)); }
assert.deepStrictEqual(seen, [0, 5, 10, 15, 20, 25, 25, 25]);
assert.strictEqual(W.next(s, 'chef', t + W.GAP + 1).n, 1); assert.strictEqual(W.next(s, 'rider', t + 1).n, 1);
assert.strictEqual(W.words(null), ''); assert.ok(W.words(s).includes('+25%'));
// the score is held to the maximum and to what the time allows; rubbish input is 0
const J = { max: 10, rate: .4, per: 14 };
assert.strictEqual(W.score(J, 999, 60), 10); assert.strictEqual(W.score(J, 10, 5), 3);
for (const bad of [NaN, undefined, 'x', -5, Infinity]) assert.strictEqual(W.score(J, bad, 60), 0);
assert.strictEqual(W.gamePay(J, 10, 1.2, { n: 3 }), Math.round(10 * 14 * 1.2 * 1.1));
// a delivery: farther pays more, a better title pays more, a very fast one is held back, walking never is
assert.ok(W.docFee(80, 80, 80) > W.docFee(20, 80, 80) && W.docFee(50, 185, 80) > W.docFee(50, 80, 80) * 2);
assert.strictEqual(W.fast(150, 40), 150); assert.ok(W.fast(150, 5) < 80);
// every career's own game: a normal round (seconds on a phone, share of the full score) pays 170–330 LC a minute at Lv.1, the wait between rounds included
const ROUND = { spot: [40, .9], shoot: [30, .85], cash: [42, .95], type: [80, 1], stock: [36, .95], vend: [34, .95], mix: [44, .9], teach: [45, .85], sweep: [35, .85], fix: [48, .8], arm: [48, .75], stack: [40, .8] };
for (const [k, G] of Object.entries(D.JOBGAMES)) {
  if (!G.career) continue; assert.ok(ROUND[k], 'no round for ' + k); assert.ok(D.CAREERS[G.career], k);
  const [secs, part] = ROUND[k], pts = Math.floor(G.max * part), lc = W.gamePay(G, pts, D.JOB_PAY_MUL) / (secs + G.cd) * 60;
  assert.ok(lc >= 170 && lc <= 330, `${k}: ${Math.round(lc)} LC a minute`); assert.strictEqual(W.score(G, pts, secs), pts, k + ' can be scored in time');
  console.log('    ', k.padEnd(6), String(Math.round(lc)).padStart(4), 'LC/min');
}
console.log('ok   own work pay: streak, score check, deliveries, every job game 170–330 LC a minute');
