const assert = require('assert'), V = require('./vip');
assert.strictEqual(V.lvOf(0), 0); assert.strictEqual(V.lvOf(50), 1); assert.strictEqual(V.lvOf(600), 3); assert.strictEqual(V.lvOf(1e6), 5);
const a = { paidThb: 250, gems: 0 };
assert.deepStrictEqual(V.grant(a).map(t => t.lv), [1, 2]); assert.strictEqual(a.gems, 80); assert.strictEqual(a.vipGot, 2);
assert.deepStrictEqual(V.grant(a), []); assert.strictEqual(a.gems, 80);   // only once
a.paidThb = 520; assert.deepStrictEqual(V.grant(a).map(t => t.lv), [3]); assert.strictEqual(a.gems, 230);
a.paidThb = 100; a.gems = 100; assert.strictEqual(V.drop(a), 100); assert.strictEqual(a.gems, 0); assert.strictEqual(a.vipGot, 1);
assert.strictEqual(V.next(100).lv, 2); assert.strictEqual(V.next(99999), null);
const D = 864e5, t = 1e12;
assert.strictEqual(V.renewBonus(t + 2 * D, t), 50); assert.strictEqual(V.renewBonus(t + 5 * D, t), 0); assert.strictEqual(V.renewBonus(t - 1, t), 0);
const b = { card: { until: t + 2 * D }, vipT: t + 10 * D };
assert.deepStrictEqual(V.remind(b, t).map(r => r.k), ['card']); assert.deepStrictEqual(V.remind(b, t), []);
b.card.until += 30 * D; b.vipT = t + D; assert.deepStrictEqual(V.remind(b, t).map(r => r.k), ['vip']);
console.log('vip ok');
