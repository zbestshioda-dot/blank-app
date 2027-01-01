'use strict';
const assert = require('assert'), T = require('./tour'), D = require('./data');
require('./outfitdrop').clock.now = () => Date.parse('2026-12-31T12:00:00+07:00');   // before the first Friday round, whatever day the test runs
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
// ☀️ one new thing a day: the same all day, ticked when tried, never what the player can't pay, never twice in a row while something else is left
{ const a = fresh(); a.money = 0; assert.equal(T.daily({}, 5), false); T.sync(a, 5); assert(T.daily(a, 5)); const k = a.tour.n.k; assert(!T.daily(a, 5) && a.tour.n.k === k && !T.NOT.includes(k)); assert.deepEqual(T.view(a).n, [k, 0]);   // save-ok (a made-up player)
  a.tour.s[k] = 5; assert(T.daily(a, 5)); assert.deepEqual(T.view(a).n, [k, 1]); assert(!T.daily(a, 5)); assert.equal(a.tour.nw, 1);
  const seen = new Set([k]); for (let d = 6; d < 40; d++) { T.daily(a, d); const q = a.tour.n.k, s = T.STAMPS[q] || T.MORE[q]; assert(!s.min, 'too dear: ' + q); if (seen.size < 12) assert(!seen.has(q), 'again so soon: ' + q); seen.add(q); }
  assert(!seen.has('paint') && !seen.has('toy') && !seen.has('tank') && seen.has('craft'));
  a.money = 1e6; for (const q of T.KEYS) a.tour.s[q] = 0; a.hown = {}; a.inv = { py_bear: 1 }; a.vehicles = ['vespa']; const more = new Set(); for (let d = 50; d < 58; d++) { T.daily(a, d); more.add(a.tour.n.k); } assert.equal(more.size, 8);   // save-ok (a made-up player)
  Object.assign(a, { stats: { crafted: 1, goals: 1, pinto: 1 }, tome: [0], furniture: ['pl_bear'], vpaint: { vespa: 30 }, aq: ['x'], hen: { hp: { t: 1 } }, lw: {} }); T.daily(a, 58); assert.equal(T.view(a).n, null, 'nothing left: no card'); assert(!T.daily(a, 58)); }
assert.equal(T.view({}), null); assert.equal(Object.keys(T.book().st).length, 24);
console.log('ok tour: stamps, old players, gems once, one hint a day');
