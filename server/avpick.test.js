'use strict';
const assert = require('assert'), A = require('./avpick');
assert.strictEqual(A.parse({ n: 3, b: 7 }), '3:7');
assert.strictEqual(A.parse({ n: 0, b: 0 }), '0:0');
assert.strictEqual(A.parse({ reset: 1 }), '');
for (const bad of [{ n: 16, b: 0 }, { n: -1, b: 0 }, { n: 1.5, b: 0 }, { n: 1, b: 8 }, { n: '2x', b: 1 }, {}, null]) assert.strictEqual(A.parse(bad), null);
console.log('ok   avpick: 16 pictures × 8 backgrounds, bad input refused, reset to random');
