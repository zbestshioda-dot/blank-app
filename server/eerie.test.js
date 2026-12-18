'use strict';
// node server/eerie.test.js — eerie easter-egg rules
const assert = require('node:assert/strict');
const E = require('./eerie');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('night and 03:17', () => { assert.ok(E.night(22)); assert.ok(E.night(3)); assert.ok(!E.night(12)); assert.ok(E.at317(3.29)); assert.ok(!E.at317(3.5)); });
T('rain: 3 min outdoors, then a breather; going in resets', () => {
  const a = {}; assert.equal(E.rainTick(a, 100, true), false); assert.equal(E.rainTick(a, 90, true), true); assert.equal(E.rainTick(a, 300, true), false);
  E.rainTick(a, 1, false); assert.equal(a._rainT, 0);
});
T('fish voice only at night, 1%', () => { assert.ok(E.fishVoice(23, .005)); assert.ok(!E.fishVoice(23, .5)); assert.ok(!E.fishVoice(12, .001)); });
T('empty trade both sides', () => {
  assert.ok(E.emptyTrade({ money: 0, items: {} }, { money: 0, items: { x: 0 } }));
  assert.ok(!E.emptyTrade({ money: 5, items: {} }, { money: 0, items: {} }));
  assert.ok(!E.emptyTrade({ money: 0, items: {} }, { money: 0, items: { fish: 1 } }));
});
T('merit to yourself at night only', () => { assert.match(E.merit(2, 'บี'), /บี$/); assert.equal(E.merit(10, 'บี'), ''); });
T('free days count from the first jobless day, reset on a job', () => {
  const a = { career: 'none' }; assert.equal(E.freeDays(a, 100), 0); assert.equal(E.freeDays(a, 107), 7);
  a.career = 'police'; assert.equal(E.freeDays(a, 108), 0); assert.equal(a.freeD, 0);
});
T('bus stop pick', () => { assert.equal(E.busStop([{ type: 'transit', kind: 'win' }, { type: 'transit', kind: 'bus', x: 1 }]).x, 1); assert.equal(E.busStop([]), null); });
