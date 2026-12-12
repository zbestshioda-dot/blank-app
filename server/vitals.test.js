'use strict';
const test = require('node:test'), assert = require('node:assert');
const V = require('./vitals');
test('pin keeps hunger and happy full and clears starving', () => {
  const a = V.pin({ hunger: 3, happy: 5, lowFood: 90, starve: 70, energy: 40 });
  assert.equal(a.hunger, 100); assert.equal(a.happy, 100); assert.equal(a.lowFood, 0); assert.equal(a.starve, 0); assert.equal(a.energy, 40);
});
test('eat text only names live stats', () => {
  assert.equal(V.eatTxt({ hunger: 20, happy: 5 }), '');
  assert.equal(V.eatTxt({ hunger: 20, energy: 10, health: 5 }), 'พลัง +10 · เลือด +5');
});
