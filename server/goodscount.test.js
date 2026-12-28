'use strict';
// 📦 node server/goodscount.test.js: how many goods the town has in hand
const assert = require('assert'), GC = require('./goodscount'), D = require('./data');
const L = [{ login: 'Aa', d: 1, inv: { wood: 100, cloth: 3, fried_rice: 2, tomyum: 1, bread: 5, gr_templeboy_1: 1, nosuch: 9, constructor: 4 }, listings: [{ item: 'wood', qty: 20 }] },
  { login: 'Bb', d: 1, inv: { wood: 10, shell: 2.9, cloth: -5, crystal: NaN } }, { login: 'Cc', d: 0, inv: { wood: 1000 } }, { login: 'Dd', d: 1 }];
const stall = a => a.login === 'Bb' ? { items: [{ item: 'wood', qty: 5 }] } : null, V = GC.view(L, a => a.d, stall, { '2026-12-27': { st: { wood: 1100 } }, '2026-12-26': {}, '2026-12-28': { st: GC.stock(L, stall) } }), r = k => V.rows.find(x => x.k === k);
assert.deepStrictEqual([r('wood').all, r('wood').act, r('wood').n, r('wood').top, r('wood').cap], [1135, 135, 2, 120, 55], 'bag + market + stall; cap = 40 a person');
assert.deepStrictEqual([r('cloth').act, r('shell').act, r('meal').act, r('snack').act, r('crystal').act], [3, 2, 3, 5, 0]); assert.deepStrictEqual(r('wood').d, [1100, 1135]); assert.strictEqual(V.wN, 3);
assert(!/Aa|Bb|Cc|Dd|login/.test(JSON.stringify(V)), 'never who');
for (const [k, , f] of GC.ROWS) assert(Object.keys(D.ITEMS).some(f), 'nothing counts for ' + k);
const many = Array.from({ length: 3000 }, (_, i) => ({ login: 'p' + i, inv: Object.fromEntries(Object.keys(D.ITEMS).slice(0, 200).map(x => [x, 3])) })), t = Date.now(); GC.stock(many, () => null); assert(Date.now() - t < 1500, 'quick enough for the tick');
console.log('ok   goods in town: bag + market + stall, sums only,', Date.now() - t, 'ms for 3000 full bags');
