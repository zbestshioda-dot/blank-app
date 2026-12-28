'use strict';
const assert = require('assert'), F = require('./farm');
assert.deepStrictEqual(F.soilCost(30, 3), { seed: 10, cost: 30, energy: 3 });
assert.strictEqual(F.digKey(['gsoil', 'gsoil#d1', 'gsoil#2']), 'gsoil#d2');
assert.ok(F.isDug('gsoil#d3') && !F.isDug('gsoil#3') && !F.isDug('gsoil'));
assert.strictEqual(F.dugCount(['gsoil#d1', 'gsoil#d2', 'gsoil#5']), 2);
const a = {};
let c = F.plantCost(a, 'carrot', 9, 3); assert.deepStrictEqual([c.free, c.cost], [3, 0]);
F.useFree(a, 'carrot', 3); c = F.plantCost(a, 'carrot', 9, 4); assert.deepStrictEqual([c.free, c.cost], [2, 6]);
F.useFree(a, 'carrot', 2); assert.strictEqual(F.freeLeft(a).carrot, 0); assert.strictEqual(F.freeLeft(a).strawberry, 5);
assert.strictEqual(F.plantCost(a, 'rice', 15, 2).free, 0);
const CR = { carrot: { seed: 9 }, durian: { seed: 200 } };
assert.strictEqual(F.shopPrice('hoe', CR), 500); assert.strictEqual(F.shopPrice('sd_carrot', CR), 3); assert.strictEqual(F.shopPrice('sd_durian', CR), 67);
assert.strictEqual(F.shopPrice('sd_toString', CR), 0); assert.strictEqual(F.shopPrice('gold', CR), 0);
const b = { inv: { sd_carrot: 2 }, fseed: { carrot: 1 } };
assert.deepStrictEqual(F.plantFrom(b, 'carrot', 5), { free: 1, bag: 2, n: 3 });
assert.strictEqual(F.plantFrom({ inv: {}, fseed: { rice: 0 } }, 'rice', 4).n, 0);
assert.strictEqual(F.plantFrom({ inv: { sd_rice: 2 }, fseed: { rice: 1 } }, 'rice', F.FIELD_SEEDS).n, 3);   // old big bed: 3 seeds
{ const y = { furniture: ['gsoil', 'gsoil#d1', 'gsoil#d2'], fpos: { gsoil: [9, 1, 2], 'gsoil#d1': [9, 2, 2], 'gsoil#d2': [9, 3, 2] }, ycrops: { gsoil: ['rice', 1], 'gsoil#d1': ['rice', 1], 'gsoil#d2': ['rice', 1] } };   // ⛏️ filling in
  assert.strictEqual(F.fillIn(y, 'gsoil#d1'), false); assert.deepStrictEqual(y.furniture, ['gsoil', 'gsoil#d2']); assert(!y.fpos['gsoil#d1'] && !y.ycrops['gsoil#d1'] && y.ycrops['gsoil#d2']);
  assert.strictEqual(F.fillIn(y, 'gsoil'), true, 'a bought cell is kept'); assert(y.furniture.includes('gsoil')); assert.deepStrictEqual(y.fpos.gsoil, [0]); assert(!y.ycrops.gsoil); }
assert.deepStrictEqual([F.SOW_EN, F.WATER_EN, F.PICK_EN], [1, 1, 1]);
{ const p = {}; assert.deepStrictEqual([0, 700, 19000, 20000, 20700].map(t => F.pickCounts(p, 1e6 + t)), [true, false, false, true, false], 'picking cell by cell is not 60 times the EXP'); }
assert.strictEqual(F.seedsOf({ inv: { sd_carrot: 2 } }, 'carrot'), 7); assert.strictEqual(F.seedsOf({}, 'durian'), 0);   // 🚿 cell by cell only
for (const k of ['gsoil', 'gfield']) { const f = require('./data').FURNITURE[k]; assert(f.nosale && f.field && f.price > 0, k + ' is out of the shops, the ones players own still grow and sell back'); }
assert.strictEqual(F.npcRate({ kind: 'crop' }, .3), .5); assert.strictEqual(F.npcRate({ kind: 'goods' }, .3), .3);   // 🧺 the market pays half for home-grown produce
for (const [id, c] of Object.entries(require('./data').CROPS)) { const it = require('./data').ITEMS[id]; assert(1.5 * it.base * F.CROP_RATE > 1.6 * F.seedPrice(c.seed), id + ' must be worth growing'); }
{ // 👨‍🌾 the hired gardener: a day a press, a week at most, faster but never dearer crops
  const a = {}, t = 1e12, D1 = 864e5; assert(!F.gardOn(a, t)); for (let i = 1; i <= 7; i++) { a.gdn = F.gardMore(a, t); assert.strictEqual(a.gdn, t + i * D1); } assert.strictEqual(F.gardMore(a, t), 0); assert(F.gardOn(a, t) && !F.gardOn(a, a.gdn));
  a.gdn = t - 5; assert.strictEqual(F.gardMore(a, t), t + D1, 'an old hire does not eat the new day');
  const pl = ['rice', t + 1000, 1, 0, 0, 0, t]; F.gardTend(pl, t, 40); assert.strictEqual(pl[1], t + 510); assert.strictEqual(F.grade(pl), 1, 'only the water star'); F.gardTend(pl, t + 9999, 0); assert.strictEqual(pl[1], t + 510); }
console.log('ok   farm: nursery prices, plant from free seeds then the bag');
console.log('ok   farm: soil cost, dug soil keys, free seeds used before paying');
