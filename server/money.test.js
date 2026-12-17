'use strict';
// node server/money.test.js — paying with money that has a hidden fraction
const assert = require('node:assert/strict');
const { take, takeCard } = require('./money');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('99.6 shows as 100 and pays 100', () => { const a = { money: 99.6 }; assert.equal(take(a, 100), true); assert.equal(a.money, 0); });
T('99.4 shows as 99 and cannot pay 100', () => { const a = { money: 99.4 }; assert.equal(take(a, 100), false); assert.equal(a.money, 99); });
T('enough money pays, change stays whole', () => { const a = { money: 250.2 }; assert.equal(take(a, 100), true); assert.equal(a.money, 150); });
T('card: cash first, rest from the bank', () => { const a = { money: 30, bank: 100 }; assert.equal(takeCard(a, 80), 50); assert.equal(a.money, 0); assert.equal(a.bank, 50); });
T('card: cash enough leaves the bank alone', () => { const a = { money: 99.6, bank: 10 }; assert.equal(takeCard(a, 100), 0); assert.equal(a.money, 0); assert.equal(a.bank, 10); });
T('card: both short pays nothing', () => { const a = { money: 30, bank: 40 }; assert.equal(takeCard(a, 80), -1); assert.equal(a.money, 30); assert.equal(a.bank, 40); });
T('card: NaN or minus amount is refused', () => { for (const x of [NaN, -50, Infinity, undefined]) { const a = { money: 30, bank: 40 }; assert.equal(takeCard(a, x), -1); assert.equal(a.money, 30); assert.equal(a.bank, 40); } });
{ const M = require('./money'), assert = require('assert');
  assert.strictEqual(M.gangBonus([.1, .05, .15, .05]), .25); assert.strictEqual(M.gangBonus([.02, 0, false, 0]), .02); assert.strictEqual(M.gangBonus([]), 0);
  console.log('ok   gang pay bonuses capped at +25%'); }
{ const M = require('./money'), assert = require('assert');
  assert.deepStrictEqual(M.payMethodsOf(1, 1), M.PAY_PAUSED ? {} : { slip: 1, paddle: 1 });
  console.log('ok   top-up pause: no pay methods while paused'); }
