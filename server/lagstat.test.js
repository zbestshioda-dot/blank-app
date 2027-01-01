'use strict';
// node server/lagstat.test.js — 🐌 the smoothness numbers: what counts as slow, sums only, nothing a page sends can break them
const A = require('node:assert/strict'), L = require('./lagstat'), log = {};
const good = { f: 58, s: 1, z: 0, r: 90, d: 'and' }, add = (m, p = 'town:64,32', d = 100) => L.add(log, d, m, p);
A(!L.dev(L.clean(good)) && !L.net(L.clean(good))); A(L.dev(L.clean({ ...good, f: 18 }))); A(L.dev(L.clean({ ...good, s: 30 }))); A(!L.dev(L.clean({ ...good, f: 30 })), 'locked at 30 is fine'); A(L.net(L.clean({ ...good, r: 900 }))); A(!L.net(L.clean({ ...good, r: 0 })));
for (let i = 0; i < 6; i++) add(good); add({ ...good, f: 15, w: 1, e: 1 }); add({ ...good, f: 15, w: 1, e: 1 }); add({ ...good, f: 15, w: 1 }); add({ ...good, d: 'pc', r: 800 }, 'house');
L.server(log, 100, 40); L.server(log, 100, 900);
const v = L.view(log, 100, p => p.split(':')[0]); A.deepEqual([v.all.n, v.all.dev, v.all.net, v.all.full], [10, 3, 1, 2]); A.deepEqual(v.dev.map(r => [r.k, r.n, r.dev]), [['and', 6, 0], ['and-w', 3, 3], ['pc', 1, 0]]); A.deepEqual(v.place.map(r => [r.k, r.dev]), [['town', 3]]); A.deepEqual(v.sv, [2, 1, 900]); A.deepEqual(v.day.at(-1), [30, 10]); A.equal(v.day[0], null);
for (const m of [{}, { f: 'x', s: NaN, z: -5, r: 1e99, d: '__proto__' }, { f: {}, d: ['and'] }]) add(m, '__proto__', 101); A(JSON.stringify(log).length < 4000 && Object.values(log[101].t).every(Number.isFinite)); A.equal({}.k, undefined);
for (let i = 0; i < 300; i++) add(good, 'p' + i, 102); A(Object.keys(log[102].p).length <= 60);
add(good, 'x', 130); A.deepEqual(Object.keys(log), ['130'], 'two weeks are kept'); A(L.view({}, 100, x => x).all.n === 0);
{ const ok = (x, y) => x > 0 && y > 0 && x < 110; L.bumps(log, 130, [[5, 6, 3], [7, 7, 1]], ok); L.bumps(log, 130, [[5, 6, 2], [-1, 6, 2], [999, 6, 2], [1.5, 2, 2], ['a', 'b', 1], null, [8, 8, 1e9]], ok); for (const b of ['x', {}, null, undefined, 5]) L.bumps(log, 130, b, ok);
  A.deepEqual(log[130].b, { '5,6': [5, 2], '7,7': [1, 1], '8,8': [20, 1] }); A.deepEqual(L.view(log, 130, x => x).bump, [{ k: '5,6', n: 5, w: 2 }], 'one report alone is no bad place'); delete log[130].b; L.view(log, 130, x => x); L.bumps(log, 130, [[1, 1, 1]], ok);
  for (let i = 1; i < 100; i++) for (let j = 1; j < 9; j++) L.bumps(log, 130, [[i, j, 1]], ok); A(Object.keys(log[130].b).length <= 400); }
A(!/login|name/.test(JSON.stringify(log)));
console.log('ok   lag numbers: device, line, server, places; sums only');
