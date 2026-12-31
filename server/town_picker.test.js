'use strict';
// 🧺🏠 node server/town_picker.test.js: ป้าสอย (paid, seven days at most, only what got ripe in her time, bag or box, no EXP) and the pets at home; also a tap picks from anywhere in the own yard only
const A = require('node:assert/strict'), D = require('./data'), Y = D.YARDS[0], { HOME_PETS } = require('./homeup'), said = []; let t = 1e12, xp = 0, area = Y.id; const no = () => { }, H = 36e5;
const a = { house: 0, hown: {}, x: Y.x + 1, y: Y.y + 1, money: 21000 + 100, inv: {}, pets: ['shiba', 'tabby', 'corgi'], pet: 'shiba', fpos: { gsoil: [9, 4, 4], 'gsoil#2': [9, 5, 4], gfield: [9, 9, 9], yship: [0] }, ycrops: {} };
const town = { houses: [a], YARD_FL: 9, online: new Map(), fbase: k => k.split('#')[0], furnOf: p => Object.keys(p.fpos), areaId: () => area, now: () => t, ev: () => 0, lvl: () => 0, tier: () => 0, rint: x => x, sendRoster: no, markMe: no, nxEv: no, send: no, money: String, cd: () => true,
  addXp: () => xp++, quest: () => xp++, stat: (p, k) => { if (k === 'harvest') xp++; }, toast: (p, m) => said.push(m), spend: () => true, pay: (p, n) => p.money >= n && (p.money -= n) >= 0, petBondLv: () => 3, addItem: (p, k, n) => { p.inv[k] = (p.inv[k] || 0) + n; }, market: { rice: { mult: 1 } }, npcBuyPrice: () => 10, earn: (p, n) => (p.money += n, n) };
Object.assign(town, require('./town_rooms')(town)); Object.assign(town, require('./town_picker')(town));
const tick = () => { t += 4000; town.pickTick(a, t); };
a.ycrops = { gsoil: ['rice', t - 5, 1] }; tick(); A(a.ycrops.gsoil, 'not hired: hands off');
for (let i = 0; i < 9; i++) town.yardFarm(a, { op: 'pick' }); A.equal(a.money, 100); A.equal(a.pk.t, t + 7 * 864e5); 
a.ycrops['gsoil#2'] = ['rice', t + H, 1]; a.ycrops.gfield = ['rice', t - 1]; tick(); A.deepEqual(Object.keys(a.ycrops), ['gsoil#2']); const n = a.inv.rice; A(n >= 2); A.equal(a.pk.n, n); A.equal(xp, 0, 'no EXP, quests or medals for her work');
// away for ten days: what got ripe in her time is picked, what came later is not
a.ycrops = { gsoil: ['rice', a.pk.t - 5, 1], 'gsoil#2': ['rice', a.pk.t + 5, 1] }; t = a.pk.t + 3 * 864e5; tick(); A.deepEqual(Object.keys(a.ycrops), ['gsoil#2']);
// into the shipping box, paid by stars; without the box she falls back to the bag
a.money = 3000; town.yardFarm(a, { op: 'pick' }); A.equal(a.pk.n, 0, 'a new count for a new hire'); town.yardFarm(a, { op: 'pickto' }); A(!a.pk.s, 'no box yet'); a.fpos.yship = [9, 6, 6]; town.yardFarm(a, { op: 'pickto' }); A.equal(a.pk.s, 1);
const r = a.inv.rice; tick(); A.equal(a.inv.rice, r); A.equal(a.money, 15); A.equal(a.pk.c, 15); a.fpos.yship = [0]; a.ycrops = { gsoil: ['rice', t - 1, 1] }; tick(); A.equal(a.inv.rice, r + 1); A.equal(xp, 0);
// by hand: a tap from the far end of the yard, never from outside it; sowing and watering still need you there
a.pk = null; a.ycrops = { gsoil: ['rice', t - 1, 1] }; area = 'town'; town.yardFarm(a, { op: 'harvest', k: 'gsoil' }); A(a.ycrops.gsoil); area = Y.id; town.yardFarm(a, { op: 'harvest', k: 'gsoil' }); A(!a.ycrops.gsoil); A(xp > 0); a.inv.sd_rice = 1; town.yardFarm(a, { op: 'plant', crop: 'rice', k: 'gsoil' }); A(!a.ycrops.gsoil);   // save-ok
// pets at home
town.petHome(a, { id: 'nobody', on: 1 }); A(!a.hpet); town.petHome(a, { id: 'shiba', on: 1 }); town.petHome(a, { id: 'tabby', on: 1 }); town.petHome(a, { id: 'tabby', on: 1 }); A.equal(a.pet, ''); A.deepEqual(town.petsHome(a), [['shiba', 3, ''], ['tabby', 3, '']]);
town.petHome(a, { id: 'tabby', on: 1, y: 1 }); A.deepEqual(town.petsHome(a).map(p => p[3]), [undefined, 1], 'one inside, one in the garden'); town.petHome(a, { id: 'tabby', on: 1 }); A.deepEqual(a.ypet, []); town.petHome(a, { id: 'tabby', on: 1, y: 1 }); town.petHome(a, { id: 'tabby' }); A.deepEqual([a.hpet, a.ypet], [['shiba'], []]); town.petHome(a, { id: 'tabby', on: 1 });
a.pet = 'tabby'; A.equal(town.petsHome(a).length, 1, 'walking with its owner'); a.pets = ['corgi']; A.equal(town.petsHome(a).length, 0, 'given back'); a.pets = Object.keys(D.PETS).slice(0, 12); a.hpet = []; for (const id of a.pets) town.petHome(a, { id, on: 1 }); A.equal(a.hpet.length, HOME_PETS); town.petHome(a, { id: a.hpet[0] }); A.equal(a.hpet.length, HOME_PETS - 1);   // save-ok
a.hown = null; town.petHome(a, { id: a.pets[11], on: 1 }); A.equal(a.hpet.length, HOME_PETS - 1);   // save-ok
console.log('ok   ป้าสอย picks only in her paid time, bag or box, no EXP; pets live at home; a tap picks from anywhere in the own yard');
