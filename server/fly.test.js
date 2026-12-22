const assert = require('assert'), F = require('./fly');
const adm = a => !!a.adm, a = { adm: 1 }, b = { god: { fly: true } };
assert.equal(F.flying(a, adm), false); assert.equal(F.toggle(a), true); assert.equal(F.flying(a, adm), true);
assert.equal(F.flying(b, adm), false);   // not an admin: never flies
assert.equal(F.winged(a, adm), true);   // in the air the wings are out
assert.equal(F.toggle(a), false); assert.equal(F.winged(a, adm), false); assert.equal(F.wear(a), true); assert.equal(F.winged(a, adm), true);   // on the ground: only when worn
assert.equal(F.winged({ god: { wings: true } }, adm), false); assert.equal(F.wear(a), false); console.log('ok fly');
