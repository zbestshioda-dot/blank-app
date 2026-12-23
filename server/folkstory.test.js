'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), F = require('./folkstory'), SY = require('./stories');
const S = { name: 'x', tone: 'ฮา', ch: [{ t: 'one', need: 0, pay: 100, steps: [{ k: 'talk', npc: 'joe' }, { k: 'do', stat: 'fish', n: 3, bg: 'p1' }] }, { t: 'two', need: 3, pay: 200, steps: [{ k: 'go', at: 'lake', bg: 'p2' }] }, { t: 'three', need: 6, pay: 300, steps: [{ k: 'talk', npc: 'may' }] }] };
const at = (ch, st, p = 99, day = '', today = 'd2') => F.view('joe', S, { ch, st, day }, p, today, () => 2);
assert.strictEqual(at(0, 0).state, 'on'); assert.strictEqual(at(0, 0).step.npc, 'joe'); assert.strictEqual(at(0, 1).step.prog, 2);
assert.strictEqual(at(1, 0, 2).state, 'locked'); assert.strictEqual(at(1, 0, 2).need, 3); assert.strictEqual(at(1, 0, 3).state, 'on');
assert.strictEqual(at(1, 0, 9, 'd2').state, 'wait', 'the next chapter opens tomorrow'); assert.strictEqual(at(1, 0, 9, 'd1').state, 'on');
assert.strictEqual(at(3, 0).state, 'done'); assert.strictEqual(at(3, 0).step, null); assert.strictEqual(at(3, 0).n, 3);
// the cover never shows a scene that is still ahead (only the opening picture, before anything was seen)
assert.deepStrictEqual([at(0, 0).bg, at(0, 1).bg, at(1, 0).bg, at(2, 0).bg, at(3, 0).bg], ['p1', 'p1', 'p1', 'p2', 'p2']);
assert.strictEqual(F.cover({ ch: [{ steps: [{ k: 'talk' }] }] }, { ch: 0, st: 0 }), '');
for (const [o, s] of Object.entries(SY)) {   // every real story, every place in it
  const flat = s.ch.flatMap((c, ci) => c.steps.map((x, i) => [ci, i, x.bg || '']));
  for (const [ci, i] of flat) { const bg = F.cover(s, { ch: ci, st: i }); const k = flat.findIndex(x => x[2] && x[2] === bg), here = flat.findIndex(x => x[0] === ci && x[1] === i), first = flat.findIndex(x => x[2]);
    if (bg) { assert(k < here || k === first, `${o} ${ci}:${i} shows a later scene`); assert(fs.existsSync(path.join(__dirname, '../public/assets/ms', bg + '.webp')), bg); } }
}
console.log('ok folkstory: states, one chapter a day, covers never spoil');
