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
  left.sort((p, q) => { const far = z => { let n = 0; while ((z = D.zoneNext(z)) >= 0) n++; return n; }; return far(p) - far(q); });   // from the house outwards
  left.forEach((z, n) => { assert.strictEqual(H.quote(b, 'zone', z, D).price, D.YARD.price[n]); const g = H.grow(b, 'zone', z, D); assert.strictEqual(g.to, 4 + n); assert.ok(H.quote(b, 'zone', z, D).no); });
  assert.strictEqual(b.yz.length, D.YARD.price.length); while (H.next(b, D.HOME_LV)) H.grow(b, 'lv', 0, D); assert.ok(H.quote(b, 'lv', 0, D).no, 'top level');
}
console.log('homeup page ok');

{ // 🌳 28 Dec: 19 more zones left, right and behind the house; the old numbers still mean the same ground, every zone has its price and its lock to press
  const D = require('./data'), F = require('./farm'), Y = D.YARD, old = (x, y) => Math.max(0, Math.min(2, Math.floor((x - 1) / 10))) + 3 * Math.max(0, Math.min(2, Math.floor((y - 1) / 8)));
  for (let y = 1; y < 25; y++) for (let x = 1; x < 31; x++) assert.strictEqual(D.yardZone(x, y), old(x, y));
  assert.deepStrictEqual([[31, 1], [31, 9], [40, 24], [41, 1], [50, 9], [50, 24], [0, 1], [-1, 9], [-8, 24], [-10, 1], [-18, 24], [-18, 0], [11, -3], [50, -6]].map(p => D.yardZone(...p)), [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21, 24, 27]);
  const all = new Set(); for (let y = 1 - Y.fy; y < Y.h - Y.fy - 1; y++) for (let x = 1 - Y.fx; x < Y.w - Y.fx - 1; x++) all.add(D.yardZone(x, y)); assert.strictEqual(all.size, Y.n);
  assert.strictEqual(Y.price.length, Y.n - Y.start.length); assert.ok(Y.price.every((p, i, L) => !i || p > L[i - 1]));
  const at = {}; for (const s of D.STATIONS) if (s.type === 'yzone') (at[s.idx] = at[s.idx] || []).push(s);
  const src = require('fs').readFileSync(__dirname + '/../public/game.js', 'utf8'), P = new Function('G', 'clamp', /const yzNo = [\s\S]*?const yzCan = .*/.exec(src)[0] + '\n return { yZone, yzCan, yzAt };')({ yard: Y }, (v, a, b) => Math.max(a, Math.min(b, v)));
  for (let z = 0; z < Y.n; z++) assert.strictEqual(P.yzCan([z], z), D.zoneNext(z) < 0, 'page = server'); for (let y = -8; y < 26; y++) for (let x = -20; x < 52; x++) assert.strictEqual(P.yZone(x, y), D.yardZone(x, y));
  for (const y of D.YARDS) {   // from the gate you reach every lock with only the ground open that must be open for it
    assert.ok(y.x >= 0 && y.y >= 0 && y.x + y.w <= D.W && y.y + y.h <= D.H && !D.AREAS.some(b => b !== y && b.x < y.x + y.w && y.x < b.x + b.w && b.y < y.y + y.h && y.y < b.y + b.h), y.id + ' stands alone');
    assert.strictEqual(at[y.house].length, Y.n - Y.start.length);
    for (const s of at[y.house]) {
      const open = new Set(Y.start); for (let z = D.zoneNext(s.z); z >= 0; z = D.zoneNext(z)) open.add(z);
      const seen = new Set(), Q = [[Math.floor(y.spawn.x), Math.floor(y.spawn.y)]];
      while (Q.length) { const [cx, cy] = Q.pop(), k = cx + ',' + cy; if (seen.has(k) || D.SOLID.includes(D.TILES[cy][cx]) || !open.has(D.yardZone(cx + .5 - y.x - y.fx, cy + .5 - y.y - y.fy))) continue; seen.add(k); Q.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]); }
      assert.ok(seen.has(Math.floor(s.x) + ',' + Math.floor(s.y)), s.id + ' can be reached');
    }
  }
  const c = { hown: { lv: 1 }, yz: [2] }; assert.strictEqual(H.quote(c, 'zone', 9, D).price, Y.price[1]); assert.ok(H.quote(c, 'zone', 12, D).no && H.quote(c, 'zone', 15, D).no && H.quote(c, 'zone', 21, D).no); H.grow(c, 'zone', 9, D); assert.strictEqual(H.quote(c, 'zone', 12, D).price, Y.price[2]); assert.ok(H.quote(c, 'zone', 24, D).price, 'behind the house: any time');
  assert.strictEqual(F.digMax({}), 60); assert.strictEqual(F.digMax({ yz: [0, 2, 3, 5, 6, 8] }), 120); assert.strictEqual(F.digMax({ yz: Array.from({ length: Y.n }, (_, z) => z).filter(z => !Y.start.includes(z)) }), 310);
  console.log('ok   yard: 28 zones, old ground keeps its number, every lock can be reached');
}
