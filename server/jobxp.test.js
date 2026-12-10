'use strict';
const assert = require('assert'), X = require('./jobxp');
const ok = (n, f) => { f(); console.log('ok  ', n); };
const actionsTo = (c, L) => { let xp = 0, k = 0; while (X.lvXp(c, xp) < L) { xp += X.gain(c, X.lvXp(c, xp), 1); k++; } return k; };
ok('office climbs like other jobs (within 10%) on games/missions', () => {
  for (const L of [5, 10, 20]) { const o = actionsTo('office', L), p = actionsTo('police', L); assert.ok(Math.abs(o - p) / p < .1, `Lv${L}: office ${o} police ${p}`); }
});
ok('office shift still gives a whole office-XP; old office levels unchanged', () => {
  assert.strictEqual(X.gain('office', 7, 1, true), 1); assert.strictEqual(X.lvXp('office', 30), 11); assert.strictEqual(X.lvXp('police', 0), 1);
});
ok('mission-only careers get 2.5 per mission, others 1.5', () => {
  assert.strictEqual(X.misXp('mechanic'), 2.5); assert.strictEqual(X.misXp('police'), 1.5); assert.strictEqual(X.misXp('office'), 1.5);
});
