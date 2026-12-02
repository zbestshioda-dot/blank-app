'use strict';
const assert = require('assert');
const M = require('./moments');
// cloud letters: start at day 2, one a week, 7 in all
{ const a = {};
  assert.strictEqual(M.cloudDue(a, 1, 100), -1);
  assert.strictEqual(M.cloudDue(a, 2, 100), 0); M.cloudSent(a, 100);
  assert.strictEqual(M.cloudDue(a, 8, 106), -1);
  assert.strictEqual(M.cloudDue(a, 9, 107), 1);
  a.moments.cl = 7; assert.strictEqual(M.cloudDue(a, 99, 999), -1);
  assert.strictEqual(M.CLOUD.length, 7); }
// anniversaries: only inside the window, once
{ const a = {};
  assert.strictEqual(M.annivDue(a, 6), null);
  assert.strictEqual(M.annivDue(a, 7).d, 7); M.annivSent(a, 7);
  assert.strictEqual(M.annivDue(a, 8), null);
  assert.strictEqual(M.annivDue(a, 12), null);          // late: skipped
  assert.strictEqual(M.annivDue(a, 31).d, 30); }
// closest townsperson
{ const defs = { a: 1, b: 1 };
  assert.strictEqual(M.closest({ a: { p: 3 }, b: { p: 9 }, x: { p: 99 } }, defs), 'b');
  assert.strictEqual(M.closest({}, defs), 'd_guide');
  assert.strictEqual(M.shortName('พี่ฟ้า (จุดแนะนำเมือง)'), 'พี่ฟ้า');
  assert.ok(!M.annivText(M.ANNIV[0], 'โอ๊ต', 'พี่ฟ้า').includes('{')); }
console.log('ok   moments');
// rain visits / stars
{ const a = {}, defs = { d_guide: 1, x: 1 };
  assert.strictEqual(M.pickFriend({ d_guide: { p: 3 } }, defs), null);
  assert.strictEqual(M.pickFriend({ d_guide: { p: 12 } }, defs), 'd_guide');
  assert.ok(M.visitDue(a, 50, true, true)); assert.ok(!M.visitDue(a, 50, false, true)); assert.ok(!M.visitDue(a, 50, true, false));
  a.moments.vD = 50; assert.ok(!M.visitDue(a, 56, true, true)); assert.ok(M.visitDue(a, 57, true, true));
  assert.ok(M.starDue({}, 9, true, true, () => 0)); assert.ok(!M.starDue({}, 9, true, true, () => 0.9));
  const L = M.scene('rain', 'd_guide', 'พี่ฟ้า', 'โอ๊ต'); assert.strictEqual(L[0].s, undefined); assert.strictEqual(L[1].s, 'd_guide');
  assert.ok(M.scene('stars', 'nobody', 'ลุง', 'โอ๊ต').length > 2); }
console.log('ok   moments 2');
