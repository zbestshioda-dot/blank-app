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
T('fish: records first, then heaviest; no fish = left out', () => assert.deepEqual(R.fish([{ name: 'a', fr: 0, fk: 9 }, { name: 'b', fr: 2, fk: 1 }, { name: 'c', fr: 0, fk: 0 }, { name: 'd', fr: 0, fk: 12 }]).map(r => r.name), ['b', 'd', 'a']));
T('careers: top per job, unknown jobs dropped', () => { const C = R.careers(rows, c => c !== 'chef'); assert.deepEqual(Object.keys(C), ['police']); assert.deepEqual(C.police.map(r => r.name), ['c', 'a']); });
T('limit', () => assert.equal(R.rich(rows, 2).length, 2));
T('statues freeze public looks and net worth through reload until the Thai day changes', () => {
  const board = R.rich(rows).map(r => ({ ...r, login: 'private', ch: { g: 'f', lk: { hair: 'black' }, of: 'chef' } }));
  const first = R.statues(null, '2026-12-20', board);
  assert.deepEqual(first.top.map(r => r.name), ['d','b','a']);
  assert.ok(!JSON.stringify(first).includes('private'));
  board[0].ch.lk.hair = 'brown';
  board[0].w++;
  const saved = JSON.parse(JSON.stringify(first));
  assert.equal(R.statues(saved, saved.day, board), saved);
  assert.equal(saved.top[0].ch.lk.hair, 'black');
  assert.equal(saved.top[0].w, 5000);
  assert.equal(R.statues(saved, '2026-12-21', board).top[0].w, 5001);
  assert.deepEqual(R.statues(null, '2026-12-21', []).top, []);
});
T('statue plinths are closed, the walk behind them and both seats stay free', () => {
  const D = require('./data');
  for (const x of [52.75, 54.85, 56.95]) {
    assert.ok(D.blocked(x, 27.7));
    assert.ok(!D.blocked(x, 26.45));
  }
  for (const id of ['door_casino', 'seatbNE', 'seat_n55.4_30.1_1']) {
    const station = D.STATIONS.find(s => s.id === id);
    assert.ok(station && !D.blocked(station.x, station.y));
  }
});
