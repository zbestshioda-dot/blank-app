'use strict';
const assert = require('assert'), G = require('./gdecor');
const ok = (n, f) => { f(); console.log('ok  ', n); };
ok('73 pieces, garden ones go outside', () => { assert.strictEqual(G.LIST.length, 73); assert.ok(G.DEC.gg01.out); assert.ok(!G.DEC.gi01.out); });
ok('only the boss with money buys', () => {
  assert.ok(G.buyWhy({ bank: 1e6 }, 'mem', 'gi01'));
  assert.ok(G.buyWhy({ bank: 1e6 }, 'vice', 'gi01'));
  assert.ok(G.buyWhy({ bank: 0 }, 'boss', 'gi01'));
  assert.strictEqual(G.buyWhy({ bank: 1e6, gd: [] }, 'boss', 'gi01'), null);
  assert.ok(G.buyWhy({ bank: 1e6 }, 'boss', 'xx'));
});
ok('second copy gets #2', () => assert.strictEqual(G.newKey(['gi05'], 'gi05'), 'gi05#2'));
ok('spot: room vs garden, clamped', () => {
  assert.deepStrictEqual(G.spot('gi01', 14, 15, 1), [1, 14, 15]);         // Lv.1 room = x 9..35, y 10..26
  assert.strictEqual(G.spot('gi01', 5, 15, 1), null);                       // walled off at Lv.1
  assert.deepStrictEqual(G.spot('gi01', 5, 15, 10), [1, 5, 15]);            // open at Lv.10
  assert.deepStrictEqual(G.spot('gg01#2', 39, 32, 1), [9, 39, 32]);
  assert.deepStrictEqual(G.spot('gi01', 10.2, 11.2, 1), [1, 10.5, 12.25]);
});
ok('sell back half', () => assert.strictEqual(G.back('gi01#3'), 11000));
ok('bank: buy takes the price, sell back gives half, vice may arrange but not sell', () => {
  const g = { bank: 50000, hq: { sl: 2 } };
  assert.ok(G.apply(g, 'boss', { op: 'gdbuy', k: 'gi01' }).ok); assert.strictEqual(g.bank, 28000); assert.deepStrictEqual(g.gd, ['gi01']);
  assert.ok(G.apply(g, 'vice', { op: 'gdbuy', k: 'gi02' }).err); assert.strictEqual(g.bank, 28000);
  assert.strictEqual(G.apply(g, 'vice', { op: 'gdput', k: 'gi01', x: 14, y: 15 }, { gs: 2, out: false, x: 14, y: 16 }).ok, ''); assert.deepStrictEqual(g.gp.gi01, [1, 14, 15, 0]);
  assert.ok(G.apply(g, 'vice', { op: 'gdput', k: 'gi01', x: 5, y: 5 }, { gs: 3, out: false, x: 5, y: 6 }).err);   // someone else's HQ
  assert.ok(G.apply(g, 'mem', { op: 'gdstore', k: 'gi01' }).err);
  assert.ok(G.apply(g, 'vice', { op: 'gdsell', k: 'gi01' }).err); assert.strictEqual(g.bank, 28000);
  assert.ok(G.apply(g, 'boss', { op: 'gdsell', k: 'gi01' }).ok); assert.strictEqual(g.bank, 39000); assert.deepStrictEqual(g.gd, []); assert.strictEqual(g.gp.gi01, undefined);
});
ok('top edge: wall 1.4, garden 1.6, floor 2.2', () => { assert.strictEqual(G.top('gi24'), 1.4); assert.strictEqual(G.top('gg01#2'), 1.6); assert.strictEqual(G.top('gi01'), 2.2); });
ok('luxury: placed pieces only, 1 per 10k, capped', () => {
  assert.strictEqual(G.lux({ gd: ['gi01', 'gi02'], gp: { gi01: [1, 5, 5, 0] } }), 2);   // throne 22k placed, sofa stored
  assert.strictEqual(G.lux({ gp: Object.fromEntries(Array.from({ length: 40 }, (_, i) => ['gi01#' + i, [1, 5, 5, 0]])) }), G.LUX_MAX);
  assert.strictEqual(G.lux(null), 0);
});
ok('use: only placed, own HQ, right floor, close enough', () => {
  const g = { hq: { sl: 2 }, gp: { gi02: [1, 5, 6, 0], gg04: [9, 10, 10, 0], gi10: [1, 3, 3, 0] } }, at = (x, y, out, gs = 2) => ({ gs, out, x, y });
  assert.strictEqual(G.useOf(g, 'gi02', at(5, 7)).u, 'sit');
  assert.strictEqual(G.USE.gi37, 'sleep'); assert.ok(G.DEC.gi37.p > 0);   // 🛏️ gang bed
  assert.strictEqual(G.useOf(g, 'gg04', at(10, 11, true)).u, 'food');
  assert.strictEqual(G.useOf(g, 'gi10', at(3, 4)).err, '');          // a statue: nothing to use
  assert.strictEqual(G.useOf(g, 'gi02', at(5, 7, false, 1)).err, ''); // another gang's HQ
  assert.strictEqual(G.useOf(g, 'gi02', at(5, 7, true)).err, '');     // garden, piece is in the room
  assert.strictEqual(G.useOf(g, 'gi06', at(5, 7)).err, '');           // not placed
  assert.ok(G.useOf(g, 'gi02', at(12, 12)).err);                       // too far
  assert.strictEqual(G.useOf({ ...g, gp: { gi23: [1, 5, 1.4, 0] } }, 'gi23', at(5, 4.2)).u, 'game');   // wall piece: a bit more reach
  assert.strictEqual(G.useOf(g, 'gi02', null).err, '');
});
ok('game score: capped by time and max, too fast = not ok', () => {
  const A = { min: 3, max: 40, rate: 2 }, F = { min: 3, max: 6 };
  assert.deepStrictEqual(G.gameScore(A, 5, 999), { sc: 11, rec: 11, ok: true });
  assert.deepStrictEqual(G.gameScore(A, 1, 3), { sc: 3, rec: 3, ok: false });
  assert.deepStrictEqual(G.gameScore(F, 10, 99), { sc: 6, rec: 6, ok: true });
  assert.deepStrictEqual(G.gameScore(A, 300, 55), { sc: 40, rec: 55, ok: true });   // a long race past the cap: the record still counts
  assert.strictEqual(G.gameScore(F, 10, 'x').sc, 0);
  assert.strictEqual(G.gamePts(F, 0), 1); assert.strictEqual(G.gamePts(F, 6), 5);
});
ok('party: boss/vice, grill or campfire placed, once a day, bank', () => {
  const g = { bank: 9999, gp: { gg06: [9, 5, 5, 0] } };
  assert.ok(G.partyWhy(g, 'mem', 'd1'));
  assert.strictEqual(G.partyWhy(g, 'vice', 'd1'), null);
  assert.ok(G.partyWhy({ bank: 9999, gp: {} }, 'boss', 'd1'));
  assert.ok(G.partyWhy({ ...g, party: { day: 'd1' } }, 'boss', 'd1'));
  assert.ok(G.partyWhy({ ...g, bank: 10 }, 'boss', 'd1'));
});
ok('party pay: guests only, grows with guests, ends an hour after', () => {
  const g = { party: { until: 1000, who: ['a', 'b', 'c'] } };
  assert.ok(Math.abs(G.partyPay(g, 'a', 500) - .08) < 1e-9);
  assert.strictEqual(G.partyPay(g, 'z', 500), 0);
  assert.strictEqual(G.partyPay(g, 'a', 1000 + 3600e3 + 1), 0);
  assert.strictEqual(G.partyPay({ party: { until: 1e9, who: Array(50).fill('a') } }, 'a', 0), G.PARTY.max);
  assert.strictEqual(G.partyPay(null, 'a', 0), 0);
});
ok('house level: rooms grow to the whole slot, nested, door fixed', () => {
  assert.deepStrictEqual(G.fit(1, false), [9, 10, 26, 16]); assert.deepStrictEqual(G.fit(10, false), [0, 0, 44, 26]);
  assert.deepStrictEqual(G.fit(1, true), [9, 12, 32, 26]); assert.deepStrictEqual(G.fit(10, true), [0, 0, 50, 38]);
  for (let lv = 2; lv <= 10; lv++) for (const out of [false, true]) { const a = G.fit(lv - 1, out), b = G.fit(lv, out);
    assert.ok(b[0] <= a[0] && b[1] <= a[1] && b[0] + b[2] >= a[0] + a[2] && b[1] + b[3] === a[1] + a[3]); }
  const t = G.tiles(1, false); assert.strictEqual(t.length, 26); assert.strictEqual(t[25].slice(21, 23), 'DD'); assert.strictEqual(t[11][10], 'i'); assert.strictEqual(t[11][9], '#');
  const y = G.tiles(10, true); assert.strictEqual(y[0][0], 'T'); assert.strictEqual(y[1][1], '.');
});
ok('migrate: new gangs untouched, pieces moved twice go back, nothing left off the room', () => {
  const n = { lvl: 1, gp: { gi01: [1, 14, 15, 0] } }; assert.ok(G.migrate(n)); assert.deepStrictEqual(n.gp.gi01, [1, 14, 15, 0]); assert.ok(!G.migrate(n));
  const g = { lvl: 1, gpv: 2, gp: { gi01: [1, 23, 25, 0], gw01: [9, 46, 46, 0] } }; assert.ok(G.migrate(g));
  assert.deepStrictEqual(g.gp.gi01, [1, 14, 15, 0]); assert.deepStrictEqual(g.gp.gw01, [9, 37, 34, 0]);
  const ok2 = { lvl: 1, gpv: 2, gp: { gi01: [1, 14, 15, 0] } }; G.migrate(ok2); assert.deepStrictEqual(ok2.gp.gi01, [1, 14, 15, 0]);
  const far = { lvl: 1, gpv: 2, gp: { gi01: [1, 60, 60, 0] } }; G.migrate(far); const [x0, y0, w, h] = G.fit(1, false);
  assert.ok(far.gp.gi01[1] <= x0 + w - 1 && far.gp.gi01[2] <= y0 + h - 1);
});
ok('no piece limit', () => { const g = { bank: 1e9, gd: Array.from({ length: 200 }, (_, i) => 'gi09#' + i) }; assert.strictEqual(G.buyWhy(g, 'boss', 'gi09'), null); });
ok('warehouse: given once, movable, never stored/sold/bought', () => {
  const g = { bank: 1e6, hq: { sl: 0 }, lvl: 1 };
  assert.ok(G.ensureWh(g)); assert.ok(!G.ensureWh(g)); assert.deepStrictEqual(g.gd, ['gw01']); assert.strictEqual(g.gp.gw01[0], 9);
  assert.ok(G.spot('gw01', 20, 20, 1));
  assert.ok(G.apply(g, 'boss', { op: 'gdstore', k: 'gw01' }).err); assert.ok(G.apply(g, 'boss', { op: 'gdsell', k: 'gw01' }).err); assert.ok(g.gp.gw01);
  assert.ok(G.buyWhy(g, 'boss', 'gw01')); assert.strictEqual(G.lux(g), 0);
  assert.strictEqual(G.useOf(g, 'gw01', { gs: 0, out: true, x: 37, y: 35 }).u, 'store');
});
ok('pop grows with luxury, caps grow with house level', () => {
  assert.deepStrictEqual(G.pop(0), { e: 10, h: 5 }); assert.deepStrictEqual(G.pop(30), { e: 40, h: 20 });
  assert.deepStrictEqual(G.capUp(10), { e: 30, h: 20 }); assert.deepStrictEqual(G.capUp(0), { e: 0, h: 0 });
});
