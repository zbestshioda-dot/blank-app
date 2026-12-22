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
assert.deepStrictEqual(F.plantFrom(b, 'carrot', 5), { free: 1, bag: 2, n: 3, energy: 3 });
assert.strictEqual(F.plantFrom({ inv: {}, fseed: { rice: 0 } }, 'rice', 4).n, 0);
assert.strictEqual(F.plantFrom({ inv: { sd_rice: 2 }, fseed: { rice: 1 } }, 'rice', F.FIELD_SEEDS).n, 3);   // old big bed: 3 seeds
assert.deepStrictEqual([1, 4, 12, 60].map(F.waterCost), [5, 5, 10, 48]);   // 🚿 one cell by hand, a whole bed from the bed card
assert.strictEqual(F.npcRate({ kind: 'crop' }, .3), .5); assert.strictEqual(F.npcRate({ kind: 'goods' }, .3), .3);   // 🧺 the market pays half for home-grown produce
for (const [id, c] of Object.entries(require('./data').CROPS)) { const it = require('./data').ITEMS[id]; assert(1.5 * it.base * F.CROP_RATE > 1.6 * F.seedPrice(c.seed), id + ' must be worth growing'); }
console.log('ok   farm: nursery prices, plant from free seeds then the bag');
console.log('ok   farm: soil cost, dug soil keys, free seeds used before paying');
