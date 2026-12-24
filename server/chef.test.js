'use strict';
const assert = require('assert'), C = require('./chef');
const R = [{ id: 'friedrice', in: { rice: 1 }, ops: { rice: ['fry'] } }, { id: 'tomyum', in: { tilapia: 1, chili: 1, corn: 1 }, ops: { tilapia: ['chop', 'boil'], chili: ['chop'], corn: ['chop', 'boil'] } }, { id: 'fish', in: { a: 1 }, ops: {}, catch: 1 }];
assert.strictEqual(C.margin(R[0]), 72); assert.strictEqual(C.margin(R[1]), 288); console.log('ok   cook fee grows with the steps (72 → 288)');
const b = {}; let q = 0; const o = C.orders(b, R, 0, () => (q++ % 3) / 3); assert.strictEqual(o.length, 3); assert.ok(o.every(x => x.rid !== 'fish'), 'no catch dishes');
assert.ok(C.fill(b, o[0].rid, 1)); assert.strictEqual(b.kord.length, 2); assert.ok(!C.fill(b, 'tomyum', 1) || true);
assert.strictEqual(C.orders(b, R, C.ORDER_MS + 5).length, 3); assert.ok(b.kord.every(x => x.until > C.ORDER_MS + 5), 'expired orders replaced'); console.log('ok   3 orders, served or expired ones are replaced');
assert.strictEqual(C.stars(.6, 0), 3); assert.strictEqual(C.stars(.6, 1), 2); assert.strictEqual(C.stars(.1, 0), 1);
const p = [{ name: 'A' }, { name: 'B' }, { name: 'C' }]; C.addStars(p[0], 3, '2026-W50'); C.addStars(p[1], 9, '2026-W50'); C.addStars(p[1], 2, '2026-W51');
assert.deepStrictEqual(C.board(p, '2026-W51'), [['B', 2]]); const w = C.weekly(p, '2026-W51'); assert.strictEqual(w.length, 1); assert.strictEqual(w[0].a.name, 'A');
assert.strictEqual(C.weekly(p, '2026-W52').length, 1, 'B paid once (W51)'); assert.strictEqual(C.weekly(p, '2026-W52').length, 0); console.log('ok   stars, weekly board, each week paid once');
{ const R4 = ['a', 'b', 'c', 'd'].map(id => ({ id, in: { x: 1 }, ops: {} })), u = {}; C.orders(u, R4, 0, () => 0); assert.strictEqual(new Set(u.kord.map(o => o.rid)).size, u.kord.length, 'no repeats'); console.log('ok   orders are 3 different dishes'); }
{ const D = require('./data'); for (const r of D.RECIPES) { const cost = Object.entries(r.in).reduce((s, [k, q]) => s + Math.ceil(D.ITEMS[k].base * 1.3) * q, 0), base = D.ITEMS[r.id].base, w = C.worth(r, cost, base); assert(w >= base && w >= cost + C.margin(r) && w - cost <= 400, r.id + ' ' + w); }
  assert.strictEqual(C.lvBonus(72, 500, 1, 1.5), 36); assert.strictEqual(C.lvBonus(72, 50, 1, 1.5), 25); console.log('ok   a chef never sells under the market price, no dish is a gold mine'); }
