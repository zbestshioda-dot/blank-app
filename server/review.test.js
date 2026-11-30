'use strict';
const assert = require('assert'), R = require('./review');
const L = [];
assert.strictEqual(typeof R.make(L, ' a ', 1, 0), 'string');                 // too short
const p = R.make(L, 'ระบบจัดบ้านใหม่เป็นยังไง', 1, 5);
assert.strictEqual(p.q, 'ระบบจัดบ้านใหม่เป็นยังไง'); assert.strictEqual(L.length, 1);
assert.strictEqual(R.pending(L, 'a'), p);
assert.strictEqual(R.vote(p, 'a', 4), ''); assert.strictEqual(R.vote(p, 'b', 2), '');
assert.notStrictEqual(R.vote(p, 'c', 5), ''); assert.notStrictEqual(R.vote(p, 'c', 0), '');
assert.strictEqual(R.vote(p, 'a', 3), '');                                     // changes the vote, still one
assert.deepStrictEqual(R.tally(p), { c: [0, 1, 1, 0], total: 2, avg: 2.5 });
assert.strictEqual(R.pending(L, 'a'), null);
assert.strictEqual(R.view(p, 'a').mine, 3);
p.open = false; assert.notStrictEqual(R.vote(p, 'd', 1), ''); assert.strictEqual(R.pending(L, 'd'), null);
for (let i = 2; i < 30; i++) R.make(L, 'คำถาม ' + i, i, i);
assert.strictEqual(L.length, 20);
console.log('ok   review');
