'use strict';
// node server/econ.test.js — the day's fuel price and economy mood
const assert = require('node:assert/strict');
const E = require('./econ');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const days = Array.from({ length: 120 }, (_, i) => new Date(Date.UTC(2026, 0, 1) + i * 864e5).toISOString().slice(0, 10));
T('fuel stays within ±15%', () => { for (const d of days) { const f = E.econ(d).fuel; assert.ok(f >= .85 && f <= 1.15, d + ' ' + f); } });
T('same day, same numbers', () => assert.deepEqual(E.econ('2026-12-12'), E.econ('2026-12-12')));
T('the price moves from day to day', () => assert.ok(new Set(days.map(d => E.econ(d).fuel)).size > 10));
T('every mood shows up; slow halves tax only', () => { const m = new Set(days.map(d => E.econ(d).mood)); assert.deepEqual([...m].sort(), ['boom', 'normal', 'slow']); for (const d of days) { const e = E.econ(d); assert.equal(e.taxMul, e.mood === 'slow' ? .5 : 1); } });
T('next day crosses months', () => assert.equal(E.nextDay('2026-12-31'), '2027-01-01'));
T('view: litre = 32 x factor, tomorrow too', () => { const v = E.view('2026-12-12'); assert.equal(v.litre, +(32 * E.econ('2026-12-12').fuel).toFixed(2)); assert.equal(v.next, +(32 * E.econ('2026-12-13').fuel).toFixed(2)); });
