'use strict';
// node server/gymbeat.test.js — hits on the beat at the gym
const assert = require('node:assert/strict');
const { beat, GAIN } = require('./gymbeat');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('a hit on a machine counts', () => assert.deepEqual(beat({}, 1000), GAIN));
T('not on a machine: nothing', () => assert.equal(beat(null, 1000), null));
T('one hit per beat', () => { const g = {}; assert.ok(beat(g, 1000)); assert.equal(beat(g, 1300), null); assert.ok(beat(g, 1800)); });
T('never energy', () => assert.equal(GAIN.energy, undefined));
