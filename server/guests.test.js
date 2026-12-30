'use strict';
// 🌼 node server/guests.test.js: who drops by the garden
const A = require('node:assert/strict'), G = require('./guests'), D = require('./data'), FD = new Map([...D.FOLK.town, ...D.FOLK.housing].map(f => [f.id, f]));
A.deepEqual(G.IDS.slice().sort(), [...FD.keys()].sort(), 'all who walk about in town');
const seen = new Set(); for (const [f, x] of Object.entries(G.FOLK)) {
  for (const p of x.p) { A.equal(D.FURNITURE[p]?.cat, 'garden', p); A(!seen.has(p) || p === 'glantern', p + ' twice'); seen.add(p); } A(D.ITEMS[x.it] && D.ITEMS[x.it].base <= 50, x.it); const k = D.FURNITURE[x.keep]; A(k?.cat === 'garden' && k.multi && k.price <= 2500, x.keep);
  A(x.x.every(l => l.split('{}').length === 2) && x.o.every(l => !l.includes('{}'))); A(![...x.x, ...x.o].some(l => /สุก|โตแล้ว|เก็บได้/.test(l)), 'ripe crops are never told'); }
const o = q => ({ h: 20, day: 5, have: {}, can: () => true, lv: () => 0, rnd: Math.random, ...q });
A.deepEqual([1, 4, 11, 12, 47, 48, 900].map(G.many), [0, 1, 1, 2, 2, 3, 3]); let a = {}; A.equal(G.come(a, o({ h: 3 })).length, 0); A.equal(a.gv, undefined);
const L = G.come(a, o()); A.equal(L.length, 2); A.notEqual(L[0].f, L[1].f); A.equal(G.come(a, o({ day: 6 })).length, 0, 'they still wait: nobody else comes');
const f = L[0].f, r = G.take(a, f); A(r.q >= 1 && !r.keep); A.equal(a.gv.L.length, 1); A.equal(G.take(a, f), null, 'once'); G.take(a, L[1].f); A.equal(G.come(a, o()).length, 0, 'once a day'); A.equal(G.come(a, o({ day: 6 })).length, 2);
{ const n = {}; for (let i = 0; i < 4000; i++) { const p = {}; for (const g of G.come(p, o({ h: 5, have: { gbench: 4 } }))) n[g.f] = (n[g.f] || 0) + 1; } A(n.joe > 3 * n.may && n.may > 30, 'what stands there decides, the others still come: ' + JSON.stringify(n)); }
{ const p = {}; const [g] = G.come(p, o({ h: 5, have: { gpond: 1 }, can: x => x === 'choei' })); A.equal(g.p, 'gpond'); A.match(G.text(g, 'บ่อปลา'), /บ่อปลา/); A.equal(G.take(p, 'choei').q, 2, 'more where they like it'); }
a = {}; let keep = 0, all = 0; for (let d = 1; d < 400 && !(keep === 9 && all); d++) { for (const g of G.come(a, o({ day: d, h: 60 }))) { const r = G.take(a, g.f); if (r.keep) keep++; if (r.all) all++; } } A.equal(keep, 9); A.equal(all, 1, 'the diamonds once');
console.log('ok   guests: who comes follows the garden, once a day, they wait, a piece on the 5th visit, 💎 once for all nine');
