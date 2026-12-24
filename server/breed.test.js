'use strict';
// 🥚 pet breeding rules: node server/breed.test.js
const assert = require('assert'), BR = require('./breed'), D = require('./data');
const T = 1e12, full = ids => Object.fromEntries(ids.map(i => [i, { xp: 900, d: {} }]));
const mk = ids => ({ pets: [...ids], petBond: full(ids) });
const P = { ...D.PETS }; for (const k of Object.keys(BR.MIX)) P[k] = P[k] || { name: k, icon: '?', rar: 4, bred: 1 };   // (as if every picture were in)
// parents of the secret mixes exist and may be parents; no two mixes share a pair
const seen = new Set();
for (const [k, [x, y, hint]] of Object.entries(BR.MIX)) { assert(BR.plain(D.PETS[x]) && BR.plain(D.PETS[y]) && hint, k); const s = [x, y].sort().join(); assert(!seen.has(s)); seen.add(s); assert.strictEqual(BR.mixOf(y, x, P), k); }
// who may be a parent: yours, sold for LC, full bond, rested
let a = mk(['tabby', 'rabbit']);
assert.strictEqual(BR.no(a, 'tabby', P, T), ''); assert.strictEqual(BR.no(a, 'corgi', P, T), 'none');
a.petBond.tabby.xp = 899; assert.strictEqual(BR.no(a, 'tabby', P, T), 'lv', 'level 9 is not enough (user-set: the full level)');
const gem = Object.keys(D.PETS).find(k => D.PETS[k].gem), adm = Object.keys(D.PETS).find(k => D.PETS[k].adm);
for (const k of [gem, adm, 'catbun']) assert.strictEqual(BR.no(mk([k]), k, P, T), 'kind', k);
// the fee
assert.strictEqual(BR.fee('tabby', 'rabbit', P), 3000); assert.strictEqual(BR.fee('tabby', 'rabbit', P, 1), 1500); assert.strictEqual(BR.fee('rooster', 'dragon', P), 10000);
// an ordinary egg: something new, never above ★4, never gem / admin / limited / a mix
for (let i = 0; i < 300; i++) {
  a = mk(['panda', 'dragon', 'chick']); BR.lay(a, 'panda', 'dragon', P, T, .99); assert(!a.brd.egg.h); assert.strictEqual(BR.hatch(a, P, T, .5), null, 'too early');
  const r = BR.hatch(a, P, T + BR.HATCH, i / 300), p = P[r.id]; assert(BR.plain(p) && p.rar <= 4, r.id); assert.strictEqual(a.pets.filter(x => x === r.id).length, 1); assert.strictEqual(a.pets.length, 4); assert.strictEqual(BR.lvOf(a, r.id), 3); assert(!a.brd.egg);
  assert.strictEqual(BR.hatch(a, P, T + BR.HATCH, .5), null, 'one egg, one pet');
}
a = mk(['chick', 'duck']); BR.lay(a, 'chick', 'duck', P, T, .9); for (const k of BR.pool(a, 'chick', 'duck', P)) assert(P[k].rar <= 2);
assert.strictEqual(BR.no(a, 'chick', P, T + 1), 'rest'); assert.strictEqual(BR.no(a, 'chick', P, T + BR.REST), '');
// a secret pair: 35 %, for sure on the 4th try; a miss says so
a = mk(['tabby', 'rabbit']); let n = 0;
for (; n < 9; n++) { BR.lay(a, 'rabbit', 'tabby', P, T, .99); const r = BR.hatch(a, P, T + BR.HATCH, .2); if (r.mix) { assert.strictEqual(r.id, 'catbun'); break; } assert.strictEqual(r.near, 1); }
assert.strictEqual(n, 3, 'the 4th try is sure'); assert(!a.brd.try.catbun);
BR.lay(a, 'tabby', 'rabbit', P, T, 0); assert(!a.brd.egg.h, 'owned already: an ordinary egg');
a = mk(['tabby', 'rabbit']); BR.lay(a, 'tabby', 'rabbit', P, T, .34); assert.strictEqual(a.brd.egg.h, 'catbun'); assert(!JSON.stringify(BR.view(a)).includes('catbun'), 'the page never learns what is inside');
// no picture in the game yet = no secret
a = mk(['tabby', 'rabbit']); const Q = { ...P }; delete Q.catbun; BR.lay(a, 'tabby', 'rabbit', Q, T, 0); assert(!a.brd.egg.h);
// everything owned: known before paying; if it runs dry while it hatches = money back
a = mk(Object.keys(P)); assert(!BR.worth(a, 'chick', 'duck', P)); BR.lay(a, 'chick', 'duck', P, T, .5, { paid: 3000 }); assert.deepStrictEqual(BR.hatch(a, P, T + BR.HATCH, .5), { back: 3000 });
// with a friend: only your own pet rests
a = mk(['tabby']); BR.lay(a, 'tabby', 'rabbit', P, T, .99, { mine: ['tabby'], w: 'x' }); assert.deepStrictEqual(Object.keys(a.brd.rest), ['tabby']); assert.strictEqual(BR.view(a).egg.w, 'x');
// a player from before: nothing breaks
assert.strictEqual(BR.view({}), 0); assert.strictEqual(BR.hatch({}, P, T, 0), null); assert.strictEqual(BR.no({}, 'tabby', P, T), 'none');
console.log('ok breed: full bond only, secrets, friends, money back');
