'use strict';
// node server/hop.test.js — hop on a friend's ride with no asking; the driver flings passengers off
const assert = require('node:assert/strict');
const { seatsOf, hopWhy, flingTo, NEAR } = require('./hop');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const V = { moto: { kind: 'moto' }, escoot: { kind: 'moto' }, van: { kind: 'car' }, sedan: { kind: 'car' }, sports: { kind: 'car' }, heli: { kind: 'heli' } };
T('seats per vehicle', () => { assert.equal(seatsOf(V, 'moto'), 1); assert.equal(seatsOf(V, 'escoot'), 0); assert.equal(seatsOf(V, 'van'), 5); assert.equal(seatsOf(V, 'sedan'), 3); assert.equal(seatsOf(V, 'sports'), 1); assert.equal(seatsOf(V, 'heli'), 0); assert.equal(seatsOf(V, 'nope'), 0); });
const ok = { seats: 1, taken: 0, far: 1, busy: false, driverBusy: false };
T('free seat, close by: hop on, no asking', () => assert.equal(hopWhy(ok), ''));
T('no seat / full / far / busy', () => {
  assert.equal(hopWhy({ ...ok, seats: 0 }), 'noseat'); assert.equal(hopWhy({ ...ok, taken: 1 }), 'full');
  assert.equal(hopWhy({ ...ok, far: NEAR + .1 }), 'far'); assert.equal(hopWhy({ ...ok, busy: true }), 'busy'); assert.equal(hopWhy({ ...ok, driverBusy: true }), 'gone');
});
T('flung passengers land apart, beside the driver', () => { const a = flingTo(10, 10, 0), b = flingTo(10, 10, 1); assert.notDeepEqual(a, b); assert.ok(Math.hypot(a.x - 10, a.y - 10) < 2); });
