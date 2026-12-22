'use strict';
const assert = require('assert'), T = require('./trashrun');
const g = (o = {}) => ({ cups: 0, cans: 0, bottles: 0, coins: 0, dist: 0, ...o });
assert.deepStrictEqual(T.pay(g({ cups: 2, coins: 1, dist: 250 }), 0, 9999), { raw: 2 * 5 + 20 + 20, pay: 50, record: false, bonus: 0 });
const r = T.pay(g({ dist: 300 }), 0, 200); assert.ok(r.record && r.bonus === 50 && r.pay === 30 + 50);
assert.strictEqual(T.pay(g({ dist: 40 }), 0, 0).record, false);   // too short to count as a record
assert.strictEqual(T.pay(g({ coins: 200, dist: 5000 }), 0, 0).pay, T.CAP);
assert.strictEqual(T.pay(g({ coins: 200, dist: 5000 }), 0, 0, 1.2).pay, T.CAP * 1.2);   // the ceiling grows with the job level
assert.strictEqual(T.pay(g({ dist: 2000 }), 0, 0).bonus, 100);
// a first run of half a minute (what the play-test picked up): worth about 200 LC a minute at Lv.1
const first = T.pay(g({ cups: 5, cans: 2, bottles: 1, coins: 2, dist: 160 }), 0, 9999, 1.2).pay; assert.ok(first >= 90 && first <= 170, 'first run ' + first);
console.log('ok   trash run pay: rubbish, distance, personal best bonus, cap, job level');
