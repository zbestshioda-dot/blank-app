'use strict';
const assert = require('assert'), R = require('./docrun');
const D = Array.from({ length: 9 }, (_, i) => ({ id: 'd' + i, x: i * 12, y: 5 })), from = { x: 0, y: 0 };
for (let n = 0; n < 200; n++) {
  const L = R.offers(D, from, 'd3'); assert.deepEqual(L.map(o => o.k), ['near', 'rush', 'far']);
  assert.equal(new Set(L.map(o => o.dest)).size, 3); assert.ok(!L.some(o => o.dest === 'd3')); assert.ok(L[0].d <= L[1].d && L[1].d <= L[2].d);
}
assert.equal(R.rush({ lim: 40 }, 40), R.RUSH); assert.equal(R.rush({ lim: 40 }, 41), 0); assert.equal(R.rush({}, 1), 0);   // late or not urgent: the normal fee
assert.ok(R.limit(60) > 60 / 3 * 1.3, 'a walk makes it in time');
console.log('ok   docrun: three envelopes, the urgent one in time');
