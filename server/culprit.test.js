const assert = require('assert');
const C = require('./culprit');
assert.strictEqual(C.crookCount(6), 1); assert.strictEqual(C.crookCount(19), 1); assert.strictEqual(C.crookCount(20), 2); assert.strictEqual(C.crookCount(99), 4);
const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];
const cr = C.pickCrooks(ids); assert.strictEqual(cr.length, 2); assert.strictEqual(new Set(cr).size, 2); assert(cr.every(i => ids.includes(i)));
const tiles = []; for (let x = 0; x < 40; x++) for (let y = 0; y < 40; y++) tiles.push([x, y]);
const sp = C.spread(tiles, 8); assert.strictEqual(sp.length, 8);
for (const a of sp) for (const b of sp) if (a !== b) assert(Math.hypot(a.x - b.x, a.y - b.y) >= 6);
// Compare centers in both directions. (5,3) is too close, (6,0) is exactly valid.
for (const dx of [-1, 1]) {
  const rolls = [0, .4, .8];
  const pair = C.spread([[10, 10], [10 + 5 * dx, 10 + 3 * dx], [10 + 6 * dx, 10]], 2, () => rolls.shift() ?? 0);
  assert.deepStrictEqual(pair, [{ x: 10.5, y: 10.5 }, { x: 10.5 + 6 * dx, y: 10.5 }]);
}
const alive = new Set([1, 2, 3, 4]);
assert.strictEqual(C.tally(new Map([[1, 2], [3, 2], [4, 1]]), alive), 2);
assert.strictEqual(C.tally(new Map([[1, 2], [2, 1]]), alive), 0);              // tie → nobody
assert.strictEqual(C.tally(new Map([[1, 1]]), alive), 0);                      // own vote ignored
assert.strictEqual(C.tally(new Map([[9, 2]]), alive), 0);                      // voter not in game
assert.strictEqual(C.tally(new Map(), alive), 0);
assert.strictEqual(C.winner(new Set(), 0, 1, false), 'town');
assert.strictEqual(C.winner(new Set([1]), 5, 1, false), 'crook');
assert.strictEqual(C.winner(new Set([1]), 2, 3, true), 'crook');
assert.strictEqual(C.winner(new Set([1]), 2, 2, true), '');
assert.strictEqual(C.prize(true, true, true, 0, false), 800);
assert.strictEqual(C.prize(false, true, true, 2, false), 500);
assert.strictEqual(C.prize(false, false, true, 0, false), 80);
assert.strictEqual(C.prize(false, false, false, 0, false), 0);
assert.strictEqual(C.prize(false, true, true, 1, true), 0);
const cn = k => ({ police: 'ตำรวจ' })[k];
assert.strictEqual(C.clueText({ career: 'police' }, 'job', {}, cn), 'คนร้ายมีอาชีพ ตำรวจ');
assert.strictEqual(C.clueText({ x: 60, y: 36 }, 'where', { x: 50, y: 36 }, cn), 'ตอนนี้คนร้ายอยู่ฝั่งตะวันออกของน้ำพุ');
assert(C.clueText({ name: 'ab' }, 'name', {}, cn).includes('ไม่เกิน 5'));
assert.strictEqual(C.winner(new Set([1]), 0, 1, false, 2), 'crook');   // 1 crook vs 1 townsperson
assert.strictEqual(C.winner(new Set([1]), 0, 1, false, 3), '');
console.log('culprit ok');
