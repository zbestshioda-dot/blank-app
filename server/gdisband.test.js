const assert = require('assert'), R = require('./gdisband');
const g = { boss: 'b', bank: 10000, mem: { b: { r: 'boss', dn: 1000 }, m1: { dn: 3000 }, m2: { dn: 0 }, m3: {} } };
const r = R.refund(g); assert.deepStrictEqual(r, { b: 1250, m1: 3750 }); assert.strictEqual(Object.values(r).reduce((s, v) => s + v, 0), 5000, 'exactly half');
assert.deepStrictEqual(R.refund({ boss: 'b', bank: 999, mem: { b: {}, x: {} } }), { b: 499 }, 'nobody donated: boss');
assert.deepStrictEqual(R.refund({ boss: 'b', bank: 1, mem: { b: {} } }), {}, 'nothing to give');
const s = R.refund({ boss: 'b', bank: 100, mem: { b: {}, x: { dn: 1 }, y: { dn: 1 }, z: { dn: 1 } } }); assert.strictEqual(Object.values(s).reduce((t, v) => t + v, 0), 50, 'rounding leftover to boss');
let L = R.archive(null, g, 100, 'b'); assert(L.length === 1 && L[0].gone === 100 && L[0].mem.m1.dn === 3000 && L[0] !== g);
L = R.archive(L, { id: 'g2' }, 100 + R.KEEP + 1, 'c'); assert(L.length === 1 && L[0].id === 'g2', 'old copies drop after 30 days');
console.log('ok gdisband');
// revive: id taken → new id, a member now in another gang stays out (boss moves to the vice), HQ down, half the bank
{ const old = { id: 'g5', boss: 'b', bank: 1001, hq: { tx: 1 }, req: ['x'], gone: 9, by: 'b', mem: { b: { r: 'boss' }, v: { r: 'vice' }, m: { r: 'mem' } } };
  const r = R.revive(old, id => id === 'g5', l => l === 'b', () => 'g9');
  assert(r.g.id === 'g9' && r.g.boss === 'v' && r.g.mem.v.r === 'boss' && !r.g.mem.b && r.g.hq === null && r.g.bank === 501 && !r.g.gone && !r.g.req.length && r.lost[0] === 'b' && old.mem.b, 'revived');
  assert(R.revive(old, () => false, () => true, () => 'x').err, 'nobody left'); assert(R.revive(old, () => false, () => false).g.id === 'g5', 'id kept when free'); }
console.log('ok revive');
{ const R = require('./gdisband'); assert(!R.due({}, 9e15) && !R.due({ dis: 100 }, 99) && R.due({ dis: 100 }, 100), 'due'); }
console.log('ok wait');
