'use strict';
// node server/gymbeat.test.js — hits on the beat at the gym
const assert = require('node:assert/strict');
const { beat, GAIN, BOOST, BIG } = require('./gymbeat'), { best } = require('./gymbeat');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('a hit on a machine counts', () => { const r = beat({}, 1000); assert.equal(r.happy, GAIN.happy); assert.equal(r.health, GAIN.health); assert.equal(r.acc, BOOST[0]); });
T('not on a machine: nothing', () => assert.equal(beat(null, 1000), null));
T('one hit per beat', () => { const g = {}; assert.ok(beat(g, 1000)); assert.equal(beat(g, 1300), null); assert.ok(beat(g, 1800)); });
T('never energy', () => assert.equal(beat({}, 1000).energy, undefined));
T(`${BIG} beats in a row = bigger boost`, () => { const g = {}; let r; for (let i = 0; i < BIG; i++) r = beat(g, 1000 + i * 800); assert.equal(r.n, BIG); assert.equal(r.acc, BOOST[1]); });
T('a missed beat resets the combo', () => { const g = {}; for (let i = 0; i < BIG; i++) beat(g, 1000 + i * 800); const r = beat(g, 1000 + BIG * 800 + 9000); assert.equal(r.n, 1); assert.equal(r.acc, BOOST[0]); });
T('tapping every beat is at most ×2 speed', () => assert.ok(BOOST[1] / 0.8 <= 1));
T('a mistake ends the row, the record stays', () => { const g = {}; beat(g, 1000); beat(g, 2000); assert.equal(beat(g, 2100, 1), null); assert.equal(beat(g, 3000).n, 1); let b = best(null, 'yoga', 4); b = best(b, 'yoga', 2); b = best(b, 'bike', 1); assert.deepEqual(b, { yoga: 4, bike: 1 }); assert.equal(best(undefined, 'yoga', 0), undefined); });
