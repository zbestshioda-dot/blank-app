'use strict';
const test = require('node:test'), assert = require('node:assert');
const V = require('./vitals');
test('pin keeps happy full but leaves hunger alone (hunger is back)', () => {
  const a = V.pin({ hunger: 3, happy: 5, lowFood: 90, starve: 70, energy: 40 });
  assert.equal(a.hunger, 3); assert.equal(a.happy, 100); assert.equal(a.lowFood, 90); assert.equal(a.energy, 40);
});
test('food fills hunger again (no energy swap); eat text skips happy', () => {
  assert.equal(V.foodEnergy({ hunger: 25 }), 0);
  assert.equal(V.eatTxt({ hunger: 20, happy: 5 }), 'อิ่ม +20');
  assert.equal(V.eatTxt({ hunger: 20, energy: 10, health: 5 }), 'อิ่ม +20 · พลัง +10 · เลือด +5');
  assert.equal(V.eatTxt({ happy: 5 }), '');
});
