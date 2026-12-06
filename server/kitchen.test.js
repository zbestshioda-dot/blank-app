const assert = require('assert'); const K = require('./kitchen');
const COOK = { chop: 2, fry: 3, boil: 5, grill: 4, window: { boil: 3, grill: 2 } };
const item = id => ({ name: id, icon: '🍲' });
const order = () => ({ rid: 'soup', hand: -1, plated: false, ckAt: 0, comps: [
  { ing: 'veg', ops: ['chop', 'boil'], k: 0, at: 'pantry', t: 0, prog: 0, ready: false, burnt: false },
  { ing: 'pork', ops: ['grill'], k: 0, at: 'pantry', t: 0, prog: 0, ready: false, burnt: false }] });
const o = (t = 0, has = true) => ({ t, item, has: () => has, grillMax: 1 });
const c = order();
// pick up veg; hands full; wrong station; chop on the board
assert.deepStrictEqual(K.use(c, 'pantry', o()), { mark: 1, fx: 'pick' }); assert.strictEqual(c.hand, 0);
assert.deepStrictEqual(K.use(c, 'pantry', o()), { mark: 1 }); assert(c.hand === -1 && c.comps[0].at === 'pantry');   // put back
K.use(c, 'pantry', o());
assert(K.use(c, 'pot', o()).say.includes('เขียง'));
assert.deepStrictEqual(K.use(c, 'board', o()), { mark: 1, fx: 'board' });
assert(K.use(c, 'board', o()).say.includes('ยืนอยู่'));                         // not chopped yet
let r = K.tick(c, 0, 1, () => false, COOK); assert(!r.live && c.comps[0].prog === 0);   // walked away: no progress
r = K.tick(c, 0, 2, () => true, COOK); assert(r.live && r.changed && r.ev[0].fx === 'ready');
assert.deepStrictEqual(K.use(c, 'board', o()), { mark: 1, fx: 'pick' }); assert.strictEqual(c.comps[0].k, 1);
assert(K.use(c, 'plate', o()).say.includes('ต้ม'));                             // still needs boiling
K.use(c, 'pot', o(1000));
r = K.tick(c, 6000, .1, () => true, COOK); assert.deepStrictEqual(r.ev, [{ fx: 'ready' }]);
r = K.tick(c, 9500, .1, () => true, COOK); assert.deepStrictEqual(r.ev, [{ fx: 'burnt', ing: 'veg', at: 'pot' }]);
// burnt: a spare starts it again; no spare loses the order
r = K.use(c, 'pot', o()); assert(r.use === 'veg' && c.comps[0].at === 'pantry' && c.comps[0].k === 0);
const c2 = order(); c2.comps[1].at = 'grill'; c2.comps[1].burnt = true;
assert(K.use(c2, 'grill', o(0, false)).fail);
// grill full; plate when done
const c3 = order(); c3.comps[0].at = 'grill'; c3.comps[0].k = 1; c3.comps[0].ops = ['x', 'grill']; c3.hand = 1; c3.comps[1].at = 'hand';
assert(K.use(c3, 'grill', o()).say.includes('เต็ม'));
const c4 = order(); for (const cp of c4.comps) { cp.k = cp.ops.length; cp.at = 'plate'; } c4.comps[1].at = 'hand'; c4.hand = 1;
r = K.use(c4, 'plate', o()); assert(r.fx === 'plated' && c4.plated && r.ok);
assert.deepStrictEqual(K.use(c4, 'plate', o()), { mark: 1, fx: 'pick' }); assert.strictEqual(c4.hand, 'plate');
assert(K.use(c4, 'pot', o()).say.includes('ถือจาน'));
console.log('kitchen ok');
