'use strict';
const assert = require('assert'), P = require('./photo');
assert.strictEqual(P.ALBUM.length, 16); assert.strictEqual(new Set(P.ALBUM.map(x => x.id)).size, 16);
const at = k => ({ square: { x: 10, y: 10 }, pet: { x: 50, y: 50 } })[k] || null;
assert.deepStrictEqual(P.shotsHere({ x: 11, y: 10 }, at, 12, false).map(x => x.id), ['p_square']);
assert.deepStrictEqual(P.shotsHere({ x: 11, y: 10 }, at, 18, true).map(x => x.id), ['p_square', 't_dusk', 't_rain']);
assert.deepStrictEqual(P.shotsHere({ x: 30, y: 30 }, at, 18, true), [], 'time photos need a spot'); console.log('ok   which photos can be taken here (place, hour, rain)');
const s = P.spec('duck', 'p_lake', () => .5), peak = (k) => (k + .25 - s.ph) * s.P;   // x = .5 at sin = 0
const centre = [0, 1, 2].map(k => ((k - s.ph) * s.P + s.P * 10)), edge = [0, 1, 2].map(k => peak(k) + s.P * 10);
assert.ok(P.judge(s, centre, 40000) > .95); assert.ok(P.judge(s, edge, 40000) === 0); assert.strictEqual(P.judge(s, [1, 2], 40000), 0, 'needs 3 shots');
assert.strictEqual(P.judge(s, [99999, 99999, 99999], 2000), 0, 'shots from the future'); assert.strictEqual(P.stars(.9), 3); assert.strictEqual(P.stars(.1), 0); console.log('ok   viewfinder: centre = full marks, edge = 0');
const a = {}; let r; for (const x of P.ALBUM.filter(x => x.cat === 'time')) r = P.addPhoto(a, x.id, 2);
assert.strictEqual(r.section, 'time'); assert.strictEqual(P.addPhoto(a, 't_dawn', 3).section, undefined); assert.strictEqual(a.alb.t_dawn, 3); assert.strictEqual(P.count(a), 4);
assert.strictEqual(P.addPhoto(a, 'p_lake', 0).fresh, false, 'a blurry shot is not kept'); console.log('ok   album keeps best stars, a section pays once');
const d = {}; P.daily(d, 'x').ids.push('p_square'); assert.ok(P.shotToday(d, 'p_square', 'x')); assert.ok(!P.shotToday(d, 'p_square', 'y')); console.log('ok   one paid shot per photo per day');
assert.ok(P.feeOk(500)); assert.ok(!P.feeOk(50)); assert.ok(!P.feeOk(1.5)); const b = {}; for (let i = 0; i < 15; i++) P.portrait(b, 'X', 3, i); assert.strictEqual(b.pph.length, 12); console.log('ok   hire fee range, portraits kept (12)');
const q = [{ name: 'A' }, { name: 'B' }]; P.addStars(q[0], 5, 'w1'); P.addStars(q[1], 2, 'w2'); assert.deepStrictEqual(P.board(q, 'w2'), [['B', 2]]); assert.strictEqual(P.weekly(q, 'w2')[0].a.name, 'A'); assert.strictEqual(P.weekly(q, 'w2').length, 0); console.log('ok   photographer of the week');
