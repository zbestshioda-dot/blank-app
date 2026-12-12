'use strict';
// node server/arcade.test.js — game centre: claw, tickets, plush set
const assert = require('node:assert/strict');
const A = require('./arcade'), D = require('./data');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const aim = D.ARCADE.claw.aim, toy = { x: .5 };
T('claw: close drop on a held toy catches', () => assert.ok(A.clawOk(toy, true, .5 + aim * .9, aim, 5)));
T('claw: miss, dropped toy, too fast or too slow fails', () => { assert.ok(!A.clawOk(toy, true, .5 + aim * 1.1, aim, 5)); assert.ok(!A.clawOk(toy, false, .5, aim, 5)); assert.ok(!A.clawOk(toy, true, .5, aim, 1)); assert.ok(!A.clawOk(toy, true, .5, aim, 130)); assert.ok(!A.clawOk(null, true, .5, aim, 5)); assert.ok(!A.clawOk(toy, true, NaN, aim, 5)); });
const G = Object.values(D.ARCADE.games)[0];
T('score capped by time played and the game max', () => { const r = A.arcScore(G, G.min + 1, 1e9); assert.ok(r.sc <= G.max && r.sc <= Math.floor(G.rate * (G.min + 1)) + 1); assert.equal(r.tix, Math.round(r.sc * G.per)); });
T('too short or too long: no tickets', () => { assert.equal(A.arcScore(G, Math.max(0, G.min - .5), 50).tix, 0); assert.equal(A.arcScore(G, 200, 50).tix, 0); });
T('bad score counts as 0', () => assert.equal(A.arcScore(G, G.min + 5, 'x').sc, 0));
T('plush set: all prizes needed', () => { const ks = Object.keys(D.ARCADE.prizes); assert.ok(A.setDone(ks, D.ARCADE.prizes)); assert.ok(!A.setDone(ks.slice(1), D.ARCADE.prizes)); });
