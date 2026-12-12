'use strict';
// node server/coop.test.js — the town's daily co-op goal
const assert = require('node:assert/strict');
const C = require('./coop');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('each day picks a goal, days rotate through all', () => { const s = new Set(); for (let i = 0; i < 10; i++) s.add(C.fresh(new Date(Date.UTC(2026, 11, 1) + i * 864e5).toISOString().slice(0, 10)).i); assert.equal(s.size, C.GOALS.length); });
T('jobs of every career count as work', () => { assert.equal(C.kind('job_police'), 'work'); assert.equal(C.kind('deliver'), 'work'); assert.equal(C.kind('fish'), 'fish'); });
T('only the goal type counts; reaching it sets done once', () => {
  const c = C.fresh('2026-12-12'), g = C.GOALS[c.i], other = C.GOALS[(c.i + 1) % C.GOALS.length].type;
  assert.equal(C.add(c, 'a', other, 5, 1), false); assert.equal(c.got, 0);
  assert.equal(C.add(c, 'a', g.type, g.n - 1, 1), false); assert.equal(C.add(c, 'b', g.type, 1, 2), true); assert.equal(c.done, 2);
  assert.equal(C.add(c, 'b', g.type, 1, 3), false); assert.equal(c.got, g.n);
});
T(`gift only for ${C.MIN}+ and only once`, () => { const c = C.fresh('2026-12-12'), g = C.GOALS[c.i]; C.add(c, 'a', g.type, g.n - 2, 1); C.add(c, 'b', g.type, 2, 1); assert.ok(C.owed(c, 'a')); assert.ok(!C.owed(c, 'b')); c.paid.a = 1; assert.ok(!C.owed(c, 'a')); });
T('bad numbers are ignored', () => { const c = C.fresh('2026-12-12'), g = C.GOALS[c.i]; for (const n of [0, -5, NaN]) assert.equal(C.add(c, 'a', g.type, n, 1), false); assert.equal(c.got, 0); });
