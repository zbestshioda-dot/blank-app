'use strict';
// node server/keeper.test.js — the NPC goalkeepers at the football ground
const assert = require('node:assert/strict');
const K = require('./keeper');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const P = { x: 58, w: 18 };
T('moves toward the ball, no faster than its speed', () => { const y = K.step(109, { y: 110 }, 109, 1.5, .1); assert.ok(y > 109 && y <= 109 + K.SPEED * .1 + 1e-9); });
T('stays inside the posts', () => assert.ok(K.step(110.15, { y: 200 }, 109, 1.5, 5) <= 109 + 1.15 + 1e-9));
T('stops a shot at the keeper', () => { const b = { x: 58.3, y: 109.2, vx: -8, vy: 0 }; assert.equal(K.save(0, 109, b, P, () => .5), true); assert.ok(b.vx > 0); });
T('a corner shot beats the keeper', () => assert.equal(K.save(0, 109, { x: 58.3, y: 110.3, vx: -8, vy: 0 }, P), false));
T('a ball rolling away is never "saved"', () => assert.equal(K.save(0, 109, { x: 58.3, y: 109, vx: 3, vy: 0 }, P), false));
T('right goal works the same way', () => { const b = { x: 75.7, y: 109, vx: 8, vy: 0 }; assert.equal(K.save(1, 109, b, P, () => .5), true); assert.ok(b.vx < 0); });
