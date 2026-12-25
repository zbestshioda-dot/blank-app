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
assert.notStrictEqual(R.answer(p, { l: 'e', n: 'E' }, { s: '  ', n: 0 }, 7), '');                 // nothing said
assert.strictEqual(R.answer(p, { l: 'e', n: 'E' }, { s: ' อยากได้ชั้นหนังสือ\u0000 ' }, 7), ''); assert.strictEqual(R.pending(L, 'e'), null);   // words without a vote count as an answer
assert.strictEqual(R.answer(p, { l: 'b', n: 'B' }, { s: 'x'.repeat(900), n: 1 }, 8), '');
assert.strictEqual(R.view(p, 'e').say, 'อยากได้ชั้นหนังสือ'); assert.strictEqual(R.view(p, 'a').say, ''); assert(!JSON.stringify(R.view(p, 'a')).includes('ชั้นหนังสือ'), 'players never see what others typed');
assert.deepStrictEqual(R.full(p, 'a').says.map(s => [s.l, s.v, s.s.length]), [['b', 1, 300], ['e', 0, 18]]); assert.strictEqual(R.tally(p).total, 2);
p.open = false; assert.notStrictEqual(R.answer(p, { l: 'e' }, { s: 'hi' }, 9), ''); assert.notStrictEqual(R.vote(p, 'd', 1), ''); assert.strictEqual(R.pending(L, 'd'), null);
for (let i = 2; i < 30; i++) R.make(L, 'คำถาม ' + i, i, i);
assert.strictEqual(L.length, 20);
console.log('ok   review');
