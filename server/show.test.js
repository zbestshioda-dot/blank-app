'use strict';
const assert = require('assert'), S = require('./show');
const a = { outfits: ['angel'], pets: ['dog', 'cat'], pet: 'cat', vehicles: ['sedan', 'vespa'], ach: ['x1', 'x2', 'x3', 'x4', 'nt'] };
assert.deepEqual(S.view(a, 'police'), { of: 'police', now: 1, pet: 'cat', car: 'sedan', ach: [], bg: 0, wg: 0 });
console.log('ok   nothing picked: the clothes worn now, the pet and car in use');
a.show = { of: '', pet: '', car: '' };
assert.deepEqual([S.view(a, 'police').of, S.view(a, 'police').now, S.view(a, 'police').pet, S.view(a, 'police').car], ['', 0, '', '']);
a.show = { of: 'gone', pet: 'gone', car: 'gone', ach: ['x1', 'gone'] };
assert.deepEqual([S.view(a, 'police').of, S.view(a).pet, S.view(a).car, S.view(a).ach.join()], ['', '', '', 'x1']);
console.log('ok   an old choice stays; a thing no longer owned is not shown');
const b = { ...a, show: undefined };   // a player who never opened the show window
let s = S.pick(b, { of: 'angel' }); assert.equal(s.of, 'angel');
b.show = s; s = S.pick(b, { of: 'admin' }); assert.equal(s.of, 'angel');
s = S.pick(b, { of: 'now' }); assert(!('of' in s)); assert.equal(b.show.of, 'angel');
assert.equal(S.pick(b, { of: '' }).of, '');
assert.equal(S.pick(b, { pet: 'dragon' }).pet, undefined); assert.equal(S.pick(b, { pet: 'dog' }).pet, 'dog'); assert.equal(S.pick(b, { car: '' }).car, '');
assert.equal(S.pick(b, { bg: 99 }).bg, 11); assert.equal(S.pick(b, { bg: -4 }).bg, 0); assert.equal(S.pick(b, { bg: 'x' }).bg, 0);
assert.deepEqual(S.pick(b, { ach: ['x1', 'x1', 'nope', 'nt', 'x2', 'x3', 'x4'] }, id => id !== 'nt').ach, ['x1', 'x2', 'x3']);
console.log('ok   only owned things can be picked, 3 medals, and back to "what I wear now"');
