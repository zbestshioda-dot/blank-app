'use strict';
const assert = require('node:assert/strict');
const OB = require('./onboard');
const a = { ob: { s: 0 }, x: 0, y: 0 };   // joined before 28 Dec: the five first steps, to their end
assert.equal(OB.on(a), true); assert.equal(OB.hud(a), 0);
assert.equal(OB.ev(a, 'eat', 1), null, 'wrong step does nothing');
assert.equal(OB.ev(a, 'talk:staff_beggar', 1).money, 100); assert.equal(a.ob.s, 1); assert.equal(OB.hud(a), 1);
assert.equal(OB.noFood(a, true), ''); assert.equal(OB.noFood(a, false), 'bread', 'gave the bread away: one more'); assert.equal(OB.noFood(a, false), 'pass', 'and never stuck');
assert.ok(OB.ev(a, 'eat', 1)); assert.equal(OB.noFood(a, false), '');
const stn = id => id === 'pier_l1' ? { x: 10, y: 10, r: 1.3 } : null;
assert.equal(OB.atKey(a, stn), null, 'far away');
a.x = 11; a.y = 11; assert.equal(OB.atKey(a, stn), 'at:pier_l1');
assert.ok(OB.ev(a, 'at:pier_l1', 1)); assert.equal(OB.hud(a), 3);
assert.ok(OB.ev(a, 'fish', 1));
const r = OB.ev(a, 'sell', 5); assert.equal(r.fin, true); assert.equal(r.gems, OB.END.gems); assert.equal(a.ob.done, 5);
assert.equal(OB.on(a), false); assert.equal(OB.ev(a, 'sell', 6), null, 'pays once');
// 🌱 28 Dec: pick a life first. Fish = three steps here, everything on screen from the second goal on
{
  const f = { ob: OB.fresh(), x: 0, y: 0 }; assert.equal(OB.view(f).id, 'pier', 'nobody has to pick: fish is where it starts'); assert.equal(OB.hud(f), 1);
  assert.equal(OB.way(f, 'constructor', 1), '', 'only the six'); assert.equal(OB.way(f, 'fish', 1), 'fish'); assert.equal(OB.on(f), true);
  let lc = 0, gem = 0; for (const e of ['at:pier_l1', 'fish', 'sell']) { const r = OB.ev(f, e, 9); lc += r.money; gem += r.gems; } assert.equal(OB.on(f), false);
  assert.equal(lc, OB.WAY_PAY + OB.END.money); assert.equal(gem, OB.END.gems); assert.equal(OB.way(f, 'home', 2), '', 'not after it was paid');
  const h = { ob: OB.fresh() }; assert.equal(OB.way(h, 'home', 7), 'home'); assert.equal(OB.on(h), false); assert.equal(h.ob.done, 7); assert.equal(OB.way(h, 'veg', 8), '', 'once');
  const half = { ob: OB.fresh(), x: 0, y: 0 }; OB.ev(half, 'at:pier_l1', 1); assert.equal(OB.way(half, 'job', 2), '', 'a step was paid already');
  assert.equal(OB.way({ ob: { s: 0 } }, 'job', 1), '', 'joined before: no'); assert.equal(OB.way({}, 'job', 1), '');
  assert.deepEqual(OB.picked([f, h, {}, half]), { fish: 1, home: 1 });
}
const b = { ob: OB.fresh() }; assert.equal(OB.skip(b, 2), true); assert.equal(OB.on(b), false); assert.equal(OB.skip(b, 3), false);
assert.equal(OB.on({}), false, 'older players: no onboarding'); assert.equal(OB.hud({}), 3);
console.log('ok   onboarding: real actions move it, one step at a time, pays once, skip, older players untouched');
