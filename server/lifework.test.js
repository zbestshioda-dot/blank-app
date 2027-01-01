'use strict';
// 🧰 node server/lifework.test.js: the rules of LifeWork: no money is ever made or lost, both sides say yes to the same price
const A = require('node:assert/strict'), L = require('./lifework'), t = 1e9, H = 36e5;
const boss = { money: 1000 }, wk = { money: 0 };
A(L.post(boss, { s: 'hire', k: '__proto__', q: 1, lc: 50 }, 'a', t).err); A(L.post(boss, { s: 'hire', k: 'fish', q: 0, lc: 50 }, 'a', t).err); A(L.post(boss, { s: 'hire', k: 'fish', q: 5, lc: 5000 }, 'a', t).err, 'not enough money');
A(L.post(boss, { s: 'hire', k: 'any', lc: 50, x: '' }, 'a', t).err); A(L.post(boss, { s: 'hire', k: 'water', q: 5, lc: NaN }, 'a', t).err);
const { p } = L.post(boss, { s: 'hire', k: 'water', q: 10, lc: 500 }, 'p1', t); A.equal(boss.money, 1000, 'a post costs nothing');
const d = L.open(boss, 'wk', p, 'w', 'd1', t);
// haggling
A.equal(L.bid(d, 'w', 10, 701, t + 1), ''); A.deepEqual([d.okb, d.okw, d.lc], [0, 1, 701]); A(L.unread(d, 'b')); A(!L.unread(d, 'w'));
A(L.agree(d, 'b', boss, { q: 10, lc: 500 }, t).err, 'an old price'); A.equal(L.held(boss), 0);
A.deepEqual(L.agree(d, 'b', boss, { q: 10, lc: 701 }, t), { start: 1 }); A.equal(boss.money, 299); A.equal(L.held(boss), 701); A(L.bid(d, 'w', 1, 10, t)); A(L.agree(d, 'b', boss, { q: 10, lc: 701 }, t).err); A.equal(boss.money, 299);
// called off half way: paid for what was done
d.got = 3; const r = L.finish(d, false, t + 2); A.deepEqual(r, { pay: 210, back: 491 }); A.equal(L.finish(d, true, t), null, 'only once'); A.equal(L.held(boss), 0);
// the payer ran out of money before the second yes
const poor = { money: 5 }, e = L.open(poor, 'wk', { ...p, id: 'p2' }, 'w', 'd2', t); e.okb = 1; A(L.agree(e, 'w', poor, { q: 10, lc: 500 }, t).err); A.equal(poor.money, 5); A.equal(e.okb, 0); A.equal(e.st, 'talk');
// a job only the payer can judge: nothing on calling off, everything 24 h after "done"
const b2 = { money: 900 }, f = L.open(b2, 'wk', { id: 'p3', k: 'any', q: 1, lc: 400, x: 'พาเที่ยว' }, 'b', 'd3', t); f.okw = 1; L.agree(f, 'b', b2, { q: 1, lc: 400 }, t); f.st = 'sent'; f.ts = t - 30 * H;
A.deepEqual(L.age(b2, t).due, [], 'away: a tap on done alone is never paid'); A.deepEqual(L.age(b2, t - 30 * H + L.AWAY_BACK).due, [[f, false]], 'seven days away: the money goes back'); A.deepEqual(L.see(b2, t), [f]); A.deepEqual(L.see(b2, t + H), [], 'the clock starts once');
A.deepEqual(L.age(b2, t + 23 * H).due, []); A.deepEqual(L.age(b2, t + 24 * H).due, [[f, true]]); A.deepEqual(L.finish(f, true, t + 24 * H), { pay: 400, back: 0 });
A(L.star(f, wk, 5)); A(!L.star(f, wk, 1), 'one time'); A.deepEqual(wk.lw.s, [5, 1]);
L.age(b2, t + 24 * H + L.KEEP); A.equal(b2.lw.d.length, 0); L.age(poor, t + L.TALK_LIFE); A.equal(e.st, 'end'); L.age(boss, t + L.POST_LIFE); A.equal(boss.lw.p.length, 0);
// fish: cheapest first, a legend stays in the bag
const IT = { a: { kind: 'fish', base: 9, rar: 1 }, b: { kind: 'fish', base: 5, rar: 2 }, z: { kind: 'fish', base: 1, rar: 6 }, c: { kind: 'crop', base: 1 }, n: { kind: 'fish', base: 1, nosell: 1 } };
A.deepEqual(L.fishPick({ a: 2, b: 1, z: 1, c: 5, n: 3 }, IT, 5, 1), [['b', 1], ['a', 2]]); A.deepEqual(L.fishPick({ a: 2, b: 4 }, IT, 3, 2), [['b', 3]]);
for (let i = 0; i < 99; i++) L.say(d, 'b', 'x' + i, t + i); A.equal(d.m.length, L.MSGS);
console.log('ok   LifeWork: haggling, locked money, paid by the part done, the clock, stars, fish');
