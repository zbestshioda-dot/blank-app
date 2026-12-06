const assert = require('assert'); const L = require('./lk');
const LK = { id: 'lk69', start: 100, end: 200, need: 3, daily: 2 };
assert(L.on(LK, 150) && !L.on(LK, 99) && !L.on(LK, 201));
const a = { lk: { id: 'old', days: ['x'] } }, e = L.of(a, LK);
assert.deepStrictEqual(e, { id: 'lk69', days: [], n: 0, nd: '', got: 0 }); assert.strictEqual(L.of(a, LK), e);
assert.deepStrictEqual(L.view(e, LK, 'd1', true, false), { t: 'lkv', on: 1, days: 0, need: 3, got: 0, today: 0, left: 2, fest: 0 });
// rewards: two paid floats a day, then nothing; x2 on the festival day
const r0 = () => 0, r1 = () => .999;
assert.deepStrictEqual(L.float(e, LK, 'd1', 1, r0), { cash: 30, gems: 2, egg: 1 });
assert.deepStrictEqual(L.float(e, LK, 'd1', 2, r1), { cash: 300, gems: 0, egg: 0 });
assert.deepStrictEqual(L.float(e, LK, 'd1', 1, r0), { cash: 0, gems: 0, egg: 0 });
assert.strictEqual(L.view(e, LK, 'd1', true, true).left, 0); assert.strictEqual(L.view(e, LK, 'd2', true, true).left, 2);
assert(!L.finish(e, LK)); L.float(e, LK, 'd2', 1, r0); assert(!L.finish(e, LK));
assert.strictEqual(L.float(e, LK, 'd3', 1, r0).cash, 30);
assert(L.finish(e, LK) && !L.finish(e, LK) && e.got === 1);   // only once
// floating together: another online player near, within 15 s
const rec = [];
assert(!L.mate(rec, { id: 1, x: 0, y: 0 }, 1000, () => true));
assert.strictEqual(L.mate(rec, { id: 2, x: 3, y: 0 }, 5000, () => true).id, 1);
assert(!L.mate(rec, { id: 3, x: 50, y: 0 }, 6000, () => true));
assert(!L.mate(rec, { id: 4, x: 0, y: 0 }, 6000, () => false));
assert(!L.mate(rec, { id: 5, x: 0, y: 0 }, 99000, () => true));
for (let i = 0; i < 30; i++) L.mate(rec, { id: 9, x: 0, y: 0 }, 1, () => false); assert.strictEqual(rec.length, 20);
// floats on the water: 40 max, 5 min max
const fl = []; for (let i = 0; i < 50; i++) L.keep(fl, { k: 1000 + i }, 1000 + i); assert.strictEqual(fl.length, 40);
L.keep(fl, { k: 400e3 }, 400e3); assert.strictEqual(fl.length, 1);
console.log('lk ok');
