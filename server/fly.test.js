const assert = require('assert'), F = require('./fly');
const adm = a => !!a.adm, a = { adm: 1 }, b = { god: { fly: true } };
assert.equal(F.flying(a, adm), false); assert.equal(F.toggle(a), true); assert.equal(F.flying(a, adm), true);
assert.equal(F.flying(b, adm), false);   // not an admin: never flies
assert.equal(F.toggle(a), false); console.log('ok fly');
