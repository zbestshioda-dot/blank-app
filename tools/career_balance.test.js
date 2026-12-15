'use strict';
const assert = require('node:assert/strict');
const D = require('../server/data');
const simulate = require('./career_balance');
const rows = simulate();
for (const level of [1, 10, 20, 30, 50]) {
  const sample = rows.filter(r => r.level === level);
  assert.deepEqual(new Set(sample.map(r => r.car)), new Set(Object.keys(D.CAREERS).filter(k => k !== 'none')));
  for (const r of sample) {
    assert(r.count > 0 && r.xp > 0 && r.at100 > 0 && r.at100 <= r.cash);
    if (r.energy <= 100) assert.equal(r.cash, r.at100);
    assert.equal(r.perMin, +(r.cash / 30).toFixed(1));
  }
  const bed = sample.filter(r => r.mode === 'bed');
  assert.equal(bed.length, 3);
  assert.equal(new Set(bed.map(r => r.at100)).size, 1);
  for (const r of bed) {
    assert.equal(r.count * r.pace, 1800);
    assert.equal(r.energy, r.count * 8);
  }
  for (const r of sample.filter(r => r.mode === 'mission' && r.pace === .75)) {
    const fast = sample.find(f => f.car === r.car && f.mode === r.mode && f.pace === .45);
    assert(fast.count >= r.count);
  }
}
console.log('ok  ', rows.length, 'career scenarios, time, coverage and energy budgets');
