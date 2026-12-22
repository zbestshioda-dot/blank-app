'use strict';
// node server/misboost.test.js — tapping to speed up a mission's work step
const assert = require('node:assert/strict');
const { boost, held, HOLD } = require('./misboost');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('a tap adds 4% of the job', () => assert.equal(boost({ k: 'work', sec: 20, prog: 5 }, 1), 5.8));
T('short jobs still move at least 0.25 s', () => assert.equal(boost({ k: 'work', sec: 4, prog: 0 }, 0), .25));
T('never past the end', () => assert.equal(boost({ k: 'work', sec: 10, prog: 9.9 }, 1), 10));
T('too far from the spot: nothing', () => assert.equal(boost({ k: 'work', sec: 10, prog: 0 }, 1.9), null));
T('not a work step: nothing', () => { assert.equal(boost({ k: 'go' }, 0), null); assert.equal(boost(null, 0), null); });
T('the job waits while its mini-game is open', () => { assert.equal(held({ i: 2, t0: 1000 }, 2, 9000), true); assert.equal(held(null, 2, 9000), false); });
T('…but not for another step, and not for ever', () => { assert.equal(held({ i: 1, t0: 1000 }, 2, 2000), false); assert.equal(held({ i: 2, t0: 1000 }, 2, 1000 + HOLD), false); });
