'use strict';
// node server/toxic.test.js — toxic forest rules (no server, no DB needed)
const assert = require('node:assert/strict');
const X = require('./toxic');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const tiles = []; for (let y = 0; y < 30; y++) for (let x = 0; x < 40; x++) tiles.push([x, y]);

T('every visit rolls a new layout, ore rarer than rock, nothing on the gate', () => {
  const a = X.roll(tiles, [[2, 15]]), b = X.roll(tiles, [[2, 15]]);
  assert.notDeepEqual(a.map(n => [n.x, n.y]), b.map(n => [n.x, n.y]));
  const ore = a.filter(n => !['rock', 'tree'].includes(n.k)).length;
  assert.ok(ore < a.filter(n => n.k === 'rock').length);
  assert.ok(a.every(n => Math.hypot(n.x - 2.5, n.y - 15.5) >= 3.5));
});
T('needs a pickaxe and energy; breaks after its hits', () => {
  const n = { k: 'cu', hp: 4 };
  assert.ok(X.hit(n, 0, 100).err); assert.ok(X.hit(n, 1, 0).err);
  let r; for (let i = 0; i < 4; i++) r = X.hit(n, 1, 100, () => .99);
  assert.ok(r.broke); assert.equal(r.got.or_cu, 1); assert.ok(X.hit(n, 1, 100).err);
});
T('a better pickaxe breaks faster', () => { const n = { k: 'di', hp: 8 }; X.hit(n, 8, 100); assert.equal(n.hp, 5); });
T('PPE stops the drain, upgrades soften bites', () => {
  assert.ok(X.drain(0) > 0); assert.equal(X.drain(1), 0); assert.ok(X.bite(.9) < X.bite(0));
});
