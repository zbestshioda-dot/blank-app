'use strict';
// node server/vote.test.js — mayor vote rules: account age, real play, one vote per device
const assert = require('node:assert/strict');
const V = require('./vote');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const NOW = 100 * 864e5, old = NOW - 30 * 864e5;
const A = { cand: { devs: ['c1'] }, ok1: { created: old, playMin: 200, devs: ['d1'] }, ok2: { created: old, playMin: 90, devs: ['d2'] },
  alt: { created: old, playMin: 300, devs: ['d1', 'd9'] }, baby: { created: NOW - 2 * 864e5, playMin: 500, devs: ['d3'] },
  idle: { created: old, playMin: 5, devs: ['d4'] }, self: { created: old, playMin: 500, devs: ['c1'] }, legacy: { playMin: 100, devs: ['d5'] } };
const g = l => A[l];

T('whyNot: new / idle / ok', () => {
  assert.match(V.whyNot(A.baby, NOW), /7 วัน/); assert.match(V.whyNot(A.idle, NOW), /นาที/);
  assert.equal(V.whyNot(A.ok1, NOW), ''); assert.equal(V.whyNot(A.legacy, NOW), '');
});
T('count: one vote per device, first one wins', () => {
  const c = { cand: { v: { alt: 5, ok1: 3, ok2: 4 } } };
  assert.equal(V.count(c, g, NOW).cand, 2);   // ok1 + ok2; alt shares d1 with ok1
});
T('count: fresh, idle, candidate-device and missing accounts dropped', () => {
  const c = { cand: { v: { baby: 1, idle: 1, self: 1, ghost: 1, ok2: 1 } }, other: { v: {} } };
  assert.deepEqual(V.count(c, g, NOW), { cand: 1, other: 0 });
});
T('voteBlock: second account on the same phone refused', () => {
  const c = { cand: { v: { ok1: 1 } } };
  assert.match(V.voteBlock(c, 'cand', A.alt, g, NOW), /1 เครื่อง 1 เสียง/);
  assert.match(V.voteBlock(c, 'cand', A.self, g, NOW), /ผู้สมัคร/);
  assert.equal(V.voteBlock(c, 'cand', A.ok2, g, NOW), '');
});
T('one network counts at most 3 votes (fake device ids on one wifi)', () => {
  const old = NOW - 30 * 864e5, mk = i => ({ created: old, playMin: 999, devs: ['d' + i], ips: ['1.2.3.4'] }), acc = { cand: { devs: ['dc'], ips: ['9.9.9.9'] } };
  const v = {}; for (let i = 0; i < 5; i++) { acc['a' + i] = mk(i); v['a' + i] = i + 1; }
  assert.equal(V.count({ cand: { v } }, l => acc[l], NOW).cand, 3);
  assert.match(V.voteBlock({ cand: { v: { a0: 1, a1: 2, a2: 3 } } }, 'cand', acc.a3, l => acc[l], NOW), /เครือข่ายนี้/);
});
