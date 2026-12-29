'use strict';
// 🕹️ the town's arcade machine, rules only: node server/cab.test.js
const A = require('node:assert/strict'), C = require('./cab'), at = s => Date.parse(s + '+07:00'), O = ['tower', 'bus'], open = at('2027-01-09T19:00');
A.equal(C.gameOf(O, open, 1, open), 'bus'); A.equal(C.gameOf(O, open, 1, at('2027-01-11T00:00')), 'tower'); A.equal(C.gameOf(O, open, 1, at('2027-01-18T09:00')), 'bus'); A.equal(C.gameOf(O, open, 0, at('2027-01-10T23:59')), 'tower');
let c = C.roll(null, 'bus', open).cab; A(!C.roll(c, 'bus', at('2027-01-10T23:59')));
// a score cannot beat the clock
A.equal(C.score('tower', 1, 5), 0); A.equal(C.score('tower', 10, 999), 17); A.equal(C.score('bus', 60, 12.7), 12); A.equal(C.score('bus', 60, 'x'), 0); A.equal(C.score('bus', 5e3, 50), 0); A.equal(C.score('bus', 500, 1e9), C.GAMES.bus.max); A.equal(C.score('bus', 60, -4), 0);
let r = C.play(c, 'a', 'A', 10, 1); A(r.best && r.first && !r.beat && r.tix === 5); r = C.play(c, 'b', 'B', 10, 2); A(r.best && !r.first, 'the same score: the first stays on top'); r = C.play(c, 'b', 'B', 30, 3); A(r.first && r.beat); r = C.play(c, 'b', 'B', 40, 4); A(r.best && !r.beat && !r.first, 'PLAYER 0 pays once a week'); r = C.play(c, 'b', 'B', 5, 5); A(!r.best && c.b.b[0] === 40);
r = C.play(c, 'boss', 'God', 99, 6, 0); A(!c.b.boss && !r.beat && r.tix === C.TIX); A.deepEqual(C.top(c).map(x => x[0]), ['b', 'a']);
r = C.roll(c, 'tower', at('2027-01-11T00:00')); A.deepEqual(r.won, [['b', 40, 10], ['a', 10, 5]]); A.deepEqual(r.cab.last, { n: 'B', sc: 40, g: 'bus' }); A.deepEqual(r.cab.b, {}); A.equal(r.cab.g, 'tower'); const q = C.roll(r.cab, 'bus', at('2027-01-18T00:00')); A.deepEqual(q.won, []); A.equal(q.cab.last.n, 'B', 'a week nobody played keeps the last champion');
console.log('ok   the town machine: games in turn, scores against the clock, PLAYER 0 once a week, prizes on Monday');
