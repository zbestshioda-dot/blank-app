'use strict';
const assert = require('assert'), V = require('./seavillage'), P = require('./seaplan'), D = require('./data'), ok = m => console.log('ok  ', m);
assert.deepStrictEqual(V.STEPS.map(s => s.id), P.STAGES.map(s => s[0])); assert.equal(P.FIX.length, V.STEPS.length);
for (const s of V.STEPS) { assert(Math.abs(Object.values(s.k).reduce((a, b) => a + b) - 1) < 1e-9, s.id); for (const k in s.k) assert(V.KINDS[k], k); } ok('five steps, each with its deck, its spot and its goods');
const st = V.fresh(1), me = {}; V.aim(st, 3); assert.deepStrictEqual(st.goal, { wood: 200 }); V.aim(st, 50); assert.deepStrictEqual(st.goal, { wood: 600 }); ok('the goal grows with the players who came');
assert.equal(V.room(st, me, 'wood', 'd1'), V.CAP); assert.equal(V.room(st, me, 'fish', 'd1'), 0); let r = V.give(st, me, 'wood', 30, 'd1', 'a', 'A', 1); assert.deepStrictEqual(r, {}); assert.equal(V.room(st, me, 'wood', 'd1'), 0); assert.equal(V.room(st, me, 'wood', 'd2'), 30); ok('thirty a day each');
r = V.give(st, me, 'wood', 30, 'd2', 'a', 'A', 2); assert.equal(r.lamp, 1); r = V.give(st, me, 'wood', 1, 'd3', 'a', 'A', 3); assert(!r.lamp); ok('the lamp comes once, at sixty');
st.got.wood = 400; V.aim(st, 500); assert.equal(st.goal.wood, 600); ok('past the half the goal stays');
st.got.wood = 590; assert.equal(V.room(st, {}, 'wood', 'd1'), 10); r = V.give(st, {}, 'wood', 10, 'd1', 'b', 'B', 9); assert.equal(r.fin.id, 'bridge'); assert.equal(st.step, 1); assert.deepStrictEqual(st.got, {}); assert.deepStrictEqual(V.top(st), ['A', 'B']); ok('the last piece closes the step, the next one starts empty');
V.set(st, 9); assert.equal(st.step, 5); V.aim(st, 10); assert.equal(st.goal, null); assert.equal(V.part(st), 0); ok('after the fifth nothing is asked for');
// 🧭 nobody can be cut off: every broken edge is reached with only the steps before it done
{ const A = P.SEA, was = []; const lay = (k, c) => { for (const [a, b, x1, y1] of P.DECKS[k]) for (let y = b; y <= y1; y++) for (let x = a; x <= x1; x++) { was.push([A.x + x, A.y + y, D.TILES[A.y + y][A.x + x]]); D.setTile(A.x + x, A.y + y, c); } };
  const base = P.STAGES.map(([k]) => P.DECKS[k].flatMap(([a, b, x1, y1]) => { const L = []; for (let y = b; y <= y1; y++) for (let x = a; x <= x1; x++) L.push([A.x + x, A.y + y, D.TILES[A.y + y][A.x + x]]); return L; }));
  const reach = (x, y) => { const g = D.GATES.sea_in, seen = new Set(), q = [[Math.floor(g.x), Math.floor(g.y)]]; while (q.length) { const [a, b] = q.pop(), k = a + ',' + b; if (seen.has(k) || D.blocked(a + .5, b + .5) || D.areaAt(a + .5, b + .5)?.id !== 'sea') continue; seen.add(k); q.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } return seen.has(Math.floor(x) + ',' + Math.floor(y)); };
  for (const [k] of P.STAGES) lay(k, 'w');
  P.FIX.forEach(([x, y], i) => { assert(reach(A.x + x, A.y + y), 'edge of step ' + (i + 1)); for (const t of base[i]) D.setTile(...t); });
  ok('every broken edge can be walked to when its turn comes'); }
