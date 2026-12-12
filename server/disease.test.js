'use strict';
const assert = require('assert'), Z = require('./disease');
const DZ = { cold: { sym: ['ไอ', 'จาม'], hp: .9 }, flu: { sym: ['ไข้', 'ไอ'], hp: .5 } };
const ALL = Z.allSym(DZ); assert.deepStrictEqual(ALL.sort(), ['จาม', 'ไข้', 'ไอ'].sort());
const v = Z.bedSym(null, 'cold', DZ, ALL, () => 0); assert.strictEqual(v.s.length, 3); assert(v.s.includes('ไข้'));
assert.strictEqual(Z.bedSym(v, 'cold', DZ, ALL), v);                       // same disease: same list
assert.notStrictEqual(Z.bedSym(v, 'flu', DZ, ALL), v);
let log = []; for (let i = 0; i < 45; i++) log = Z.logAdd(log, -5 + i, i % 2); assert.strictEqual(log.length, 40); assert.deepStrictEqual(Z.logAdd([], -3, true), [[0, 1]]);
assert.strictEqual(Z.prod(['cold', 'flu'], DZ, 'hp'), .45); assert.strictEqual(Z.prod(null, DZ, 'hp'), 1); assert.strictEqual(Z.prod(['zz'], DZ, 'hp'), 1);
const t = 1e12, old = { created: t - 4 * 3600e3, earned: 5000 };
assert(Z.canCatch(old, 'cold', DZ, t)); assert(!Z.canCatch(old, 'nope', DZ, t));
assert(!Z.canCatch({ created: t - 1000, earned: 5000 }, 'cold', DZ, t));   // first 3 hours
assert(!Z.canCatch({ ...old, earned: 100 }, 'cold', DZ, t));               // not earned 3000 yet
assert(!Z.canCatch({ ...old, dz: ['cold'] }, 'cold', DZ, t)); assert(!Z.canCatch({ ...old, dz: ['a', 'b', 'c'] }, 'flu', DZ, t));
assert(!Z.canCatch({ ...old, down: 1 }, 'cold', DZ, t)); assert(!Z.canCatch({ ...old, immune: { cold: t + 1 } }, 'cold', DZ, t)); assert(Z.canCatch({ ...old, immune: { cold: t - 1 } }, 'cold', DZ, t));
assert.strictEqual(Z.cured(old, 'cold', t), null);
const c = Z.cured({ dz: ['cold', 'flu'], immune: { flu: 5 } }, 'cold', t); assert.deepStrictEqual(c, { dz: ['flu'], immune: { flu: 5, cold: t + Z.IMMUNE_MS } });
console.log('ok   disease rules');
