'use strict';
// node server/coach.test.js — the new starter coach
const assert = require('node:assert/strict');
const C = require('./coach');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const ST = [{ id: 'bed0', x: 10, y: 4 }];
T('begin: wakes beside bed 0 with 50 health and empty stomach', () => {
  const a = { nb: {}, health: 100, hunger: 100 }; assert.ok(C.begin(a, ST));
  assert.deepEqual([a.x, a.y, a.health, a.hunger, a.nb.cs], [10, 5.6, 50, 0, 1]);
  assert.equal(C.begin({ nb: {} }, []), false);
});
T('steps only go forward; -1 ends; junk refused; old players untouched', () => {
  const a = { nb: { cs: 3 } };
  assert.ok(C.setStep(a, 5)); assert.equal(a.nb.cs, 5);
  assert.equal(C.setStep(a, 4), false); assert.equal(C.setStep(a, 'x'), false); assert.equal(C.setStep(a, 999), false);
  assert.ok(C.setStep(a, -1)); assert.equal(a.nb.cs, -1); assert.equal(C.setStep(a, 9), false);
  assert.equal(C.setStep({ nb: {} }, 2), false); assert.equal(C.setStep({}, 2), false);
});
T('first coach deposit gives one furniture, once', () => {
  const a = { nb: { cs: 30 } }; assert.equal(C.bankGift(a), C.BANK_GIFT); assert.equal(C.bankGift(a), null); assert.equal(C.bankGift({ nb: { cs: -1 } }), null); assert.equal(C.bankGift({}), null);
});
T('6 pats hatch the egg, only in the coach', () => {
  assert.ok(C.hatchNow({ nb: { cs: 9 } }, { pat: 6 })); assert.ok(!C.hatchNow({ nb: { cs: 9 } }, { pat: 5 }));
  assert.ok(!C.hatchNow({ nb: { cs: 9 } }, { pat: 6, h: 1 })); assert.ok(!C.hatchNow({ nb: {} }, { pat: 6 }));
});
