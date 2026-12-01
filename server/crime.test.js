'use strict';
// node server/crime.test.js — crooks: red name until virtue is back, fines, refunds, the police rubbish quest
const assert = require('node:assert/strict');
const C = require('./crime');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('a crook stays red while virtue < 0', () => { assert.equal(C.crookOf({ crook: 1, virtue: -1 }), true); assert.equal(C.crookOf({ crook: 1, virtue: 0 }), false); assert.equal(C.crookOf({ virtue: -500 }), false); });
T('settle clears the mark at virtue 0', () => { const a = { crook: 1, redeem: 1, virtue: 0 }; assert.equal(C.settle(a), true); assert.equal(a.crook, 0); assert.equal(a.redeem, 0); assert.equal(C.settle({ crook: 1, virtue: -5 }), false); });
T('fine = 300 x stars, never more than the crook has', () => { const a = { money: 1000 }; assert.equal(C.takeFine(a, 2), 600); assert.equal(a.money, 400); const b = { money: 100 }; assert.equal(C.takeFine(b, 3), 100); assert.equal(b.money, 0); assert.equal(C.takeFine({ money: -50 }, 1), 0); });
T('refund: every victim gets the full amount, the crook never goes below 0', () => { const a = { money: 50, loot: [{ to: 'x', n: 'X', amt: 30 }, { to: 'y', n: 'Y', amt: 40 }] }; assert.deepEqual(C.refund(a), [['x', 'X', 30], ['y', 'Y', 40]]); assert.equal(a.money, 0); assert.deepEqual(a.loot, []); });
T('rubbish quest: needs the quest, one bin every 10 min, stops at virtue 0', () => {
  const a = { crook: 1, virtue: -30 };
  assert.ok(C.cleanBin(a, 'trash1', 0).err);
  a.redeem = 1; assert.equal(C.cleanBin(a, 'trash1', 0).v, 20);
  assert.ok(C.cleanBin(a, 'trash1', 60e3).err);
  a.virtue = -10; assert.equal(C.cleanBin(a, 'trash2', 60e3).v, 10);
  assert.equal(C.cleanBin(a, 'trash1', C.BIN_CD + 1).v, 10);
});
T('shops refuse a crook, not others', () => { assert.equal(C.refuses({ crook: 1, virtue: -1 }, 'buy'), true); assert.equal(C.refuses({ crook: 1, virtue: -1 }, 'apply'), false); assert.equal(C.refuses({ virtue: -1 }, 'buy'), false); });
