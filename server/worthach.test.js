'use strict';
const assert = require('assert');
const { shouldTrack } = require('./worthach');
const A = [{ id: 'gen2', stat: 'worth', n: 100000 }, { id: 'gen7', stat: 'worth', n: 1000000 }, { id: 'x', stat: 'fish', n: 5 }];
// after the 100k title the 1M title must still progress
assert.strictEqual(shouldTrack({ ach: ['gen2'], stats: { worth: 150000 } }, 400000, A), true);
// both owned: nothing to track
assert.strictEqual(shouldTrack({ ach: ['gen2', 'gen7'] }, 5000000, A), false);
// brand-new player with little money still has progress shown (worth grew)
assert.strictEqual(shouldTrack({ ach: [], stats: { worth: 1000 } }, 2000, A), true);
// worth did not grow and below every target: skip (no needless writes)
assert.strictEqual(shouldTrack({ ach: [], stats: { worth: 5000 } }, 3000, A), false);
console.log('ok worthach');
