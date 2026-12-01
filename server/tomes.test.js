'use strict';
// node server/tomes.test.js — 📕 the 10 secret tomes
const assert = require('node:assert/strict');
const M = require('./tomes');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const t0 = M.START + 3600e3, c = (o = {}) => ({ h: 2, rain: false, dow: 1, ...o });
T('10 tomes, unique codes', () => { assert.equal(M.TOMES.length, 10); assert.equal(new Set(M.TOMES.map(x => x.code)).size, 10); });
T('weekly unlock: 2, then +1 a week, max 10', () => { assert.equal(M.open(M.START - 1e9), 2); assert.equal(M.open(t0), 2); assert.equal(M.open(M.START + M.WEEK), 3); assert.equal(M.open(M.START + 50 * M.WEEK), 10); });
T('hour window wraps midnight', () => { assert.ok(M.inH(23.8, 23.5, 1)); assert.ok(M.inH(.5, 23.5, 1)); assert.ok(!M.inH(1.2, 23.5, 1)); assert.ok(M.inH(2, 22, 5)); assert.ok(!M.inH(12, 22, 5)); });
T('first tome only at night, first finder kept', () => {
  const a = { name: 'A' }, b = { name: 'B' }, f = {};
  assert.ok(M.take(a, 0, c({ h: 10 }), t0, f).err);
  const r = M.take(a, 0, c(), t0, f); assert.ok(r.ok && r.first); assert.equal(f[0].n, 'A');
  assert.ok(M.take(a, 0, c(), t0, f).have);
  const r2 = M.take(b, 0, c(), t0, f); assert.ok(r2.ok && !r2.first); assert.equal(f[0].n, 'A');
});
T('in order + locked weeks', () => {
  const a = { name: 'A' }, f = {};
  assert.ok(M.take(a, 1, c({ rain: true }), t0, f).err);            // needs tome 0 first
  assert.ok(M.take(Object.assign({}, a, { tome: [0] }), 1, c({ h: 12 }), t0, {}).err);   // day + dry: asleep
  M.take(a, 0, c(), t0, f); assert.ok(M.take(a, 1, c({ rain: true }), t0, f).ok);
  assert.match(M.take(a, 2, c({ h: 6 }), t0, f).err, /สัปดาห์หน้า/);   // week 1: only 2 awake
  assert.ok(M.take(a, 2, c({ h: 6 }), M.START + M.WEEK, f).ok);
});
T('cheat: needs the tome, once a day', () => {
  const a = { tome: [0] };
  assert.equal(M.cheat(a, 'bigbang', 5), null);
  assert.deepEqual(M.cheat(a, ' nosleep ', 5), { n: 0 });
  assert.ok(M.cheat(a, 'NOSLEEP', 5).again); assert.ok(!M.cheat(a, 'NOSLEEP', 6).again);
  assert.equal(M.cheat(a, 'hello', 6), null);
});
T('random spot: only free spots near the building, away from others, same all day, moves between days', () => {
  const free = (x, y) => !(x > 10.5 && x < 11.5), c = M.spotCands(10, 5, free, [{ x: 7, y: 5.2 }]);
  assert.ok(c.length > 5); assert.ok(c.every(([x, y]) => free(x, y) && Math.abs(x - 10) >= 1.5 && Math.hypot(x - 7, y - 5.2) >= 1.4));
  assert.equal(M.pick(c.length, '2026-12-01', 3, 's'), M.pick(c.length, '2026-12-01', 3, 's'));
  const days = new Set(Array.from({ length: 20 }, (_, i) => M.pick(c.length, '2026-12-' + (i + 10), 3, 's'))); assert.ok(days.size > 3);
});
