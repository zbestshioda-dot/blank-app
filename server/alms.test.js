'use strict';
// 🥣 alms for ตาผล (town_mood.js donate): the money leaves once, only the first gifts of a day count, never from afar or while he is away
const assert = require('node:assert/strict'), D = require('./data');
let day = 'd1'; const phon = { id: -101, c: 'beggar', worker: {}, on: true, name: 'ตาผล (ขอทาน)', area: 'town', x: 5, y: 5 }, said = [], stats = {};
const town = { npcs: [phon, { id: -102, c: 'rider', worker: {}, on: true, area: 'town', x: 5, y: 5 }], cd: () => true, areaId: o => o.area, dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp: (v, a, b) => Math.max(a, Math.min(b, v)), dayKey: () => day,
  pay: (a, n) => a.money >= n && !!(a.money -= n, 1), stat: (a, k) => { stats[k] = (stats[k] || 0) + 1; }, markMe() { }, botSay() { }, pick: L => L[0], money: n => n + ' LC', toast: (a, t) => { said.push(t); }, nearPlayer: () => null, godLock: () => false, sendRoster() { } };
const { donate } = require('./town_mood')(town), a = { area: 'town', x: 6, y: 5, money: 1000, happy: 80 }, give = (amt, to = -101) => donate(a, { to, amt });
give(100); assert.equal(a.money, 900); assert.equal(stats.donated, 1); for (let i = 0; i < 4; i++) give(20); assert.equal(a.money, 820); assert.equal(stats.donated, D.HAPPY.npcAlms, 'three count'); assert(/เต็มที่/.test(said.at(-1)));
day = 'd2'; give(20); assert.equal(stats.donated, 4, 'a new day'); give(5000); assert.equal(a.money, 800); assert.equal(stats.donated, 4, 'no money, no good deed'); assert.equal(a.almD.n, 1);
give(50, -102); a.x = 50; give(50); a.x = 6; phon.on = false; give(50); assert.equal(a.money, 800, 'nobody there, nothing paid'); phon.on = true; give(-50); assert.equal(a.money, 799, 'never below 1');
console.log('ok   alms for ตาผล: paid once, three a day count, only beside him');
