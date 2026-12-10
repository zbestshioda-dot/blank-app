'use strict';
const assert = require('assert'), { knock, N, GAP } = require('./adminroom');
let k = null, r;
for (let i = 1; i < N; i++) { r = knock(k, i * 1000); assert.equal(r.open, false); assert.equal(r.n, i); k = r.k; }
r = knock(k, N * 1000); assert.equal(r.open, true); assert.equal(r.k, null);
console.log('ok   10 quick knocks open the room');
r = knock({ n: 9, t: 0 }, GAP + 1); assert.equal(r.open, false); assert.equal(r.n, 1);
console.log('ok   a slow knock starts over');

assert.equal(require('./adminroom').gemsFor(1), 50); assert.equal(require('./adminroom').gemsFor(2), 25); assert.equal(require('./adminroom').gemsFor(3), 10); assert.equal(require('./adminroom').gemsFor(4), 1); assert.equal(require('./adminroom').gemsFor(500), 1);
console.log('ok   admin room finders: 50, 25, 10, then 1');
