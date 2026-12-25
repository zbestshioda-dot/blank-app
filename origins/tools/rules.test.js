const assert = require('assert'), D = require('../public/js/data.js'), R = require('../public/js/rules.js');
assert.equal(R.expFor(1), 40); assert.equal(R.life(1), 112); assert.equal(R.coins(1), 5); assert.equal(R.coins(18), 14);
const p = { lv: 1, exp: 0 }; let n = 0; while (p.lv < 2) { R.grow(p, R.exp(1)); n++; } assert.equal(n, 7);
assert.equal(R.damage(6, 1.5, 1), 18); assert.equal(R.rolled(10), ''); assert.equal(R.rolled(100), 'perfect'); assert.equal(R.rolled(300), 'safe'); assert.equal(R.rolled(400), '');
assert(R.inReach({ reach: 90 }, 80, 0) && !R.inReach({ reach: 90 }, -60, 0) && R.inReach({ reach: 90, back: 1 }, -60, 0) && !R.inReach({ reach: 90 }, 40, 40));
assert(R.onMark({ x: 100, z: 300, rx: 100, rz: 36 }, 180, 310) && !R.onMark({ x: 100, z: 300, rx: 100, rz: 36 }, 100, 340)); assert(R.onMark({ x: 100, z: 300, len: 400, dir: -1, rz: 26 }, -200, 310) && !R.onMark({ x: 100, z: 300, len: 400, dir: -1, rz: 26 }, 200, 300));
assert.equal(R.drops(D.FOES.king, 1, 1, () => .5).length, 2); assert.equal(R.drops(D.FOES.king, 1, 1, () => .1)[2].name, 'มงกุฎหนู');
let part = 0, rare = 0; for (let i = 0; i < 1000; i++) for (const d of R.drops(D.FOES.rat, 1, 0, () => i / 1000)) { part += d.k === 'part'; rare += d.k === 'rare'; } assert.equal(part, 350); assert.equal(rare, 80);
const atk = R.attack(D.SWORDS[0].atk, 1), hp = R.foeLife(4, atk); let left = hp, blows = 0; while (left > 0) { left -= R.damage(atk, [1, 1, 1.5][blows % 3]); blows++; } assert(blows === 4 || blows === 3, blows);
for (const m of Object.values(D.MOVES)) assert(m.on[1] <= m.ms && (!m.next || D.MOVES[m.next]));
for (const f of Object.values(D.FOES)) assert(f.drop in D.ITEM && f.rare in D.ITEM);
const need = D.SWORDS[1].need, bag = { 'ฟันหนู': 7, 'ไม้': 6, 'เหล็ก': 3 }; assert.deepEqual(R.lacks(need, bag), [['ฟันหนู', 1]]); assert.equal(R.make(need, bag), 0); assert.equal(bag['ไม้'], 6); bag['ฟันหนู']++; assert.equal(R.make(need, bag), 1); assert.deepEqual(bag, { 'ฟันหนู': 0, 'ไม้': 1, 'เหล็ก': 0 });
for (const m of Object.values(D.MOVES)) for (const k of ['ms', 'reach', 'dmg', 'push']) assert(m[k] > 0, k);
for (const b of D.MAP.breaks) assert(D.BREAK[b[0]] && b[2] >= D.GROUND[0] && b[2] <= D.GROUND[1]);
let x = 0; for (const g of D.MAP.groups) { assert(g.x > x + 400 && g.x < D.MAP.length); x = g.x; for (const f of g.foes) assert(D.FOES[f.toLowerCase()]); }
console.log('ok   the rules of the Origins fight');
