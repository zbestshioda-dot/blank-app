'use strict';
const assert = require('assert'), I = require('./icugame');
assert.strictEqual(I.kindFor({ k: 'work', bed: 1, icon: '💓' }), 'cpr');
assert.strictEqual(I.kindFor({ k: 'work', bed: 1, icon: '🧵' }), 'surg');
assert.strictEqual(I.kindFor({ k: 'work', icon: '💓' }), null);           // not at the bed
assert.strictEqual(I.kindFor({ k: 'work', bed: 1, icon: '💉' }), 'dose'); assert.strictEqual(I.kindFor({ k: 'work', icon: '🩻' }), 'xray'); assert.strictEqual(I.kindFor({ k: 'work', icon: '📈' }), null);
for (let l = 1; l < 11; l++) { const x = I.make('xray', l, 'x'), d = I.make('dose', l, 'x'), h = I.make('hold', l, 'x'); assert.strictEqual(I.judge(x, { at: x.spots }), 1); assert.strictEqual(I.judge(x, { at: x.spots.map(s => [s[0], 1 - s[1]]) }), 0); assert.strictEqual(I.judge(x, { at: 7 }), 0);
  assert.strictEqual(I.judge(d, { pos: d.zones.map(z => (z[0] + z[1]) / 2) }), 1); assert.ok(d.zones.every(z => z[0] > .3 && z[1] < .95)); assert.strictEqual(I.judge(h, { in: 9 }), 1); assert.strictEqual(I.judge(h, { in: 'x' }), 0); assert.ok(h.zone[1] - h.zone[0] > .15); }
const c = I.make('cpr', 1, 'x'); assert.strictEqual(I.judge(c, { off: Array(12).fill(20) }), 1);
assert.strictEqual(I.judge(c, { off: Array(12).fill(500) }), 0);
assert.strictEqual(I.judge(c, { off: 'junk' }), 0);
assert.strictEqual(I.judge(c, { off: Array(99).fill(0) }), 1);            // extra taps don't count twice
const s = I.make('surg', 3, 'x'); assert.strictEqual(s.zones.length, 4);
for (const z of s.zones) assert.ok(z[0] < z[1] && z[0] >= 0 && z[1] <= 1);
assert.strictEqual(I.judge(s, { pos: s.zones.map(z => (z[0] + z[1]) / 2) }), 1);
assert.strictEqual(I.judge(s, { pos: [NaN, 'a', null, 2] }), 0);
for (const c of I.CASES) assert.ok(c[3].some(r => I.kindFor({ k: r[0], icon: r[3], bed: r[1] === 'bed' })), c[0] + ' has something to do by hand');
for (const c of I.CASES) {   // every case has patients it can happen to: a story about a child has a child in the bed
  assert.ok(c.length === 5 && c[4].length >= 2, c[0]);
  assert.strictEqual(/^เด็ก/.test(c[2]), c[4].every(w => w.startsWith('น้อง')), c[0]);
  assert.ok(c[4].includes(I.patient(c, l => l[l.length - 1])));
}
console.log('ok   icugame: cpr/surgery judge, patients fit their case');
