'use strict';
// 🎬 the story of the week, rules only: node server/townweek.test.js
const assert = require('assert'), W = require('./townweek'), LIST = require('./weekstories'), D = require('./data'), HR = 36e5, DAY = 864e5, at = s => Date.parse(s + '+07:00'), ok = m => console.log('ok  ', m);
// the stories themselves: everything they name exists
for (const S of LIST) {
  assert(D.FURNITURE[S.gift] && D.STATIONS.some(s => s.id === S.st && s.type === 'week')); for (const [id] of S.vote.o) assert(D.RECIPES.some(r => r.id === id), id); for (const id of S.shop.also) assert(D.ITEMS[id], id);
  assert.deepEqual(Object.keys(S.roles), ['find', 'cook', 'care']); for (const R of Object.values(S.roles)) { assert.equal(R.steps.length, 3); for (const s of R.steps) assert(s.t && (s.k === 'give' ? Object.keys(s.give).every(k => W.KINDS.includes(k)) : s.n > 0 && ['q', 'eat', 'gift', 'ask'].includes(s.k)) && (s.go || s.open || s.buy)); }
  for (const s of Object.values(S.roles).flatMap(r => r.steps)) if (s.go) assert(D.STATIONS.some(x => x.id === s.go), s.go);
  const own = r => S.roles[r].steps.reduce((o, s) => { for (const k in s.give || {}) o[k] = (o[k] || 0) + s.give[k]; return o; }, {}); for (const k of W.KINDS) assert(['find', 'cook', 'care'].some(r => own(r)[k]), 'somebody brings ' + k);
}
ok('every dish, place and gift of the stories exists, three steps a part');
const S = LIST[0];
// when it starts
assert.equal(W.startAt(at('2026-12-28T09:00')), at('2026-12-28T00:00')); assert.equal(W.startAt(at('2026-12-30T23:59')), at('2026-12-28T00:00')); assert.equal(W.startAt(at('2026-12-31T00:00')), at('2027-01-04T00:00')); assert.equal(W.startAt(at('2027-01-03T23:00')), at('2027-01-04T00:00'));
const from = at('2026-12-28T00:00'), T = W.times(from); assert.equal(T.party, at('2027-01-02T19:00')); assert.equal(T.vote, at('2026-12-30T00:00')); assert.equal(T.shut, at('2027-01-02T00:00')); assert.equal(T.end, at('2027-01-11T00:00')); ok('Monday to Wednesday starts at once, later waits for Monday; vote Wed–Fri, party Saturday 19:00');
const g = W.goal(S, 200, from, from); assert.deepEqual(g, { fish: 350, dish: 140, wood: 210 }); assert(W.goal(S, 200, from, from + 2 * DAY).fish < 250); assert.deepEqual(W.goal(S, 3, from, from), S.min); ok('the goal follows how many play, less when it starts late');
// a part, step by step
const c = Object.assign(W.fresh(S, from), { goal: g }); let w = W.pick(S, null, c, 'find'); assert(!W.pick(S, null, c, 'constructor')); assert.equal(W.did(S, w, 'q', 'cook'), ''); for (let i = 0; i < 5; i++) assert.equal(W.did(S, w, 'q', 'fish'), 'more');
w = W.pick(S, w, c, 'cook'); assert.equal(w.r + w.n, 'cook0'); w = W.pick(S, w, c, 'find'); assert.equal(W.did(S, w, 'q', 'fish', 9), 'step'); assert.equal(W.pick(S, w, c, 'cook'), null, 'no change after the first step');
assert.equal(W.room(S, w, c, 'fish', 'd1'), 20); assert.equal(W.give(S, w, c, 'fish', 20, 'd1', 'a', 'A'), 'more'); assert.equal(W.room(S, w, c, 'fish', 'd1'), 0, '20 a day'); assert.equal(W.room(S, w, c, 'wood', 'd1'), 20); assert.equal(W.room(S, w, c, 'fish', 'd2'), 20);
c.got.wood = c.goal.wood; assert.equal(W.room(S, w, c, 'wood', 'd1'), 3, 'what the step wants is always taken'); assert.equal(W.give(S, w, c, 'wood', 3, 'd1', 'a', 'A'), 'step'); assert.equal(W.did(S, w, 'eat'), 'fin'); assert.equal(W.did(S, w, 'eat'), ''); assert(w.fin); ok('a part: three steps in order, 20 of a kind a day');
c.got.wood = 0; w = W.pick(S, null, c, 'find'); W.give(S, w, c, 'fish', 6, 'd1', 'b', 'B'); W.give(S, w, c, 'wood', 3, 'd1', 'b', 'B'); assert.equal(W.did(S, w, 'q', 'fish', 99), 'step'); assert.equal(w.i, 2, 'brought before its turn: that step is done too'); delete c.by.b;
w = W.pick(S, null, c, 'care'); w.i = 2; assert.equal(W.did(S, w, 'ask', 'joe'), 'more'); assert.equal(W.did(S, w, 'ask', 'joe'), ''); W.did(S, w, 'ask', 'may'); assert.equal(W.did(S, w, 'ask', 'dam'), 'fin'); ok('three different people are asked');
// how it ends
c.got = { fish: 0, dish: 0, wood: 0 }; assert(!W.opens(c, T.party) && W.opens(c, T.late)); c.got = { fish: 350, dish: 70, wood: 105 }; assert(!W.opens(c, T.party - 1) && W.opens(c, T.party)); c.open = 1; assert(!W.opens(c, T.party)); ok('opens at the party with most of it there, a week later at the latest');
c.vote = { a: 1, b: 1, c: 0 }; assert.equal(W.winner(c), 1); c.vote = { a: 1, c: 0 }; assert.equal(W.winner(c), 0); assert(W.inHours(S, 23) && W.inHours(S, 2) && !W.inHours(S, 6) && !W.inHours(S, 12));
for (const id of [...S.vote.o.map(x => x[0]), ...S.shop.also]) assert(S.shop.star > 1 && S.shop.x > 1, 'nothing at the cart is cheaper than elsewhere'); assert(D.isOpen && !D.isOpen('restaurant', 23) && !D.isOpen('restaurant', 5) && D.isOpen('restaurant', 6)); ok('the vote, and the cart sells while the restaurant is shut');
