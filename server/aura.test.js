'use strict';
const assert = require('assert'), A = require('./aura');
const ok = (n, f) => { f(); console.log('ok  ', n); };
ok('unknown id: null, nothing changed', () => { const a = {}; assert.equal(A.wear(a, 'nope', { pay: () => true }), null); assert.equal(a.aura, undefined); });
ok('LC aura: paid once, then free to wear again', () => {
  let paid = 0; const a = {}, pay = c => { paid += c; return true; };
  assert.equal(A.wear(a, 'lux_crown', { pay }).def.id, 'lux_crown'); assert.equal(paid, 7500000); assert.deepEqual(a.auras, ['lux_crown']);
  a.aura = ''; A.wear(a, 'lux_crown', { pay }); assert.equal(paid, 7500000); assert.equal(a.aura, 'lux_crown');   // save-ok: test object
});
ok('LC short: err "" (pay toasts), not owned, not worn', () => { const a = {}; const r = A.wear(a, 'lux_rose', { pay: () => false }); assert.equal(r.err, ''); assert.deepEqual(a.auras, []); assert.equal(a.aura, undefined); });
ok('gem aura: needs gems, admin free', () => {
  const a = { gems: 10 }; assert.match(A.wear(a, 'sparkle', { pay: () => true }).err, /เพชรไม่พอ/); assert.equal(a.gems, 10);
  const b = { gems: 100 }; A.wear(b, 'sparkle', { pay: () => true }); assert.equal(b.gems, 20);
  const c = { gems: 0 }; A.wear(c, 'rainbow', { godGems: true, pay: () => true }); assert.equal(c.gems, 0); assert.equal(c.aura, 'rainbow');
});
ok('client draw data: only lux_*, emoji + colour', () => { assert.deepEqual(Object.keys(A.AURA_FX).sort(), ['lux_crown', 'lux_fire', 'lux_gem', 'lux_rose']); for (const v of Object.values(A.AURA_FX)) assert.ok(v.p && /^#/.test(v.col)); });
