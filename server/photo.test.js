'use strict';
const assert = require('assert'), P = require('./photo');
assert.strictEqual(P.ALBUM.length, 16); assert.strictEqual(new Set(P.ALBUM.map(x => x.id)).size, 16);
const at = k => ({ square: { x: 10, y: 10 }, pet: { x: 50, y: 50 } })[k] || null;
assert.deepStrictEqual(P.shotsHere({ x: 11, y: 10 }, at, 12, false).map(x => x.id), ['p_square']);
assert.deepStrictEqual(P.shotsHere({ x: 11, y: 10 }, at, 18, true).map(x => x.id), ['p_square', 't_dusk', 't_rain']);
assert.deepStrictEqual(P.shotsHere({ x: 30, y: 30 }, at, 18, true), [], 'time photos need a spot'); console.log('ok   which photos can be taken here (place, hour, rain)');
for (let i = 0; i < 300; i++) {
  const s = P.spec(['duck', 'cat', 'dog', 'couple', 'grad'][i % 5], 'p_lake'), T = s.K[s.K.length - 1][0]; assert.ok(s.K.every((k, n) => k[1] >= 0 && k[1] <= 1 && (!n || k[0] >= s.K[n - 1][0]))); assert.ok(Math.abs(P.xAt(s, 0) - P.xAt(s, T - 1)) < .02, 'the walk goes round');
  const mid = s.C.slice(0, 3).map(c => (c[0] + c[1]) / 2), good = mid.map(t => [t, P.xAt(s, t)]); assert.ok(P.judge(s, good, 60000) > .99, 'in the middle, while posing'); assert.ok(P.judge(s, good.map(([t, x]) => [t, x > .5 ? x - .4 : x + .4]), 60000) === 0, 'not in the frame');
  const dull = s.C.slice(0, 3).map(c => [c[1] + 60, P.xAt(s, c[1] + 60)]); assert.strictEqual(P.stars(P.judge(s, dull, 60000)), 2, 'in the middle, no pose = 2 stars');
  const L = [400], c = [900, P.xAt(s, 900, L)]; assert.ok(P.posing(s, 900, L) && P.xAt(s, 1000, L) === P.xAt(s, 400, L), 'called: it stops and poses'); assert.ok(P.judge(s, [c, c, c], 60000, L) > .99);
  assert.strictEqual(P.judge(s, good.slice(1), 60000), 0, 'needs 3 shots'); assert.strictEqual(P.judge(s, good.map(([t, x]) => [t + 99999, x]), 2000), 0, 'shots from the future'); assert.strictEqual(P.judge(s, [1, 2, 3], 60000), 0); assert.strictEqual(P.judge(s, 'x', 60000, 'y'), 0);
  assert.deepStrictEqual(P.lures(s, [100, 200, 5000, 9000]), [100]); assert.deepStrictEqual(P.lures(s, [100, 5000, 9000]), [100, 5000]);
}
assert.strictEqual(P.stars(.9), 3); assert.strictEqual(P.stars(.1), 0); console.log('ok   viewfinder: framed + posing = full marks, no pose = 2 stars, calling works, bad input = 0');
const a = {}; let r; for (const x of P.ALBUM.filter(x => x.cat === 'time')) r = P.addPhoto(a, x.id, 2);
assert.strictEqual(r.section, 'time'); assert.strictEqual(P.addPhoto(a, 't_dawn', 3).section, undefined); assert.strictEqual(a.alb.t_dawn, 3); assert.strictEqual(P.count(a), 4);
assert.strictEqual(P.addPhoto(a, 'p_lake', 0).fresh, false, 'a blurry shot is not kept'); console.log('ok   album keeps best stars, a section pays once');
const d = {}; P.daily(d, 'x').ids.push('p_square'); assert.ok(P.shotToday(d, 'p_square', 'x')); assert.ok(!P.shotToday(d, 'p_square', 'y')); console.log('ok   one paid shot per photo per day');
assert.ok(P.feeOk(500)); assert.ok(!P.feeOk(50)); assert.ok(!P.feeOk(1.5)); const b = {}; for (let i = 0; i < 15; i++) P.portrait(b, 'X', 3, i); assert.strictEqual(b.pph.length, 12); console.log('ok   hire fee range, portraits kept (12)');
const q = [{ name: 'A' }, { name: 'B' }]; P.addStars(q[0], 5, 'w1'); P.addStars(q[1], 2, 'w2'); assert.deepStrictEqual(P.board(q, 'w2'), [['B', 2]]); assert.strictEqual(P.weekly(q, 'w2')[0].a.name, 'A'); assert.strictEqual(P.weekly(q, 'w2').length, 0); console.log('ok   photographer of the week');
