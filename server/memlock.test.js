'use strict';
const assert = require('assert'), M = require('./memlock');
const ok = (c, t) => { assert.ok(c, t); console.log('ok  ', t); }, eq = (a, b, t) => { assert.deepStrictEqual(a, b, t); console.log('ok  ', t); };
eq(M.marks([0, 1, 2, 3], [0, 2, 1, 5]), [2, 1, 1, 0], 'right place, other place, not there');
eq(M.marks([0, 0, 1, 2], [0, 3, 0, 0]), [2, 0, 1, 0], 'a symbol is not counted more often than it is in the code');
eq(M.marks([4, 1, 4, 4], [1, 4, 4, 1]), [1, 1, 2, 0], 'the right place counts first');
{ const b = M.open(() => 3); ok(!M.guess(b, [3, 3, 3]) && !M.guess(b, [3, 3, 3, 9]) && !M.guess(b, 'x') && b.left === M.TRIES, 'odd messages cost no try');
  M.guess(b, [1, 2, 0, 3]); ok(M.view(b).ans === null && !JSON.stringify(M.view(b)).includes('code'), 'the code stays here while you play');
  ok(M.guess(b, [3, 3, 3, 3]).won && !M.guess(b, [3, 3, 3, 3]), 'opened once, not paid twice'); }
{ const b = M.open(() => 1); for (let i = 0; i < M.TRIES; i++) M.guess(b, [0, 0, 0, 0]); ok(!M.guess(b, [1, 1, 1, 1]) && M.view(b).ans.join() === '1,1,1,1', 'out of tries: the answer is shown, no late win'); }
