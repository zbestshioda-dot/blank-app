'use strict';
// node server/rivals.test.js — 👻 leaderboard rivals chase, lead, rest
const assert = require('node:assert/strict');
const V = require('./rivals');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('roster keeps saved money per slot', () => { const r = V.roster([{ w: 12345 }], [100000]); assert.equal(r.length, V.GHOST.length); assert.equal(r[0].w, 12345); assert.equal(r[0].n, 'Bankky'); });
T('few players: extra rivals sit below everyone', () => { assert.ok(V.want([50000], { k: 4, m: .06 }) < 50000); });
T('chase creeps up, never jumps', () => { const g = { k: 0, m: .035, w: 10000 }; V.step(g, [100000], 0); assert.ok(g.w > 10000 && g.w < 20000); assert.equal(g.st, 'chase'); });
T('chase turns to lead near the target', () => { const g = { k: 0, m: .035, w: 103400 }; V.step(g, [100000], 0); assert.equal(g.st, 'lead'); });
T('overtaken: rests 2-3 days', () => { const g = { k: 0, m: .035, w: 100000, st: 'lead', ahead: 1 }; V.step(g, [120000], 0, () => .5); assert.equal(g.st, 'rest'); assert.equal(g.until, 60 * 3600e3); });
T('never loses money', () => { for (const st of ['chase', 'lead', 'rest']) { const g = { k: 0, m: .035, w: 500000, st, until: 1e15 }; V.step(g, [1000], 0); assert.ok(g.w >= 500000, st); } });
T('rest ends: back to chase (or one lazy day more)', () => { const g = { k: 0, m: .035, w: 1000, st: 'rest', until: 5 }; V.step(g, [100000], 10, () => .9); assert.equal(g.st, 'chase'); const h = { k: 0, m: .035, w: 1000, st: 'rest', until: 5 }; V.step(h, [100000], 10, () => .1); assert.equal(h.st, 'rest'); assert.equal(h.until, 10 + 24 * 3600e3); });
