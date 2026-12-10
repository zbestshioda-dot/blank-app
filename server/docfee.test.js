const assert = require('assert'), F = require('./docfee');
assert.strictEqual(F.fee('300'), 300); assert.strictEqual(F.fee(-5), 0); assert.strictEqual(F.fee(99999), 1000); assert.strictEqual(F.fee('x'), 0); assert.strictEqual(F.fee(12.9), 12);
console.log('ok   fee is a whole number 0-1000');
const pt = { money: 500 };
assert.ok(!F.ok(pt, 7, 0)); F.agree(pt, 7, 300, 1000);
assert.ok(F.ok(pt, 7, 2000)); assert.ok(!F.ok(pt, 8, 2000)); assert.ok(!F.ok(pt, 7, 1000 + F.TTL));
console.log('ok   only the doctor who agreed, only for 30 min');
assert.strictEqual(F.take(pt), 300); assert.strictEqual(pt.money, 200); assert.strictEqual(F.take(pt), 200); assert.strictEqual(pt.money, 0);
console.log('ok   pays the agreed fee, never more than they have');
