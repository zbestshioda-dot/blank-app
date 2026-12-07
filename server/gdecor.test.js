'use strict';
const assert = require('assert'), G = require('./gdecor');
const ok = (n, f) => { f(); console.log('ok  ', n); };
ok('72 pieces, garden ones go outside', () => { assert.strictEqual(G.LIST.length, 72); assert.ok(G.DEC.gg01.out); assert.ok(!G.DEC.gi01.out); });
ok('only the boss with money buys', () => {
  assert.ok(G.buyWhy({ bank: 1e6 }, 'mem', 'gi01'));
  assert.ok(G.buyWhy({ bank: 1e6 }, 'vice', 'gi01'));
  assert.ok(G.buyWhy({ bank: 0 }, 'boss', 'gi01'));
  assert.strictEqual(G.buyWhy({ bank: 1e6, gd: [] }, 'boss', 'gi01'), null);
  assert.ok(G.buyWhy({ bank: 1e6 }, 'boss', 'xx'));
});
ok('second copy gets #2', () => assert.strictEqual(G.newKey(['gi05'], 'gi05'), 'gi05#2'));
ok('spot: room vs garden, clamped', () => {
  assert.deepStrictEqual(G.spot('gi01', 5, 5), [1, 5, 5]);
  assert.strictEqual(G.spot('gi01', 30, 5), null);
  assert.deepStrictEqual(G.spot('gg01#2', 30, 20), [9, 30, 20]);
  assert.deepStrictEqual(G.spot('gi01', 1.2, 1.2), [1, 1.5, 2.25]);
});
ok('sell back half', () => assert.strictEqual(G.back('gi01#3'), 11000));
ok('bank: buy takes the price, sell back gives half, vice may arrange but not sell', () => {
  const g = { bank: 50000, hq: { sl: 2 } };
  assert.ok(G.apply(g, 'boss', { op: 'gdbuy', k: 'gi01' }).ok); assert.strictEqual(g.bank, 28000); assert.deepStrictEqual(g.gd, ['gi01']);
  assert.ok(G.apply(g, 'vice', { op: 'gdbuy', k: 'gi02' }).err); assert.strictEqual(g.bank, 28000);
  assert.strictEqual(G.apply(g, 'vice', { op: 'gdput', k: 'gi01', x: 5, y: 5 }, { gs: 2, out: false, x: 5, y: 6 }).ok, ''); assert.deepStrictEqual(g.gp.gi01, [1, 5, 5, 0]);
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
  assert.deepStrictEqual(G.gameScore(A, 5, 999), { sc: 11, ok: true });
  assert.deepStrictEqual(G.gameScore(A, 1, 3), { sc: 3, ok: false });
  assert.deepStrictEqual(G.gameScore(F, 10, 99), { sc: 6, ok: true });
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
