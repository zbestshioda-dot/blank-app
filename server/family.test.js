'use strict';
const assert = require('assert'), F = require('./family'), D = 864e5, P = F.P;
let n = 0; const ok = (t, f) => { f(); n++; console.log('ok  ', t); };
const me = () => ({ npcLove: { id: 'nuan', since: 1, d: '', n: 3 }, ring: 'gold', hown: { style: 0 } });
ok('asking needs three dates, 75 points, a ring and a home of one\'s own; the ring is given', () => {
  for (const [f, v, w] of [['npcLove', { id: 'nuan', d: '', n: 2 }, 'เดท'], ['ring', null, 'แหวน'], ['hown', null, 'บ้าน']]) assert(F.vow({ ...me(), [f]: v }, 'nuan', 80, 5).includes(w), f);
  assert(F.vow(me(), 'nuan', 74, 5).includes('75')); assert(F.vow(me(), 'joe', 80, 5)); assert(F.vow({ ...me(), spouse: { login: 'b' } }, 'nuan', 80, 5));
  const a = me(); assert.equal(F.vow(a, 'nuan', 75, 5), ''); assert.equal(a.ring, null); assert(F.vowed(a) && !F.married(a)); assert(F.vow(a, 'nuan', 99, 6)); assert.equal(F.canWed(a), '');
});
ok('older couples: dates counted from the one they had', () => { const a = { npcLove: { id: 'x', d: '2026-12-23' } }; assert.equal(F.dates(a), 1); F.dated(a); assert.equal(F.dates(a), 2); });
ok('parting before the wedding gives the ring back; after it the children stay, a new wedding waits 7 days', () => {
  const a = me(); F.vow(a, 'nuan', 80, 5); F.part(a, 6); assert.equal(a.ring, 'gold'); assert(!a.fam.div); F.vow(a, 'nuan', 80, 7); F.wed(a, 8); F.wish(a, 9); F.born(a, 'ปุย', {}); F.part(a, 100);
  assert.equal(a.ring, null); assert.equal(a.fam.kids.length, 1); assert(!F.married(a)); a.ring = 'silver'; assert(F.vow(a, 'nuan', 80, 101).includes('7 วัน')); assert.equal(F.vow(a, 'nuan', 80, 101 + P.rewed), ''); assert.equal(a.fam.kids[0].n, 'ปุย');
});
ok('a child: wish only when married, basket after two real days, two at most, a girl or a boy by luck', () => {
  const a = me(); assert(F.wish(a, 1)); F.vow(a, 'nuan', 80, 1); assert(F.wish(a, 1)); F.wed(a, 1); assert.equal(F.wish(a, 10, .9), ''); assert(F.wish(a, 11)); assert(!F.basket(a, 10 + 2 * D - 1)); assert(F.basket(a, 10 + 2 * D));
  assert.equal(F.view(a, 0, 'd', 10).bk, 0); assert.equal(F.born(a, 'ก', {}).g, 'm'); assert(!F.basket(a, 9e12)); assert.equal(F.wish(a, 20, .1), ''); assert.equal(F.view(a, 0, 'd', 20 + 2 * D).bk, 'f'); assert.equal(F.born(a, 'ข', {}).g, 'f'); assert(F.wish(a, 30).includes('2 คน'));
});
ok('growing: only days with care count, each kind of care once a day, nothing is lost by staying away', () => {
  const k = { days: 0, last: '', c: {} }; assert.equal(F.stage(k), 0); assert.equal(F.care(k, 'milk', 'd1'), 1); assert.equal(F.care(k, 'milk', 'd1'), 0); assert.equal(F.care(k, 'play', 'd1'), 1); assert.equal(k.days, 1); assert.equal(F.care(k, 'x', 'd1'), 0);
  assert.equal(F.care(k, 'sleep', 'd9'), 2); assert.equal(F.stage(k), 1); for (let i = 10; i < 14; i++) assert.equal(F.care(k, 'play', 'd' + i), 1); assert.equal(F.care(k, 'play', 'd99'), 2); assert.equal(F.stage(k), 2); assert.equal(k.days, 7);
});
ok('what the pages get: nothing for singles, no save data for visitors', () => {
  assert.equal(F.view({}, 0, 'd', 1), null); assert.equal(F.shown({}, 1), 0); assert.equal(F.shown({ fam: {} }, 1), 0); const a = me(); assert.deepEqual(F.view(a, 40, 'd', 1).need, [['dates', 3, 3], ['pts', 40, 75], ['ring', 1, 1], ['home', 1, 1]]); assert.equal(F.shown(a, 1), 0);
  F.vow(a, 'nuan', 80, 1); assert.equal(F.shown(a, 1), 0); F.wed(a, 1); F.wish(a, 1); const s = F.shown(a, 1 + 2 * D, id => ({ id })); assert.deepEqual(s, { p: { id: 'nuan' }, k: [], b: 1 }); F.born(a, 'ก', { hair: 'black' });
  assert.deepEqual(Object.keys(F.shown(a, 5, id => ({ id })).k[0]).sort(), ['g', 'lk', 'n', 'of', 's']); assert(F.once(a, 'hug', 'd') && !F.once(a, 'hug', 'd')); assert.equal(F.view(a, 0, 'd', 5).hug, 1);
});
ok('what you told them is kept per person and nobody else can write it', () => {
  const a = { fam: { id: 'may', since: 1, kids: [] } }; assert(F.mem(a, 'trip', 1) && !F.mem(a, '__proto__', 1) && !F.mem(a, 'x', 1)); assert.deepEqual(F.view(a, 0, 'd', 5).mem, { trip: 1 });
  F.part(a, 9); assert(!F.mem(a, 'sky', 1)); Object.assign(a.fam, { id: 'joe', since: 20 }); assert.deepEqual(F.view(a, 0, 'd', 25).mem, {}); F.mem(a, 'sky', 0); Object.assign(a.fam, { id: 'may' }); assert.deepEqual(F.view(a, 0, 'd', 25).mem, { trip: 1 });
});
console.log(`${n} ok`);
