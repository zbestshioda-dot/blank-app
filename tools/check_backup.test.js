'use strict';
const assert = require('node:assert/strict');
const check = require('./check_backup');
const town = [{ login: '__meta' }, ...Array.from({ length: 101 }, (_, i) =>
  ({ name: 'ปลา🎣' + i, money: 10, bank: 2, note: '\ud83dX\udc00' }))];
const data = Buffer.from(JSON.stringify(town));
const original = Buffer.from(data);
assert.deepEqual(check(data), { players: 101, meta: 1, money: 1212 });
assert.deepEqual(data, original);
for (const bad of [town.slice(1), town.slice(0, 101), [...town, town[0]], {}, [...town, null],
  [...town, { name: 'bad', money: 'oops' }]]) assert.throws(() => check(Buffer.from(JSON.stringify(bad))));
assert.throws(() => check(data.subarray(0, -1)));
const corrupt = Buffer.from(data);
corrupt[corrupt.indexOf('ปลา')] = 255;
assert.throws(() => check(corrupt));
console.log('Backup validation passed');
