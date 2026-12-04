const assert = require('assert'); const B = require('./bots');
assert.strictEqual(B.want(B.FEW, 5), 0);
assert.strictEqual(B.want(20, 4), 0);
assert.strictEqual(B.want(1, 4), 4);
for (let i = 0; i < 200; i++) { const w = B.want(0, 0); assert(w >= 3 && w <= 6); }
for (let i = 0; i < 200; i++) { const s = B.style(['cub', 'mini']); assert(['', 'cub', 'mini'].includes(s.veh)); }
assert.strictEqual(B.style([]).veh, '');
console.log('bots ok');
