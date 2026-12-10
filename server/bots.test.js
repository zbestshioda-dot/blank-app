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
assert(B.NAMES.includes(B.name(new Set())));
assert.strictEqual(B.name(new Set(B.NAMES.slice(1))), B.NAMES[0]);
for (let i = 0; i < 50; i++) { assert(['สวัสดีครับ 😄', 'หวัดดีจ้า', 'ดีครับบ', 'ทักทายย 👋'].includes(B.reply('สวัสดี'))); assert(B.reply('zzz').length); }
assert.strictEqual(B.energy(99.9, 2, 'fun'), 100); assert.strictEqual(B.energy(0, 2, null, 'work'), 0); assert.strictEqual(B.energy(undefined, 0), 80);
assert(B.energy(50, 10, null, 'work') < B.energy(50, 10, null, null));
assert.strictEqual(B.xpStep(1), .25); assert(B.xpStep(5) < B.xpStep(2));
assert.deepStrictEqual(B.vehs({ a: { kind: 1, price: 10 }, police: { kind: 1, price: 1 }, r: { kind: 1, rider: 1, price: 1 }, big: { kind: 1, price: 400000 }, x: { price: 1 } }), [['a', 10]]);
assert.deepStrictEqual(B.fits({ a: { price: 5 }, g: { price: 5, gems: 1 }, d: { price: 5, cat: 'dye' }, f: { price: 0 }, n: { price: 5 } }, k => k !== 'n'), [['a', 5]]);
const P = B.pub({ id: -500, name: 'x', c: 'chef', bot: { lv: 3, rd: 'cub' }, x: 1, y: 2, f: 6 }, { chef: { where: 'k' } });
assert(P.of === 'chef' && P.veh === 'cub' && P.lv === 3 && P.adm === 0);
console.log('bots ok');
