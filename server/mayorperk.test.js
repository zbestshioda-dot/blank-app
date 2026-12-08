const assert = require('assert'), M = require('./mayorperk');
const V = { cub: {}, mlimo: { mayor: 1 } };
const a = { vehicles: ['cub'] };
assert(M.syncLimo(a, true, V)); assert.deepStrictEqual(a.vehicles, ['cub', 'mlimo']);
assert(!M.syncLimo(a, true, V)); assert.deepStrictEqual(a.vehicles, ['cub', 'mlimo']);   // twice = no duplicate
a.ride = 'mlimo'; assert(M.syncLimo(a, false, V)); assert.deepStrictEqual(a.vehicles, ['cub']); assert.strictEqual(a.ride, '');
const b = {}; assert(!M.syncLimo(b, false, V)); assert.deepStrictEqual(b.vehicles, []);
console.log('ok mayorperk');
