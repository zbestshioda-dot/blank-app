'use strict';
// node server/works.test.js: building the town with goods, the rules
const assert = require('assert'), W = require('./works'), D = require('./data'), G = require('./goodscount'), b = W.LIST[0], w = W.fresh();
for (const x of W.LIST) { assert(D.STATIONS.some(s => s.id === x.st && s.type === 'works'), 'its place'); assert(D.WORK_PLACE[x.id]); for (const k in x.need) assert(k === 'lc' || k === 'meal' || D.ITEMS[k], k); }
assert(D.FURNITURE[W.GIFT] && D.ACHIEVEMENTS.some(a => a.stat === 'works' && a.n === W.TITLE), 'the gift and the title are real');
assert.equal(G.GIVE, W.DAY_MAX, 'God counts with the same limit'); for (const k of ['wood', 'cloth', 'shell', 'meal']) assert.equal(G.ROWS.find(r => r[0] === k)[3], b.need[k], 'God shows the same goal');
assert.equal(W.cur(w), b); assert.equal(W.pct(b, w), 0); assert.equal(W.room(b, w, null, 'wood', 'd1'), 40);
assert.equal(W.room(b, w, { d: 'd1', n: { wood: 35 } }, 'wood', 'd1'), 5); assert.equal(W.room(b, w, { d: 'd1', n: { wood: 40 } }, 'wood', 'd2'), 40, 'a new day');
w.got = { wood: 790, cloth: 10, shell: 200 }; assert.equal(W.room(b, w, null, 'wood', 'd1'), 10, 'never more than is missing'); assert.equal(W.room(b, w, null, 'shell', 'd1'), 0); assert.equal(W.hot(b, w), 'meal'); assert.equal(W.room(b, w, null, 'lc', 'd1'), 300000);
assert.equal(W.points('wood', 10, 15, 0), 150); assert.equal(W.points('wood', 10, 15, 1), 300); assert.equal(W.points('meal', 1, 9000, 0), 150, 'one dear dish is no shortcut'); assert.equal(W.points('lc', 1000), 10);
assert.deepEqual([0, .09, .1, .4, .7, 1].map(p => W.stage(p)), [0, 0, 1, 2, 3, 3]); assert.equal(W.stage(0, 1), 4);
w.got = { ...b.need }; w.by = { a: 5, b: 9 }; assert(W.full(b, w)); assert.deepEqual(W.top(w, 1), [['b', 9]]); W.finish(b, w, 7, ['B', 'A']); assert.deepEqual(w, { got: {}, by: {}, done: [{ id: 'market', t: 7, top: ['B', 'A'], n: 2 }] }); assert.equal(W.cur(w), W.LIST[1] || null);
console.log('ok   building with goods: limits, points, stages, the finish');
