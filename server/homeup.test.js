const assert = require('assert'); const H = require('./homeup');
const LV = [{ name: 'a', price: 0 }, { name: 'b', price: 100 }, { name: 'c', price: 300 }];
const a = { hown: { style: 2, tier: 0, paid: 0 } };
assert.strictEqual(H.lvOf(a, LV), 1);
assert.deepStrictEqual(H.next(a, LV), { lv: 2, price: 100, name: 'b' });
assert.strictEqual(H.apply(a, LV).lv, 2); assert.strictEqual(a.hown.paid, 100); assert.strictEqual(a.hown.style, 2);
H.apply(a, LV); assert.strictEqual(a.hown.lv, 3); assert.strictEqual(a.hown.paid, 400);
assert.strictEqual(H.next(a, LV), null); assert.strictEqual(H.apply(a, LV), null);
assert.strictEqual(H.lvOf({ hown: { lv: 99 } }, LV), 3); assert.strictEqual(H.lvOf({}, LV), 1);
console.log('homeup ok');
// one page for every way a home grows
{
  const D = require('./data'), b = { hown: { style: 0, tier: 0, lv: 1, paid: 0 }, hlv: 0, yz: [] };
  assert.ok(H.quote({}, 'lv', 0, D).no && H.quote(b, 'x', 0, D).no);
  assert.strictEqual(H.quote(b, 'lv', 0, D).price, D.HOME_LV[1].price); assert.deepStrictEqual(H.grow(b, 'lv', 0, D), { op: 'lv', from: 1, to: 2, name: D.HOME_LV[1].name });
  for (let to = 2; to <= D.HOUSE_FLOORS; to++) { assert.strictEqual(H.quote(b, 'floor', 0, D).price, D.FLOOR_PRICE[to]); const g = H.grow(b, 'floor', 0, D); assert.deepStrictEqual([g.from, g.to, b.hlv], [to - 1, to, to - 1]); }
  assert.ok(H.quote(b, 'floor', 0, D).no, 'no more floors');
  assert.ok(H.quote(b, 'zone', D.YARD.start[0], D).no && H.quote(b, 'zone', D.YARD.n, D).no && H.quote(b, 'zone', 9, D).no && H.quote(b, 'zone', 13, D).no && H.quote(b, 'zone', undefined, D).no && H.quote(b, 'zone', '0', D).no);
  const left = Array.from({ length: D.YARD.n }, (_, z) => z).filter(z => !D.YARD.start.includes(z));
  left.forEach((z, n) => { assert.strictEqual(H.quote(b, 'zone', z, D).price, D.YARD.price[n]); const g = H.grow(b, 'zone', z, D); assert.strictEqual(g.to, 4 + n); assert.ok(H.quote(b, 'zone', z, D).no); });
  assert.strictEqual(b.yz.length, 12); while (H.next(b, D.HOME_LV)) H.grow(b, 'lv', 0, D); assert.ok(H.quote(b, 'lv', 0, D).no, 'top level');
}
console.log('homeup page ok');

{ // 🌳 28 Dec: six more zones east of the first nine; the old numbers still mean the same ground, every zone has its price and its lock to press
  const D = require('./data'), F = require('./farm'), old = (x, y) => Math.max(0, Math.min(2, Math.floor((x - 1) / 10))) + 3 * Math.max(0, Math.min(2, Math.floor((y - 1) / 8)));
  for (let y = 1; y < 25; y++) for (let x = 1; x < 31; x++) assert.strictEqual(D.yardZone(x, y), old(x, y));
  assert.deepStrictEqual([[31, 1], [31, 9], [40, 24], [41, 1], [50, 9], [50, 24]].map(p => D.yardZone(...p)), [9, 10, 11, 12, 13, 14]);
  assert.strictEqual(D.YARD.price.length, D.YARD.n - D.YARD.start.length); assert.ok(D.YARD.price.every((p, i, L) => !i || p > L[i - 1]));
  for (const y of D.YARDS) { assert.ok(y.x >= D.YARD.x0 && y.x + y.w <= D.YARD.x1 && y.y >= D.YARD.y0 && y.y + y.h <= D.YARD.y1); assert.strictEqual(D.STATIONS.filter(s => s.type === 'yzone' && s.idx === y.house).length, 12); }
  for (const s of D.STATIONS) if (s.type === 'yzone' && s.z >= 9) { const y = D.YARDS[s.idx]; assert.strictEqual(D.yardZone(s.x - y.x, s.y - y.y), D.zoneNext(s.z), 'you stand on the open side of the lock'); }
  const c = { hown: { lv: 1 }, yz: [2] }; assert.strictEqual(H.quote(c, 'zone', 9, D).price, D.YARD.price[1]); assert.ok(H.quote(c, 'zone', 12, D).no); H.grow(c, 'zone', 9, D); assert.strictEqual(H.quote(c, 'zone', 12, D).price, D.YARD.price[2]);
  assert.strictEqual(F.digMax({}), 60); assert.strictEqual(F.digMax({ yz: [0, 2, 3, 5, 6, 8] }), 60); assert.strictEqual(F.digMax({ yz: [0, 2, 9, 10, 11, 12, 13, 14] }), 90);
  console.log('ok   yard: 15 zones, old ground keeps its number');
}
