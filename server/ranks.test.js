'use strict';
// node server/ranks.test.js — town ranks
const assert = require('node:assert/strict');
const R = require('./ranks');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const rows = [
  { name: 'a', c: 'police', w: 100, lv: 5, x: 10 }, { name: 'b', c: 'chef', w: 900, lv: 9, x: 0 },
  { name: 'c', c: 'police', w: 50, lv: 5, x: 30 }, { name: 'd', c: 'none', w: 5000, lv: 99, x: 0 },
];
T('rich: by worth, jobless count', () => assert.deepEqual(R.rich(rows).map(r => r.name), ['d', 'b', 'a', 'c']));
T('level: jobless left out, ties by xp', () => assert.deepEqual(R.level(rows).map(r => r.name), ['b', 'c', 'a']));
T('careers: top per job, unknown jobs dropped', () => { const C = R.careers(rows, c => c !== 'chef'); assert.deepEqual(Object.keys(C), ['police']); assert.deepEqual(C.police.map(r => r.name), ['c', 'a']); });
T('limit', () => assert.equal(R.rich(rows, 2).length, 2));
