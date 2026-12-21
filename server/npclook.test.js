'use strict';
const assert = require('assert'), D = require('./data.js'), N = require('./npclook.js');
const a = N.vary({ hair: 'black' }, '-1พี่โจ้', 'm'), b = N.vary({ hair: 'black' }, '-1พี่โจ้', 'm');
assert.deepEqual(a, b);   // same NPC, same look
for (const k of ['hs', 'face', 'skin']) assert.ok(D.LOOKS[k][a[k]], k);
assert.equal(N.vary({ hs: 'afro', face: 'f3', skin: 'dark' }, 'x', 'm').hs, 'afro');   // keeps what it has
const seen = new Set(); for (let i = 0; i < 40; i++) { const l = N.vary({}, 'npc' + i, i % 2 ? 'f' : 'm'); seen.add(l.hs + l.face + l.skin); }
assert.ok(seen.size > 30, 'looks differ');
for (const g of ['m', 'f']) for (let i = 0; i < 60; i++) { const l = N.vary({}, 's' + i, g); assert.ok(D.LOOKS.hs[l.hs] && D.LOOKS.face[l.face] && D.LOOKS.skin[l.skin]); }
console.log('ok   npc looks: own hair style / face / skin per NPC, stable');
