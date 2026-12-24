'use strict';
const assert = require('assert'), C = require('./calendar'), F = require('./fest'), D = require('./data');
const at = s => Date.parse(s + '+07:00'), ids = t => C.fests(D.FESTS, F.range, at(t)).map(f => f.id);
assert.deepStrictEqual(ids('2026-12-23T12:00:00'), ['newyear', 'cny', 'valentine']);            // soonest first
assert.strictEqual(ids('2027-01-02T23:00:00')[0], 'newyear'); assert.strictEqual(ids('2027-01-03T00:00:01')[0], 'cny');   // still there on its last day, gone after it
const L = C.fests([{ id: 'lk', icon: '🏮', name: 'x', start: at('2026-11-21T00:00:00'), end: at('2026-11-30T00:00:00') }], F.range, at('2026-11-25T00:00:00')); assert.strictEqual(L.length, 1); assert.strictEqual(L[0].text, '');
assert.strictEqual(C.fests([{ id: 'lk', start: at('2026-11-21T00:00:00'), end: at('2026-11-30T00:00:00') }], F.range, at('2026-12-01T00:00:00')).length, 0);
for (const w of [1, 2, 4]) for (const wk of ['2026-12-21', '2026-12-28', '2027-01-04']) { const e = C.electEnd(wk, w), left = (e - at(wk + 'T00:00:00')) / 864e5; assert(left >= 7 && left <= 7 * w && left % 7 === 0, wk + ' ' + w); }
assert.strictEqual(C.electEnd('2026-12-21', 1), at('2026-12-28T00:00:00'));
console.log('ok   calendar: festivals ahead, when the election closes');
