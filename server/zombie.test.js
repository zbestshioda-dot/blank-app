// node server/zombie.test.js — zombie night ramps up: a light first wave, harder later
const assert = require('assert'), Z = require('./zombie');
const T = (n, f) => { f(); console.log('ok  ', n); };
T('wave 1 is light, later waves bigger, capped', () => {
  assert.ok(Z.waveN(1, 1) <= 2); assert.ok(Z.waveN(1, 10) <= 6);
  for (let w = 1; w < 5; w++) assert.ok(Z.waveN(w + 1, 4) >= Z.waveN(w, 4));
  assert.equal(Z.waveN(9, 40), 14);
});
T('few runners and no edge guards in wave 1', () => {
  assert.ok(Z.runP(1) <= .1); assert.ok(Z.runP(3) > Z.runP(1));
  assert.equal(Z.guardsOn(1), false); assert.equal(Z.guardsOn(2), true);
  assert.equal(Z.nearWant(1), 3); assert.ok(Z.nearWant(9) <= 8);
});
