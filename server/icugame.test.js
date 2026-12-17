'use strict';
const assert = require('assert'), I = require('./icugame');
assert.strictEqual(I.kindFor({ k: 'work', bed: 1, icon: '💓' }), 'cpr');
assert.strictEqual(I.kindFor({ k: 'work', bed: 1, icon: '🧵' }), 'surg');
assert.strictEqual(I.kindFor({ k: 'work', icon: '💓' }), null);           // not at the bed
assert.strictEqual(I.kindFor({ k: 'work', bed: 1, icon: '💉' }), null);
const c = I.make('cpr', 1, 'x'); assert.strictEqual(I.judge(c, { off: Array(12).fill(20) }), 1);
assert.strictEqual(I.judge(c, { off: Array(12).fill(500) }), 0);
assert.strictEqual(I.judge(c, { off: 'junk' }), 0);
assert.strictEqual(I.judge(c, { off: Array(99).fill(0) }), 1);            // extra taps don't count twice
const s = I.make('surg', 3, 'x'); assert.strictEqual(s.zones.length, 4);
for (const z of s.zones) assert.ok(z[0] < z[1] && z[0] >= 0 && z[1] <= 1);
assert.strictEqual(I.judge(s, { pos: s.zones.map(z => (z[0] + z[1]) / 2) }), 1);
assert.strictEqual(I.judge(s, { pos: [NaN, 'a', null, 2] }), 0);
console.log('ok   icugame: cpr/surgery judge');
