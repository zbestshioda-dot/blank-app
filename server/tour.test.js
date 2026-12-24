'use strict';
const assert = require('assert'), T = require('./tour'), D = require('./data');
const old = () => ({ money: 9000, stats: { sold: 40, jobDone: 9, lotto: 2, rides: 1 }, fishdex: { nil: 3 }, vehicles: ['bicycle'], pets: ['chick'], fpos: { gfield: [9, 12, 16], sofa: [1, 2, 3] }, folk: { ann: { gift: '2026-12-01' } }, contacts: [{ p: '1' }], ms: { run: 1, ch: 0, st: 2 } });
const fresh = () => ({ money: 300, stats: {}, fpos: { gfield: [9, 12, 16], 'gfield#2': [9, 19, 16] }, wardrobe: { hair: ['brown'], shirt: ['sky'], pants: ['gray'] }, ms: { run: 1, ch: 0, st: 0 }, contacts: [], pets: [], vehicles: [] });

// the page: 6 rows of 4, no key twice, every place is really there, short names
assert.equal(T.ROWS.length, 6); for (const [, L] of T.ROWS) assert.equal(L.length, 4);
assert.deepEqual([...T.KEYS].sort(), Object.keys(T.STAMPS).sort()); assert.equal(new Set(T.KEYS).size, 24);
for (const [k, s] of Object.entries(T.STAMPS)) { assert(s.t.length <= 12 && s.h.length <= 60, k); if (s.at && s.at !== 'lotto') assert(D.STATIONS.some(x => x.id === s.at), 'no place ' + s.at); }
for (const [ev, L] of Object.entries(T.HINTS)) for (const [k, t] of L) { assert(T.STAMPS[k], ev + ' ' + k); assert(t.length <= 52, t); assert.notEqual(k, ev); }

// an old player's first look: stamps for what was done before, without a word
{ const a = old(), r = T.sync(a, 100); assert(r.first && !r.got.length);
  assert.deepEqual(Object.keys(a.tour.s).sort(), ['car', 'fish', 'friend', 'gift', 'home', 'job', 'lotto', 'pet', 'ride', 'story']); assert.equal(a.tour.s.fish, 0); }
// a new one starts empty (the free beds in the yard, the first clothes and an unread story are not "tried")
{ const a = fresh(); T.sync(a, 100); assert.deepEqual(a.tour.s, {});
  a.stats.cooked = 1; assert.deepEqual(T.sync(a, 101).got, ['cook']); assert.equal(a.tour.s.cook, 101); assert.deepEqual(T.sync(a, 102).got, []);
  a.vehicles = ['bicycle']; T.sync(a, 102); a.vehicles = a.vehicles.filter(v => v !== 'bicycle'); T.sync(a, 103); assert.equal(a.tour.s.car, 102);   // sold it again: the stamp stays
  assert(T.mark(a, 'haunt') && !T.mark(a, 'haunt') && !T.mark(a, 'nope')); assert.deepEqual(T.sync(a, 104).got, ['haunt']); }
// gems: only a full row, once; then the whole book, once
{ const a = old(); a.stats.psold = 1; assert.equal(T.claim(a, 0), 0); T.sync(a, 1);
  assert.equal(T.claim(a, 0), T.PAY); assert.equal(T.claim(a, 0), 0); for (const i of [1, 6, 7, -1, .5, '0', null, undefined, NaN]) assert.equal(T.claim(a, i), 0);
  for (const k of T.KEYS) a.tour.s[k] = 1; let sum = T.PAY; for (let i = 0; i < 9; i++) sum += T.claim(a, i); assert.equal(sum, T.PAY * 6 + T.PAY_ALL); }
// hints: what goes with it, one a day, never what has a stamp, never what you can't pay, the same twice at most
{ const a = fresh(); assert.equal(T.hint(a, 'sold', 'd1'), null); T.sync(a, 1);
  assert.equal(T.hint(a, 'sold', 'd1', false), null); assert.equal(T.hint(a, 'nothing', 'd1'), null);
  assert.equal(T.hint(a, 'sold', 'd1')[0], 'market'); assert.equal(T.hint(a, 'pray', 'd1'), null);
  assert.equal(T.hint(a, 'sold', 'd2')[0], 'market'); assert.equal(T.hint(a, 'sold', 'd3')[0], 'cook'); assert.equal(T.hint(a, 'sold', 'd4')[0], 'cook'); assert.equal(T.hint(a, 'sold', 'd5'), null);
  a.tour.s.tarot = 1; assert.equal(T.hint(a, 'pray', 'd6')[0], 'lotto'); assert.equal(T.hint(a, 'jobDone', 'd7')[0], 'gym'); a.money = 5000; assert.equal(T.hint(a, 'jobDone', 'd8')[0], 'car');
  T.op(a, { op: 'off' }); assert.equal(T.hint(a, 'jobDone', 'd9'), null); T.op(a, { op: 'off', on: 1 }); assert(T.hint(a, 'jobDone', 'd9')); }
// numbers for the God page: taken there and really tried it
{ const a = fresh(); T.sync(a, 1); T.op(a, { op: 'open' }); T.op(a, { op: 'go', k: 'cook', h: 1 }); T.op(a, { op: 'go', k: 'zzz' }); a.stats.cooked = 1; T.sync(a, 2);
  const s = T.stats([a, fresh()]); assert.deepEqual([s.n, s.op, s.go, s.w, s.ht], [1, 1, 1, 1, 1]); assert.equal(s.low.length, 8); }
assert.equal(T.view({}), null); assert.equal(Object.keys(T.book().st).length, 24);
console.log('ok tour: stamps, old players, gems once, one hint a day');
