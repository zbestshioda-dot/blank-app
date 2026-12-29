'use strict';
// 🐟 dishes that take any common fish: which ones go in the pot, what is kept back, what comes home after a restart
const assert = require('assert'), fs = require('fs'), path = require('path'), D = require('./data'), A = require('./anyfish')(D.ANY), I = D.ITEMS, K = require('./kitchen');
const R = id => D.RECIPES.find(r => r.id === id), any = D.RECIPES.filter(r => Object.keys(r.in).some(k => D.ANY[k]));
assert.strictEqual(any.length, 5);
for (const [g, o] of Object.entries(D.ANY)) for (const id of o.ids) { const it = I[id]; assert(it && it.kind === 'fish' && it.base <= 160 && !it.set && !it.temple && !it.nosell, `${g}: ${id} is no common fish`); }
for (const r of D.RECIPES) for (const k of [...Object.keys(r.in), ...Object.keys(r.ops)]) assert(I[k] || D.ANY[k], r.id + ' ' + k);
for (const r of any) { assert(I[r.id] && fs.existsSync(path.join(__dirname, '../public/assets/dish', r.id + '.webp')), r.id); assert(r.catch, 'never a customer order: the kitchen sells no fish'); }
console.log('ok   5 dishes with a picture, only common fish in the groups');
const bag = { bonito: 2, sfish: 1, carp: 1, rice: 9, koi: 3, r_egg: 5 };
let t = A.take(R('fish_garlic'), bag, 1, I); assert.deepStrictEqual(t.used, { sfish: 1, carp: 1, rice: 1 }); assert.strictEqual(t.comps[0][0], 'sfish'); assert.strictEqual(t.comps[0][2], 'any_fish'); assert.strictEqual(t.comps[1][2], '');
t = A.take(R('fish_garlic'), bag, 1, I, ['sfish', 'carp']); assert.deepStrictEqual(t.used, { bonito: 2, rice: 1 }, 'kept back = never touched');
assert.strictEqual(A.take(R('fish_ball'), bag, 2, I), null, 'four common fish are not six; koi never count'); assert.strictEqual(A.take(R('fish_garlic'), bag, 1, I, ['sfish', 'carp', 'bonito']), null);
assert(A.can(R('fish_congee'), bag, I) && !A.can(R('sea_grill'), bag, I)); console.log('ok   the cheapest first, what is kept back stays, rare fish never');
assert.deepStrictEqual(A.back({ rid: 'fish_garlic', n: 1, used: { sfish: 2, rice: 1 } }, R('fish_garlic')), { sfish: 2, rice: 1 }); assert.deepStrictEqual(A.back({ rid: 'fried_rice', n: 3 }, R('fried_rice')), { rice: 6 }, 'an order from before the update');
assert.deepStrictEqual(A.no([1, 'sfish', null]), ['sfish']); assert.deepStrictEqual(A.no('x'), []); console.log('ok   a restart gives back the very fish that went in');
{ const c = { rid: 'fish_congee', hand: -1, comps: [{ ing: 'sfish', any: 'any_fish', ops: ['boil'], k: 0, at: 'pot', burnt: true }] };
  const r = K.use(c, 'pot', { t: 0, item: i => I[i], has: i => i === 'carp', other: () => 'carp', grillMax: 3 }); assert(r.use === 'carp' && c.comps[0].ing === 'carp' && r.say.includes(I.sfish.name)); c.comps[0].burnt = true; c.comps[0].at = 'pot';
  assert(K.use(c, 'pot', { t: 0, item: i => I[i], has: () => false, other: () => undefined, grillMax: 3 }).fail); } console.log('ok   a burnt fish: another one will do');
