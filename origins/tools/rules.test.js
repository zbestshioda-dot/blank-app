const assert = require('assert'), D = require('../public/js/data.js'), R = require('../public/js/rules.js');
assert.equal(R.expFor(1), 40); assert.equal(R.life(1), 112); assert.equal(R.coins(1), 5); assert.equal(R.coins(18), 14);
const p = { lv: 1, exp: 0 }; let n = 0; while (p.lv < 2) { R.grow(p, R.exp(1)); n++; } assert.equal(n, 7);
assert.equal(R.damage(6, 1.5, 1), 18); assert.equal(R.rolled(10), ''); assert.equal(R.rolled(100), 'perfect'); assert.equal(R.rolled(300), 'safe'); assert.equal(R.rolled(400), '');
assert(R.inReach({ reach: 90 }, 80, 0) && !R.inReach({ reach: 90 }, -60, 0) && R.inReach({ reach: 90, back: 1 }, -60, 0) && !R.inReach({ reach: 90 }, 40, 40));
assert(R.onMark({ x: 100, z: 300, rx: 100, rz: 36 }, 180, 310) && !R.onMark({ x: 100, z: 300, rx: 100, rz: 36 }, 100, 340)); assert(R.onMark({ x: 100, z: 300, len: 400, dir: -1, rz: 26 }, -200, 310) && !R.onMark({ x: 100, z: 300, len: 400, dir: -1, rz: 26 }, 200, 300));
assert.equal(R.drops(D.FOES.king, 1, 1, () => .5).length, 2); assert.equal(R.drops(D.FOES.king, 1, 1, () => .1)[2].name, 'มงกุฎหนู');
let part = 0, rare = 0; for (let i = 0; i < 1000; i++) for (const d of R.drops(D.FOES.rat, 1, 0, () => i / 1000)) { part += d.k === 'part'; rare += d.k === 'rare'; } assert.equal(part, 350); assert.equal(rare, 90);
const atk = R.attack(D.SWORDS[0].atk, 1), hp = R.foeLife(4, atk); let left = hp, blows = 0; while (left > 0) { left -= R.damage(atk, [1, 1, 1.5][blows % 3]); blows++; } assert(blows === 4 || blows === 3, blows);
for (const m of Object.values(D.MOVES)) assert(m.on[1] <= m.ms && (!m.next || D.MOVES[m.next]));
for (const f of Object.values(D.FOES)) assert(D.THINGS[f.drop] && D.THINGS[f.rare]);
const need = D.MAKE['ดาบทุ่งนา'], bag = { 'ฟันหนู': 7, 'ไม้': 6 }, box = { 'เหล็ก': 3 }; assert.deepEqual(R.lacks(need, box, bag), [['ฟันหนู', 1]]); assert.equal(R.make(need, box, bag), 0); assert.equal(bag['ไม้'], 6); box['ฟันหนู'] = 2; assert.equal(R.make(need, box, bag), 1); assert.deepEqual([bag, box], [{ 'ฟันหนู': 1, 'ไม้': 1 }, {}]);      // both stores, chest first
// every thing has a picture, a use or a buyer, and a place it comes from; no profit from buying and selling again, cooked or not
const used = new Set([...Object.values(D.MAKE), ...Object.values(D.THINGS).map(t => t.need || {})].flatMap(Object.keys));
for (const [k, t] of Object.entries(D.THINGS)) { assert(t.pic >= 0 && t.pic < 48, k); if (['part', 'raw'].includes(t.kind)) assert((used.has(k) || t.sell) && (t.buy || t.from), k); if (t.buy) assert(!t.sell || t.sell < t.buy, k); if (t.need) assert(t.sell < R.priceOf(Object.entries(t.need)) && t.slot, k); }
for (const k of used) assert(D.THINGS[k], k); for (const [k, q] of Object.entries(D.MAKE)) assert(D.THINGS[k] && Object.keys(q).length <= 3, k); for (const w of D.SWORDS) assert.equal(D.THINGS[w.name].pic, 32 + w.pic);
assert.equal(R.slots({ a: 20, b: 21 }), 3); assert(R.fits({ 'ไม้': 19 }, 'ไม้', 1, 1) && !R.fits({ 'ไม้': 20 }, 'ไม้', 1, 1)); assert.equal(R.stars('ต้มยำกุ้ง★3'), 3); assert.equal(R.thing('ต้มยำกุ้ง★3').slot, 'คาว'); assert.equal(R.priceOf([['ฟันหนู', 2]]), 0); assert.equal(R.bagPrice(2), 1750);
{ const b = { 'ไม้': 3, 'ยาลูกกลอน': 2 }, c = { 'ไม้': 1 }; assert.equal(R.stow(b, c), 3); assert.deepEqual([b, c], [{ 'ยาลูกกลอน': 2 }, { 'ไม้': 4 }]); }
for (const m of Object.values(D.MOVES)) for (const k of ['ms', 'reach', 'dmg', 'push']) assert(m[k] > 0, k);
for (const b of D.MAP.breaks) assert(D.BREAK[b[0]] && b[2] >= D.GROUND[0] && b[2] <= D.GROUND[1]);
let x = 0; for (const g of D.MAP.groups) { assert(g.x > x + 400 && g.x < D.MAP.length); x = g.x; for (const f of g.foes) assert(D.FOES[f.toLowerCase()]); }
// the garden: half as fast when dry, never dies, water counts from now on; every crop earns more than its seed
{ const q = { c: 'พริก', g: 0, at: 0, wet: 0 }, M = 60000; assert.equal(R.plotJob(null, 0), 'dig'); assert.equal(R.plotJob({}, 0), 'sow'); assert.equal(R.plotJob(q, 0), 'water'); assert.equal(R.grown(q, 10 * M), 5 * M); R.water(q, 10 * M); assert.equal(R.plotJob(q, 10 * M), ''); assert.equal(R.growLeft(q, 10 * M), 25 * M); assert.equal(R.plotJob(q, 35 * M), 'pick'); assert.equal(R.grown(q, 0), 5 * M); assert.equal(R.plotJob({ c: 'พริก', g: 0, at: 0, wet: 0 }, 60 * M), 'pick'); }
for (const [k, c] of Object.entries(D.CROPS)) assert(c.n * D.THINGS[k].sell > c.seed, k); for (const s of D.YARD.spots) assert(s.x > 60 && s.x < D.YARD.length - 60);
// the house: things you can get, each piece bigger than nothing; the forge never loses a step and is sure in the end
for (const l of D.YARD.lots) { assert.equal(l.need.length, 4); for (const q of l.need) for (const k of Object.keys(q)) assert(D.THINGS[k].buy, k); }
{ const h = { room: 4, kitchen: 3 }; assert.deepEqual([R.rooms(h), R.chest(h), R.plots(h), R.plots({}), R.chest(undefined)], [1, 60, 9, 6, 40]); }
for (let n = 0; n < 10; n++) { let at = [n, 0], tries = 0; while (at[0] === n) { at = R.forge(...at, () => .9999); tries++; } assert.equal(tries, [1, 1, 2, 3, 4, 5, 6, 7, 8, 9][n] , n); }
assert.equal(R.attack(10, 0, 4), 12); for (const k of D.BABY.gift) assert(D.THINGS[k], k);
if (process.argv[2] === 'price') for (const l of D.YARD.lots) console.log(l.name, l.need.map(q => R.priceOf(Object.entries(q))).join(' + '));
console.log('ok   the rules of the Origins fight');
