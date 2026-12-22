'use strict';
const assert = require('assert'), U = require('./uni'), D = require('./data'), L = D.LICENSES;
for (const [id, l] of Object.entries(L)) if (l.where === 'school' && id !== 'cooking') assert.ok(U.total(id, L) > 0, id + ' gives EXP');
assert.equal(U.total('hs', L), U.classXp('hs', L) * L.hs.classes + U.gradXp('hs', L)); assert.equal(U.total('driving', L), 0); assert.equal(U.gradXp('nope', L), 0);
{ const a = { career: 'police' }; assert.deepEqual(U.give(a, 10), { xp: 10, kept: 0 }); assert.equal(a.uniX, undefined); }
{ const a = { career: 'none' }; U.give(a, 10); assert.deepEqual(U.give(a, 20), { xp: 0, kept: 30 }); assert.equal(U.take(a), 30); assert.equal(U.take(a), 0); assert.deepEqual(U.give(a, 0), { xp: 0, kept: 0 }); }
{ // an old graduate collects once, a new course is never paid twice
  const a = { career: 'chef', licenses: ['hs', 'degree', 'driving'] }; const n = U.owed(a, L); assert.equal(n, U.total('hs', L) + U.total('degree', L));
  assert.equal(U.claim(a, L), n); assert.equal(U.owed(a, L), 0); assert.equal(U.claim(a, L), 0); a.licenses.push('medicine'); U.paid(a, 'medicine'); assert.equal(U.owed(a, L), 0); }
console.log('uni.js ok');
