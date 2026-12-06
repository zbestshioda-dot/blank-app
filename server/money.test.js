'use strict';
// node server/money.test.js — paying with money that has a hidden fraction
const assert = require('node:assert/strict');
const { take } = require('./money');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('99.6 shows as 100 and pays 100', () => { const a = { money: 99.6 }; assert.equal(take(a, 100), true); assert.equal(a.money, 0); });
T('99.4 shows as 99 and cannot pay 100', () => { const a = { money: 99.4 }; assert.equal(take(a, 100), false); assert.equal(a.money, 99); });
T('enough money pays, change stays whole', () => { const a = { money: 250.2 }; assert.equal(take(a, 100), true); assert.equal(a.money, 150); });
