'use strict';
// node server/furnrot.test.js — turning furniture
const assert = require('node:assert/strict');
const { turnOf } = require('./furnrot');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('plain piece: mirror on/off', () => { assert.equal(turnOf({}, 3), 1); assert.equal(turnOf({}, 0), 0); assert.equal(turnOf(null, true), 1); });
T('piece with views: 4 ways', () => { const f = { rot: ['a', 'b'] }; assert.equal(turnOf(f, 2), 2); assert.equal(turnOf(f, 3), 3); });
T('junk is cleaned', () => { const f = { rot: ['a'] }; assert.equal(turnOf(f, 7), 3); assert.equal(turnOf(f, 'x'), 0); assert.equal(turnOf(f, -1), 3); });
