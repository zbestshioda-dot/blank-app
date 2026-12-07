const assert = require('assert'), R = require('./wwride');
const ww = { ph: 'on', wolves: new Set([1]), alive: new Set([2]) };
assert(R.rideBlock(ww, 1).includes('หมาป่าขี่'));
assert(R.rideBlock(ww, 2).includes('วิ่งหนี'));
assert.strictEqual(R.rideBlock(ww, 3), '');
assert.strictEqual(R.rideBlock({ ...ww, ph: 'warn' }, 2), '');
assert.strictEqual(R.rideBlock(null, 2), '');
console.log('ok wwride');
