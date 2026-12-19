'use strict';
const assert = require('assert'), B = require('./board'), D = require('./data');
for (const t of B.TIERS) { assert.strictEqual(B.POOL[t].length, 3); for (const q of B.POOL[t]) assert.ok(D.ITEMS[q.item], 'item exists: ' + q.item); }
const d = '2026-12-19';
assert.deepStrictEqual(B.pickDay(d), B.pickDay(d));
B.pickDay(d).forEach((id, i) => assert.ok(B.POOL[B.TIERS[i]].some(q => q.id === id)));
const a = { name: 'x', inv: {} };
let v = B.view(a, d); assert.strictEqual(v.alert, 1); assert.strictEqual(v.n, 0);
assert.ok(B.turnIn(a, 0, d).err);                     // not taken yet
B.accept(a, 0, d); const q = B.quest(a.bb.q[0]);
assert.ok(/ยังไม่ครบ/.test(B.turnIn(a, 0, d).err));
a.inv[q.item] = q.n; const r = B.turnIn(a, 0, d); assert.strictEqual(r.money, q.money); assert.strictEqual(r.n, q.n);
assert.ok(B.turnIn(a, 0, d).err, 'double claim refused');
assert.ok(B.reroll(a, 0, d).err, 'done card cannot be swapped');
const old = a.bb.q[1]; assert.ok(B.reroll(a, 1, d).ok); assert.notStrictEqual(a.bb.q[1], old); assert.ok(B.reroll(a, 2, d).err, 'one free swap a day');
assert.ok(B.claimBox(a, d).err);
for (const i of [1, 2]) { B.accept(a, i, d); const qq = B.quest(a.bb.q[i]); a.inv[qq.item] = qq.n; assert.ok(!B.turnIn(a, i, d).err); }
assert.strictEqual(B.claimBox(a, d).gems, B.BOX.gems); assert.ok(B.claimBox(a, d).err);
assert.strictEqual(B.view(a, d).alert, 0);
B.today(a, '2026-12-20'); assert.deepStrictEqual(a.bb.done, [0, 0, 0]);   // new day, fresh board
console.log('ok   board: daily cards, take, hand in once, one free swap, bonus box, new day resets');
