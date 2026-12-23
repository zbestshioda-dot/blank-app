'use strict';
const test = require('node:test'), assert = require('node:assert'), D = require('./data'), S = require('./steps');
// a tiny map: one open room 0..10 × 0..10 with a closed 1-square chair at 5,5 (rows of closed ground below y 9)
const M = { RADIUS: .3, areaAt: (x, y) => x > 0 && y > 0 && x < 10 && y < 10 ? { id: 'a', x: 0, y: 0, w: 10, h: 10 } : x >= 10 && x < 20 ? { id: 'b', x: 10, y: 0, w: 10, h: 10 } : null,
  blocked: (x, y, r = .3) => [[-r, -r], [r, -r], [-r, r], [r, r]].some(([a, b]) => { const X = Math.floor(x + a), Y = Math.floor(y + b); return Y >= 9 || X === 5 && Y === 5; }) };
test('a normal step: open ground yes, into or through a chair no, never into another map', () => {
  assert.ok(S.pathClear(M, 2, 2, 3, 2)); assert.ok(!S.pathClear(M, 4, 5.5, 5.5, 5.5)); assert.ok(!S.pathClear(M, 4, 5.5, 7, 5.5)); assert.ok(!S.pathClear(M, 9.6, 2, 10.4, 2));
});
test('getting off a chair on closed ground: a small step puts you beside it, a big one is taken as it is, on open ground nothing changes', () => {
  assert.equal(S.offSeat(M, 5.5, 5.5, 5.45, 5.5), 'beside'); assert.equal(S.offSeat(M, 5.5, 5.5, 4.5, 5.5), 'out'); assert.equal(S.offSeat(M, 5.5, 5.5, 5.5, 5.5), '', 'sitting still is not a step');
  assert.equal(S.offSeat(M, 2, 2, 2.05, 2), ''); assert.equal(S.offSeat(M, 4.5, 5.5, 4.6, 5.5), '', 'pushing against a chair from outside never carries you over it');
});
test('every seat in the town: whichever way you push, you get off it (library sofa, bug 22 Dec)', () => {
  const near = (id, x, y) => { const A = D.AREAS.find(a => a.id === id); for (let Y = A.y + 1; Y < A.y + A.h - 1; Y++) for (let X = A.x + 1; X < A.x + A.w - 1; X++) if (!D.blocked(X + .5, Y + .5) && Math.hypot(X + .5 - x, Y + .5 - y) < 2.5) return true; return false; };
  let closed = 0;
  for (const s of D.STATIONS.filter(q => q.type === 'seat')) {
    let ways = 0; const off = S.offSeat(D, s.x, s.y, s.x, s.y + .05); if (off) closed++;
    for (let k = 0; k < 8; k++) { const x = s.x + Math.cos(k * Math.PI / 4) * .05, y = s.y + Math.sin(k * Math.PI / 4) * .05; if (S.offSeat(D, s.x, s.y, x, y) || S.pathClear(D, s.x, s.y, x, y)) ways++; }
    assert.ok(ways > 0, s.id + ' holds whoever sits there'); if (off === 'beside') assert.ok(near(s.area, s.x, s.y), s.id + ' has no free ground beside it');
  }
  assert.ok(closed > 0, 'there are such seats (else this test checks nothing)');
});
test('flying: over everything, but it stays inside the map', () => {
  assert.ok(S.flyClear(M, 4, 5.5, 5.5, 5.5)); assert.ok(!S.flyClear(M, 9, 5, 9.6, 5)); assert.ok(!S.flyClear(M, 9, 5, 10.5, 5));
});
