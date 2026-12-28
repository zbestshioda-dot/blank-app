'use strict';
const assert = require('node:assert/strict');
const D = require('./data'), farm = require('./farm');
const yard = D.YARDS[0], id = 'veg_pea';
const a = { house: 0, x: yard.x + yard.fx + 4, y: yard.y + yard.fy + 4, money: 5000, inv: { sd_veg_pea: 2, hoe: 1, wcan: 1 },
  fpos: { gsoil: [9, 4, 4], yglass: [9, 6, 5], yship: [0] } };
let t = Date.now(), rain = false, paid = 0;
const noop = () => {};
const town = {
  houses: [a], YARD_FL: 9, online: new Map(), fbase: k => k, furnOf: p => Object.keys(p.fpos),
  areaId: () => yard.id, now: () => t, ev: k => rain && k === 'rain', lvl: () => 0, tier: () => 0, rint: () => 1,
  sendRoster: noop, markMe: noop, stat: noop, toast: noop, nxEv: noop, addXp: noop, quest: noop, send: noop, money: String,
  spend: () => true, pay: (p, n) => p.money >= n && (p.money -= n) >= 0,
  addItem: (p, k, n) => { p.inv[k] = (p.inv[k] || 0) + n; },
  market: { [id]: { mult: 1 } }, npcBuyPrice: () => 10, earn: (p, n) => (paid += n),
};
const { yardFarm } = require('./town_rooms')(town);
const act = (op, tool) => yardFarm(a, { op, tool, k: 'gsoil', crop: id });
assert.deepEqual(Array.from({ length: 12 }, (_, m) => farm.gardenSeason(m)), [3,3,0,0,0,1,1,1,2,2,2,3]);
assert.equal(Object.keys(D.CROPS).filter(k => k.startsWith('veg_')).length, 30);
assert.equal(farm.grade(['rice', 0, 0]), 0);
assert.equal(farm.yieldBonus(['rice', 0, 1, 1, 1, 1]), 3);
act('upgrade', 'wcan');
assert.equal(a.money, 5000);
assert.equal(a.farmKit, undefined);
const gear = require('./gear');
a.inv.in_cu = 4;
for (const tool of ['hoe', 'wcan']) assert.ok(gear.send(a, 'farm_' + tool + '_1', 0).ok);
assert.equal(gear.claim(a, 7200000).length, 2);
assert.equal(a.money, 3000);
act('plant');
const pl = a.ycrops.gsoil;
assert.equal(a.inv.sd_veg_pea, 1);
assert.equal(pl[3], 1);
act('water');
assert.equal(pl[1] - t, D.CROPS[id].grow * 800);
act('fertilize'); act('fertilize');
assert.equal(a.money, 2995);
assert.equal(farm.grade(pl), 3);
act('ship');
assert.equal(paid, 0);
t = pl[1] + 1;
act('ship');
assert.equal(a.ycrops.gsoil, pl);
a.fpos.yship = [9, 5, 5];
act('ship'); act('ship');
assert.equal(paid, 30 * (1 + farm.yieldBonus(pl)));
assert.equal(a.inv[id], undefined);
assert.equal(a.ycrops.gsoil, undefined);
rain = true;
act('plant');
assert.equal(a.ycrops.gsoil[2], 1);
t = a.ycrops.gsoil[1] + 1;
act('harvest');
assert.equal(a.inv[id], 2);
console.log('ok   yard seasons, tools, watering, quality, shipping once, rain and bag');

a.money = 12000;
assert.equal(gear.send(a, 'farm_hoe_2', 0).ok, false);
assert.equal(a.money, 12000);
Object.assign(a.inv, { in_ag: 4, in_au: 6, in_di: 2 });
const before = { ...a.inv };
assert.ok(gear.send(a, 'farm_hoe_2', 0).ok);
assert.ok(gear.cancel(a, 0, 1).ok);
assert.equal(a.money, 12000);
assert.deepEqual(a.inv, before);
for (const tool of ['hoe', 'wcan']) {
  const send = level => gear.send(a, 'farm_' + tool + '_' + level, 0).ok;
  assert.equal(send(3), false);
  assert.ok(send(2));
  assert.equal(send(2), false);
  assert.equal(gear.claim(a, 7199999).length, 0);
  assert.equal(a.farmKit[tool], 1);
  gear.claim(a, 7200000);
  assert.equal(a.farmKit[tool], 2);
  assert.ok(send(3));
  gear.claim(a, 21600000);
  assert.equal(a.farmKit[tool], 3);
  assert.equal(send(3), false);
}
assert.equal(a.money, 0);
assert.equal(a.inv.in_di, undefined);
rain = false;
a.inv.sd_veg_pea = 1;
act('plant');
act('water');
assert.equal(a.ycrops.gsoil[1] - t, D.CROPS[id].grow * 600);

// Existing soil saves have three fields. Big beds have two.
const oldPlot = [9, 4, 4];
a.fpos.gsoil = oldPlot;
a.ycrops.gsoil = ['carrot', t + 60000, 0];
act('harvest');
assert.deepEqual(a.ycrops.gsoil, ['carrot', t + 60000, 0]);
act('water');
assert.equal(a.ycrops.gsoil[2], 1);
t += 60001;
act('harvest');
assert.equal(a.inv.carrot, 1);
assert.deepEqual(a.fpos.gsoil, oldPlot);
a.ycrops.gsoil = ['tomato', t - 1, 1];
act('harvest');
assert.equal(a.inv.tomato, 1);
a.fpos.gfield = [9, 5, 4];
a.ycrops.gfield = ['rice', t - 1];
yardFarm(a, { op: 'harvest', k: 'gfield' });
assert.ok(a.inv.rice > 0);
