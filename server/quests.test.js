'use strict';
// node server/quests.test.js — every career that has missions gets a career quest, and finishing a mission moves it (daily + weekly)
const assert = require('node:assert/strict');
const Q = require('./quests'), { M } = require('./missions');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const fresh = career => { const a = { career, money: 0, earned: 0 }; Q.view(a); Q.wview(a); return a; };
for (const car of Object.keys(M)) T(`${car}: a mission moves the daily and the weekly career quest`, () => {
  const a = fresh(car), d = a.quests.list[0], w = a.wquests.list[1];
  assert.equal(Q.DEFS[d.type].career, car); assert.notEqual(w.type, 'earn');
  Q.progress(a, 'job_' + car); assert(d.p > 0, 'daily'); assert(w.p > 0, 'weekly');
});
T('one mission = 2 office hours, 5 goods, 1 patient, 1 order', () => {
  for (const [car, n] of [['office', 2], ['merchant', 5], ['doctor', 1], ['rider', 1]]) { const a = fresh(car); Q.progress(a, 'job_' + car); assert.equal(a.quests.list[0].p, n, car); }
});
T('the usual work still counts as before, once', () => { const a = fresh('merchant'); Q.progress(a, 'buy', 3); assert.equal(a.quests.list[0].p, 3); assert.equal(a.wquests.list[1].p, 3); });
T("another career's mission does not count", () => { const a = fresh('doctor'); Q.progress(a, 'job_rider'); assert.equal(a.quests.list[0].p, 0); });
T('a finished quest pays once', () => { const a = fresh('doctor'), d = a.quests.list[0]; for (let i = 0; i < 9; i++) Q.progress(a, 'job_doctor'); assert(d.done); assert.equal(d.p, d.n); assert.equal(a.money, d.reward); });
