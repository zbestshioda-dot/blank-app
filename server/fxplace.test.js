'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), F = require('./fxplace');
const a = {}; assert.equal(F.pub(a), '');
assert.equal(F.pick(a, 0, 'a'), true); assert.equal(F.pub(a), 'a--'); assert.equal(F.pick(a, 2, 'o'), true); assert.equal(F.pub(a), 'a-o');
for (const [p, k] of [[3, 'a'], ['0', 'a'], ['length', 'a'], [0, 'w'], [0, '-'], [0, ''], [0, 'mo'], [1, ['o']], [1, null], [-1, 'o'], [undefined, 'o']]) assert.equal(F.pick(a, p, k), false, `${p} ${k}`);
assert.equal(F.pub(a), 'a-o'); F.fresh(a); assert.equal(F.pub(a), ''); assert.equal(F.pub({ fxp: 'zzz' }), ''); assert.equal(F.pub({ fxp: { x: 1 } }), '');
// the phones' half: the same order, and who gets which place
const src = fs.readFileSync(path.join(__dirname, '../public/fxplace.js'), 'utf8'), cut = src.slice(src.indexOf('const FX_ORD'), src.indexOf('// 👗'));
const { FX_ORD, fxShare } = new Function(`${cut}; return { FX_ORD, fxShare };`)();
assert.deepEqual(FX_ORD, F.ORD);
const who = (pick, m, o, a, w) => { const r = fxShare(pick, m, o, a, w); return [1, 2, 4].map(b => 'moaw'.split('').filter(k => r[k] & b).join('+') || '-').join(''); };
assert.equal(who('', 3, 7, 7, 4), 'moa');       // everything on: the mayor's ring, the outfit round the body, the aura's trail
assert.equal(who('', 0, 7, 0, 0), 'ooo'); assert.equal(who('', 0, 0, 7, 0), 'aaa'); assert.equal(who('', 3, 0, 0, 0), 'mm-');   // one alone keeps all it had
assert.equal(who('', 0, 3, 7, 0), 'ooa'); assert.equal(who('', 3, 0, 7, 4), 'mma'); assert.equal(who('', 0, 3, 0, 4), 'oow'); assert.equal(who('', 0, 0, 0, 0), '---');
assert.equal(who('aa-', 3, 7, 7, 4), 'aaa'); assert.equal(who('--w', 0, 3, 7, 4), 'oow');   // the player's own pick …
assert.equal(who('aaa', 3, 7, 0, 0), 'moo'); assert.equal(who('--o', 0, 3, 7, 0), 'ooa');   // … counts only while that effect is on and has something for the place
let n = 0; for (const p of ['', 'aoo', 'ma-', 'omw', '--a']) for (let m = 0; m < 8; m++) for (let o = 0; o < 8; o++) for (let x = 0; x < 8; x++) for (let w = 0; w < 8; w += 4) { const s = who(p, m & 3, o, x, w); assert.ok(s.length === 3, `two in one place: ${s}`); n++; }
console.log('ok fxplace', n);
