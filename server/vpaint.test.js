// node server/vpaint.test.js — car paint
const assert = require('assert'), V = require('./vpaint');
const T = (n, f) => { f(); console.log('ok  ', n); };
const pay = (a, c) => a.money >= c ? (a.money -= c, true) : false;
T('paint an owned car, pay, show on the road', () => {
  const a = { money: 2000, vehicles: ['car'], ride: 'car' };
  assert.equal(V.paint(a, 'car', 120, pay), ''); assert.equal(a.money, 500); assert.equal(V.hueOf(a), 120);
  assert.ok(V.paint(a, 'car', 60, pay)); assert.equal(a.vpaint.car, 120);   // too poor: unchanged
});
T('refuses: not owned, bad hue, same colour', () => {
  const a = { money: 9e9, vehicles: ['car'] };
  assert.ok(V.paint(a, 'bike', 30, pay)); assert.ok(V.paint(a, 'car', 31, pay)); assert.ok(V.paint(a, 'car', 0, pay)); assert.equal(a.money, 9e9);
  assert.equal(V.paint(a, 'car', 30, pay), ''); assert.equal(V.paint(a, 'car', 0, pay), ''); assert.deepEqual(a.vpaint, {}); assert.equal(V.hueOf(a), 0);
});
