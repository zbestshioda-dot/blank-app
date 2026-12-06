const assert = require('assert'); const B = require('./bots');
assert.strictEqual(B.want(B.FEW, 5), 0);
assert.strictEqual(B.want(20, 4), 0);
assert.strictEqual(B.want(1, 4), 4);
for (let i = 0; i < 200; i++) { const w = B.want(0, 0); assert(w >= 3 && w <= 6); }
for (let i = 0; i < 200; i++) { const s = B.walkSpeed(3); assert(s >= 2.85 && s <= 3.15); }
for (let i = 0; i < 500; i++) {
  const p = B.profile(); assert(p.days >= 1 && p.days <= 30 && p.lv >= 1 && p.lv <= 15 && p.worth >= 1000 && p.worth <= 30 * 6000 * .8);
  const s = B.style(p.worth, [['cub', 28000], ['super', 1500000]], [['pajama', 10000], ['thai', 1000000]]);
  assert(s.veh !== 'super' && s.fit !== 'thai');
  if (s.veh === 'cub') assert(p.worth * .6 >= 28000);
  if (s.fit === 'pajama') assert(p.worth * .3 >= 10000);
}
assert.deepStrictEqual(B.style(0, [['cub', 1]], [['x', 1]]), { veh: '', fit: '' });
console.log('bots ok');
