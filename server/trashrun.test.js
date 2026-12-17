'use strict';
const assert = require('assert'), T = require('./trashrun');
const g = (o = {}) => ({ cups: 0, cans: 0, bottles: 0, coins: 0, dist: 0, ...o });
assert.deepStrictEqual(T.pay(g({ cups: 2, coins: 1, dist: 250 }), 0, 9999), { raw: 2 * 2 + 8 + 8, pay: 20, record: false, bonus: 0 });
const r = T.pay(g({ dist: 300 }), 0, 200); assert.ok(r.record && r.bonus === 50 && r.pay === 12 + 50);
assert.strictEqual(T.pay(g({ dist: 40 }), 0, 0).record, false);   // too short to count as a record
assert.strictEqual(T.pay(g({ coins: 200, dist: 5000 }), 0, 0).pay, T.CAP);
assert.strictEqual(T.pay(g({ dist: 2000 }), 0, 0).bonus, 100);
console.log('ok   trash run pay: rubbish, distance, personal best bonus, cap');
