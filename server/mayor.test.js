const assert = require('assert'), M = require('./mayor');
const c = { rep: 0 };
assert.strictEqual(M.repGain(c, 'trash', 1, 'd1'), 0);            // .05 → nothing yet
assert.strictEqual(M.repGain(c, 'donated', 1, 'd1'), 1); assert.strictEqual(c.rep, 1);
assert.strictEqual(M.repGain(c, 'zsurvive', 5, 'd1'), 5); assert.strictEqual(c.rep, 6);   // capped at REP_DAY
assert.strictEqual(M.repGain(c, 'donated', 1, 'd1'), 0);
assert.strictEqual(M.repGain(c, 'donated', 1, 'd2'), 1);           // new day
assert.strictEqual(M.repGain(c, 'nope', 1, 'd2'), 0);
const cands = { a: { n: 'A', rep: 5, t: 2 }, b: { n: 'B', rep: 0, t: 1 }, z: { n: 'Z', rep: 99, t: 0 } };
assert.strictEqual(M.pickWinner(cands, { a: 1, b: 1, z: 0 }, null).l, 'a');   // no votes = out
assert.strictEqual(M.pickWinner({ a: { rep: 0, t: 2 }, b: { rep: 0, t: 1 } }, { a: 1, b: 1 }, null).l, 'b');   // tie → earlier
assert.strictEqual(M.pickWinner(cands, { a: 1, b: 1 }, { l: 'a', terms: 2 }).l, 'b');   // term limit
assert.strictEqual(M.pickWinner(cands, {}, null), null);
assert.strictEqual(M.runBlock('x', 9, 1e6, {}, null), '');
assert(M.runBlock('x', 7, 1e6, {}, null)); assert(M.runBlock('a', 9, 1e6, cands, null));
assert(M.runBlock('x', 9, 1e6, {}, { l: 'x', terms: 2 })); assert(M.runBlock('x', 9, 10, {}, null));
console.log('ok mayor');
