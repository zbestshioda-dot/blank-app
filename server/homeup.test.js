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
  assert.ok(H.quote(b, 'zone', D.YARD.start[0], D).no && H.quote(b, 'zone', 9, D).no && H.quote(b, 'zone', undefined, D).no && H.quote(b, 'zone', '0', D).no);
  const left = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(z => !D.YARD.start.includes(z));
  left.forEach((z, n) => { assert.strictEqual(H.quote(b, 'zone', z, D).price, D.YARD.price[n]); const g = H.grow(b, 'zone', z, D); assert.strictEqual(g.to, 4 + n); assert.ok(H.quote(b, 'zone', z, D).no); });
  assert.strictEqual(b.yz.length, 6); while (H.next(b, D.HOME_LV)) H.grow(b, 'lv', 0, D); assert.ok(H.quote(b, 'lv', 0, D).no, 'top level');
}
console.log('homeup page ok');
