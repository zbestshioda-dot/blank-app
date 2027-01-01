'use strict';
// 🗓️ node server/weekranks.test.js: every contest of the week on one page, and the three who helped the town most
const A = require('assert'), R = require('./weekranks'), W = require('./townweek'), wk = 9;
const P = [{ login: 'Ann', name: 'Ann', kst: { w: wk, s: 5 }, hl: { w: wk, n: 3 }, spouse: { login: 'bob', name: 'Bob', wl: { w: wk, n: 12 } } }, { login: 'bob', name: 'Bob', kst: { w: wk, s: 9 }, dgw: { w: wk, f: 4 }, spouse: { login: 'ann', name: 'Ann', wl: { w: wk, n: 12 } } },
  { login: 'cat', name: 'Cat', kst: { w: wk - 1, s: 99 }, phst: { w: wk, s: 2 } }, { login: 'adm', name: 'Adm', kst: { w: wk, s: 500 } }, { login: 'dan', name: 'Dan', kst: { w: wk, s: 1 } }, { login: 'eve', name: 'Eve', kst: { w: wk, s: 2 } }];
const by = { ann: [30, 'Ann'], bob: [50, 'Bob'], adm: [900, 'Adm'], dan: [10, 'Dan'], eve: [20, 'Eve'], cat: [0, 'Cat'] }, ok = l => l !== 'adm', all = R.all(P, { wk, story: { by }, cab: null }, ok), v = Object.fromEntries(R.view(all, 'dan', l => 'f:' + l).map(x => [x[0], x.slice(1)]));
A.deepEqual(v.chef, [[['Bob', 9, 'f:bob'], ['Ann', 5, 0], ['Eve', 2, 0]], [4, 1]], 'last week and the admin do not count, my own place is told');
A.deepEqual(v.town[0].map(x => x[0]), ['Bob', 'Ann', 'Eve']); A.deepEqual(v.love, [[['Ann 💞 Bob', 12, 'f:ann']], 0], 'a couple once'); A.deepEqual(R.view(all, 'bob').find(x => x[0] === 'love')[2], [1, 12], 'both of them see their place'); A.deepEqual(v.cab, [[], 0]); A.equal(v.home[0].length, 1); A.equal(v.photo[0][0][0], 'Cat');
A.deepEqual(W.heroes({ by }, ok), ['bob', 'ann', 'eve']); A.deepEqual(W.heroes({ by: {} }, ok), []);
console.log('ok   the week on one page: first three, your own place, a couple once, no admin; three helpers of the town');
