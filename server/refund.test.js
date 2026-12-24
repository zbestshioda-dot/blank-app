'use strict';
// node server/refund.test.js — admin refunds of mistaken outfit / pet buys
const assert = require('node:assert/strict');
const { refund, buys, gardenBack } = require('./refund');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const O = { suit: { name: 'สูท', price: 5000 }, angel: { name: 'เทวดา', gems: 100 }, free: { name: 'ฟรี' } };
const P = { runeturtle: { name: 'เต่ารูน', gem: 350 }, shiba: { name: 'ชิบะ', price: 2000 } };
T('gem pet: taken back, gems returned, unsummoned, name cleared', () => {
  const x = { pets: ['runeturtle', 'shiba'], pet: 'runeturtle', pnames: { runeturtle: 'รูน' }, gems: 10 };
  assert.deepEqual(refund(x, 'pet:runeturtle', O, P), { name: 'เต่ารูน', gems: 350, price: 0 });
  assert.deepEqual(x.pets, ['shiba']); assert.equal(x.pet, ''); assert.equal(x.gems, 360); assert.equal(x.pnames.runeturtle, undefined);
});
T('LC pet: price to give back, gems untouched', () => { const x = { pets: ['shiba'], gems: 5 }; assert.equal(refund(x, 'pet:shiba', O, P).price, 2000); assert.equal(x.gems, 5); });
T('outfit still works', () => { const x = { outfits: ['angel'], outfit: 'angel' }; assert.equal(refund(x, 'angel', O, P).gems, 100); assert.equal(x.outfit, ''); });
T('not owned / free: error text, nothing changed', () => {
  const x = { pets: [], outfits: ['free'], gems: 0 };
  assert.equal(typeof refund(x, 'pet:runeturtle', O, P), 'string'); assert.equal(typeof refund(x, 'free', O, P), 'string'); assert.deepEqual(x.outfits, ['free']);
});
T('list has outfits + pets', () => assert.deepEqual(buys({ outfits: ['suit', 'free'], pets: ['runeturtle'] }, O, P).map(b => b[0]), ['suit', 'pet:runeturtle']));
T('gem car: taken back, off the road, gems returned', () => {
  const V = { phantom: { name: 'แฟนธอม', gem: 400 } }, x = { vehicles: ['phantom'], ride: 'phantom', gems: 0 };
  assert.equal(refund(x, 'car:phantom', O, P, V).gems, 400); assert.deepEqual(x.vehicles, []); assert.equal(x.ride, ''); assert.equal(x.gems, 400);
  assert.deepEqual(buys({ vehicles: ['phantom'] }, O, P, V).map(b => b[0]), ['car:phantom']);
});
T('won from the gacha machine: not on the list, no gems back', () => {
  const x = { outfits: ['angel'], pets: ['runeturtle', 'shiba'], gems: 5, gc: { w: ['p:runeturtle', 'o:angel'] } };
  assert.equal(typeof refund(x, 'pet:runeturtle', O, P), 'string'); assert.equal(typeof refund(x, 'angel', O, P), 'string'); assert.equal(x.gems, 5); assert.equal(x.pets.length, 2);
  assert.deepEqual(buys(x, O, P).map(b => b[0]), ['pet:shiba']);
});
T('a lot on the old farm map: the lot and every added bed come back in full', () => { assert.deepEqual([2, 3, 4, 5, 6].map(n => gardenBack({ n })), [2500, 3400, 5000, 7600, 11600]); });
