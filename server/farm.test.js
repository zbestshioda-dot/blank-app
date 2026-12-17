'use strict';
// node server/farm.test.js — crop growth speed and soil seed cost
const assert = require('node:assert/strict');
const F = require('./farm');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('normal day = 1', () => assert.equal(F.growMul(false, false, 0), 1));
T('rain halves, drought slows, rain wins', () => { assert.equal(F.growMul(true, false, 0), .5); assert.equal(F.growMul(false, true, 0), 1.6); assert.equal(F.growMul(true, true, 0), .5); });
T('farmer tier speeds up 15% each', () => assert.ok(Math.abs(F.growMul(false, false, 2) - .7) < 1e-9));
T('soil: third of seed rounded up, energy min 2', () => { assert.deepEqual(F.soilCost(10, 1), { seed: 4, cost: 4, energy: 2 }); assert.deepEqual(F.soilCost(9, 5), { seed: 3, cost: 15, energy: 4 }); });
