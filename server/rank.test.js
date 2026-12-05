'use strict';
const assert = require('assert'), R = require('./rank');
assert.equal(R.rankOf(1), 0); assert.equal(R.rankOf(4), 0); assert.equal(R.rankOf(5), 1); assert.equal(R.rankOf(50), 5);
console.log('ok   ranks follow the job level');
assert.equal(R.salaryDue('chef', 12, '', '2026-12-05'), 180);
assert.equal(R.salaryDue('chef', 12, '2026-12-05', '2026-12-05'), 0);
assert.equal(R.salaryDue('beggar', 30, '', '2026-12-05'), 0);
console.log('ok   salary once a day, not for beggar/monk');
const v = R.view('police', 9, '', 'd'); assert.equal(v.t, 'สิบตำรวจ'); assert.equal(v.next.t, 'ร้อยตำรวจ'); assert.equal(v.next.L, 10); assert.equal(v.next.sal, 180);
assert.equal(R.view('chef', 45, 'd', 'd').next, null);
console.log('ok   view shows the next rank');
const D = require('./data'); for (const c in D.CAREERS) if (c !== 'none') assert.equal(R.TITLES[c]?.length, 6, c);
console.log('ok   every career has 6 rank names');
{
  assert.equal(R.held(25, 1), 1); assert.equal(R.held(25, undefined), 3); assert.equal(R.held(3, 4), 0);
  const v = R.view('police', 25, 0, 1, 1); assert.equal(v.i, 1); assert.equal(v.exam, 1); assert.equal(v.t, 'สิบตำรวจ');
  assert.equal(R.view('police', 25, 0, 1, 3).exam, 0); assert.equal(R.salaryDue('police', 25, 0, 1, 1), 100);
  console.log('ok   exam gates the rank');
}
