const assert = require('assert'), R = require('./gdisband');
const g = { boss: 'b', bank: 10000, mem: { b: { r: 'boss', dn: 1000 }, m1: { dn: 3000 }, m2: { dn: 0 }, m3: {} } };
const r = R.refund(g); assert.deepStrictEqual(r, { b: 1250, m1: 3750 }); assert.strictEqual(Object.values(r).reduce((s, v) => s + v, 0), 5000, 'exactly half');
assert.deepStrictEqual(R.refund({ boss: 'b', bank: 999, mem: { b: {}, x: {} } }), { b: 499 }, 'nobody donated: boss');
assert.deepStrictEqual(R.refund({ boss: 'b', bank: 1, mem: { b: {} } }), {}, 'nothing to give');
const s = R.refund({ boss: 'b', bank: 100, mem: { b: {}, x: { dn: 1 }, y: { dn: 1 }, z: { dn: 1 } } }); assert.strictEqual(Object.values(s).reduce((t, v) => t + v, 0), 50, 'rounding leftover to boss');
let L = R.archive(null, g, 100, 'b'); assert(L.length === 1 && L[0].gone === 100 && L[0].mem.m1.dn === 3000 && L[0] !== g);
L = R.archive(L, { id: 'g2' }, 100 + R.KEEP + 1, 'c'); assert(L.length === 1 && L[0].id === 'g2', 'old copies drop after 30 days');
console.log('ok gdisband');
