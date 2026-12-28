'use strict';
const assert = require('assert'), DR = require('./dayrows'), day = d => d;
const P = [{ created: 100, seen: [100, 101, 107, 190] }, { created: 190, seen: [190, 191] }, { created: 40, lastLogin: null }], O = [{ st: 'paid', paidT: 185, thb: 99, l: 'a' }, { st: 'paid', paidT: 185, thb: 1, l: 'a' }, { st: 'review', paidT: 185, thb: 500, l: 'b' }];
const S = DR.rows(P, O, day, 200, 30), n = DR.far(P, 200), H = DR.rows(P, O, day, 200, n);
assert.strictEqual(S.d0, 171); assert.strictEqual(S.newN[190 - 171], 1); assert.strictEqual(S.active[19], 2); assert.strictEqual(S.d1[19], 100); assert.strictEqual(S.thb[14], 100); assert.strictEqual(S.payers[14], 1);
assert.strictEqual(n, 101); assert.strictEqual(H.d0, 100); assert.strictEqual(H.newN[0], 1); assert.strictEqual(H.d7[0], 100);
for (const k of ['newN', 'active', 'd1', 'd7', 'thb', 'payers']) assert.deepStrictEqual(H[k].slice(-30), S[k], k + ': the long row ends in the short one');
assert.strictEqual(DR.far([], 200), 30); assert.strictEqual(DR.far([{ seen: [1] }], 200), DR.FAR);
console.log('ok   day rows: 30 days and the long look back agree');
