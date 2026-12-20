'use strict';
const test = require('node:test'), assert = require('node:assert');
const L = require('./looks.js');
test('barber sells hair + faces only', () => {
  assert.ok(L.soldAt('barber', 'hair')); assert.ok(L.soldAt('barber', 'face')); assert.ok(!L.soldAt('barber', 'shirt'));
  assert.ok(L.soldAt('fashion', 'shirt')); assert.ok(!L.soldAt('fashion', 'face'));
});
test('faces: first sheet free, the rest paid', () => {
  for (let i = 0; i <= 8; i++) assert.ok(L.freeFace('f' + i));
  assert.ok(!L.freeFace('f9')); assert.ok(!L.freeFace('f24')); assert.ok(!L.freeFace('zz'));
  assert.equal(L.startFace('f5'), 'f5'); assert.equal(L.startFace('f12'), 'f0'); assert.equal(L.startFace(undefined), 'f0');
  assert.ok(L.freeLook('face', 'f3')); assert.ok(!L.freeLook('face', 'f20')); assert.ok(L.freeLook('skin', 'dark'));
  assert.ok(L.freeHs('pony')); assert.ok(L.freeHs('m_spiky')); assert.ok(!L.freeHs('afro')); assert.ok(!L.freeHs('zz'));
  assert.equal(L.startHs('swept'), 'swept'); assert.equal(L.startHs('afro'), undefined); assert.ok(L.soldAt('barber', 'hs'));
});
