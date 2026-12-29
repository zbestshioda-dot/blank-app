'use strict';
// 🍱 the neighbours' square, rules only (pinto.js, tales.js, townpot.js, care in hens.js): node server/neighbours.test.js
const A = require('assert'), D = require('./data'), H = require('./hens')(D.ITEMS, D.ANY), P = require('./pinto'), T = require('./tales'), Q = require('./townpot'), HR = 36e5, at = s => Date.parse(s + '+07:00'), ok = m => console.log('ok  ', m), t = at('2027-01-05T10:00');
{ // the pinto
  const S = P.fresh(), { p } = P.start(S, 'a', 'A', 'kaprao', 'hi', t); A(P.start(S, 'a', 'A', 'kaprao', '', t).err, 'one of mine on its way at a time');
  A(!P.may(p, 'a') && P.may(p, 'b')); P.give(p, 'b', t); A(!P.may(p, 'c'), 'one holder'); A(!P.fill(p, 'c', 'C', 'somtam', '', t) && !P.fill(p, '@dam', 'dam', 'somtam', '', t), 'only the holder'); A(P.fill(p, 'b', 'B', 'somtam', '', t)); A(!P.open(p, 'a'), 'nobody looks before it is full');
  P.give(p, 'c', t); P.tick(S, t + P.HOLD + 1); A(!p.h && !P.may(p, 'c'), 'who sat on it does not get it again'); P.give(p, 'd', t); A(P.pass(p, 'd') && !P.may(p, 'd'));
  A.deepEqual(P.tick(S, t + P.LONE - 1), []); A.deepEqual(P.tick(S, t + P.LONE + 1), [p], 'nobody free: the townsfolk'); A(P.fill(p, '@dam', 'dam', 'grilled_fish', '', t)); A(P.fill(p, '@nuan', 'nuan', 'homok', '', t) && p.done);
  A.equal(P.open(p, 'a'), 'somtam', 'the dish of the next one'); A.equal(P.open(p, 'a'), null, 'once'); A.equal(P.open(p, 'b'), 'grilled_fish'); A.equal(P.open(p, 'z'), null); A(P.heart(p, 'a', 1) && !P.heart(p, 'a', 1) && !P.heart(p, 'a', 0) && !P.heart(p, 'z', 1));
  P.tick(S, t + 25 * HR); A.equal(S.L.length, 0, 'opened by all: gone after a day'); const S2 = P.fresh(), q = P.start(S2, 'a', 'A', 'kaprao', '', t).p; for (const f of P.FOLK.slice(0, 3)) P.fill(q, '@' + f[0], f[0], f[1], f[2], t); P.tick(S2, t + 6 * 24 * HR); A.equal(S2.L.length, 1, 'kept for who has not opened'); P.tick(S2, t + 8 * 24 * HR); A.equal(S2.L.length, 0);
  for (const f of P.FOLK) A(P.dish(D.ITEMS[f[1]]) && [...f[2]].length <= P.LEN, f[0]); for (const id of ['med_flu', 'water', 'carrot', 'balloon', 'wood', 'mackerel']) A(!P.dish(D.ITEMS[id]), id); for (const id of ['dong_egg', 'dk_gold', 'bk_donut', 'kanomchan']) A(P.dish(D.ITEMS[id]), id); ok('pinto');
}
{ // two true, one made up
  const g = {}, L = ['เคยตกน้ำที่ท่าเรือ', 'มีแมวสามตัว', 'ไม่ชอบทุเรียน'], d = H.hday(t); A(T.put(g, L.slice(1), 0, t, H.hday)); A(T.put(g, [L[0], L[0], L[1]], 0, t, H.hday)); A(T.put(g, L, 5, t, H.hday)); A(T.put(g, ['ก', ...L.slice(1)], 0, t, H.hday)); A(T.put(g, ['ก'.repeat(80), ...L.slice(1)], 0, t, H.hday));
  A.equal(T.put(g, L, 1, t, H.hday), ''); A(T.put(g, L, 1, t + HR, H.hday), 'once a day'); A(T.open(g.tl, t) && !T.open(g.tl, t + T.LIVE)); const b = {}; A.deepEqual(T.guess(b, 'a', g.tl, 0, d), { ok: false, k: 1, prize: 0 }); A.equal(T.guess(b, 'a', g.tl, 1, d), null, 'one guess'); A.deepEqual([g.tl.n, g.tl.w], [1, 1]); A.equal(T.guess({}, 'a', g.tl, 7, d), null);
  for (let i = 0; i < 5; i++) A.equal(T.guess(b, 'x' + i, { ...g.tl }, 1, d).prize, i < T.PRIZE ? 1 : 0); A.equal(T.guess(b, 'y', { ...g.tl }, 1, d + 1).prize, 1, 'a new day'); g.tl.bad = ['q', 'r']; A(!T.open(g.tl, t), 'reported by two: down');
  const F = [...D.FOLK.town, ...D.FOLK.housing, ...require('./deskfolk')].map(f => f.id); for (const [f, x, k] of T.FOLK) A(F.includes(f) && x.length === 3 && [0, 1, 2].includes(k) && x.every(s => [...s].length <= T.LEN), f); for (const x of [...P.FOLK, ...Q.FOLK]) A(F.includes(x[0]) && D.ITEMS[x[1]], x[0]); ok('two true, one made up');
}
{ // a neighbour's hens
  const o = { inv: {} }, t0 = t; H.start(o, t0); A(H.lonely(o.hen, t0)); A(H.care(o, 'N', 0, t0)); A.deepEqual([o.hen.bk.e, o.hen.eggs, o.hen.fed], [2, 0, H.hday(t0)]); A(!H.care(o, 'N', 0, t0), 'fed today already');
  A(H.care(o, 'N', 1, t0 + 24 * HR)); A(H.care(o, 'M', 1, t0 + 48 * HR)); A.equal(o.hen.bk.e, 6); A(!H.care(o, 'N', 0, t0 + 72 * HR), 'three days, then the owner has to come'); A.equal(o.hen.bk.x.length, 3); ok('hens looked after');
}
{ // the pot
  A.equal(Q.phase(at('2027-01-05T05:00')), 'drop'); A.equal(Q.phase(at('2027-01-05T20:29')), 'drop'); A.equal(Q.phase(at('2027-01-05T20:30')), 'eat'); A.equal(Q.phase(at('2027-01-05T20:59')), 'eat'); A.equal(Q.phase(at('2027-01-05T21:00')), 'shut'); A.equal(Q.phase(at('2027-01-06T04:00')), 'shut');
  const n9 = at('2027-01-05T20:35'); let p = Q.roll(null, t); A.equal(Q.put(p, 'a', 'A', 'carrot', t), ''); A(Q.put(p, 'a', 'A', 'carrot', t)); A(Q.eat(p, 'a', t).err, 'not before nine'); A(Q.eat(p, 'b', n9).err, 'put something in first'); A.equal(Q.eat(p, 'a', n9).gain, 15); A(Q.eat(p, 'a', n9).err, 'once');
  Q.put(p, 'c', 'C', 'corn', t); A(Q.put(p, 'd', 'D', 'corn', at('2027-01-05T22:00'))); const T2 = at('2027-01-06T08:00'), r = Q.roll(p, T2); A(r !== p && !r.L.length && r.y.L.length === 2 && !r.y.y); A(Q.bag(r, 'c') && !Q.bag(r, 'a') && !Q.bag(r, 'x')); r.y.got.push('c'); A(!Q.bag(r, 'c')); A.equal(Q.roll(r, at('2027-01-08T08:00')).y, null, 'only of last night');
  p = Q.roll(null, t); A.equal(Q.folk(p, at('2027-01-05T07:00')), 0); A.equal(Q.folk(p, at('2027-01-05T12:10')), 3); A.equal(Q.folk(p, at('2027-01-05T12:20')), 0); Q.folk(p, at('2027-01-05T20:00')); A.equal(p.L.length, Q.FOLK.length); for (let i = 0; i < 20; i++) p.L.push(['p' + i, '', 'corn']); A.equal(Q.tier(p).gain, 30); for (const [q, a] of Q.ASK) A(q && a.length === 3); ok('the pot of nine o\'clock');
}
{ // 🎆 31 December: the evening pot, then the New Year pot over midnight, then an ordinary day
  const d = s => at('2026-12-31T' + s), j = s => at('2027-01-01T' + s), ph = L => L.map(Q.phase); A.deepEqual(ph([d('20:29'), d('20:30'), d('20:59'), d('21:00'), d('22:59'), d('23:00'), j('00:29'), j('00:30'), j('04:59'), j('05:00'), j('21:00')]), ['drop', 'eat', 'eat', 'drop', 'drop', 'eat', 'eat', 'shut', 'shut', 'drop', 'shut']);
  A.equal(Q.start(Q.key(d('22:00'))), d('23:00')); A.equal(Q.end(Q.key(j('00:10'))), j('00:30')); A(!Q.ny(Q.key(d('20:00'))) && Q.ny(Q.key(j('01:00'))) && !Q.ny(Q.key(j('06:00')))); A(!Q.eve(Q.key(at('2027-01-30T22:00'))));
  let p = Q.roll(null, d('12:00')); for (const l of ['a', 'b', 'c']) A.equal(Q.put(p, l, l, 'carrot', d('12:00')), ''); Q.eat(p, 'a', d('20:40')); p = Q.roll(p, d('21:05')); A(!p.L.length && Q.ny(p.d)); A(Q.bag(p, 'b') && Q.bag(p, 'c') && !Q.bag(p, 'a')); p.y.got.push('c'); A.equal(Q.roll(p, j('00:20')), p, 'the same pot after midnight');
  A.equal(Q.folk(p, d('22:50')), Q.FOLK.length); A.equal(Q.put(p, 'a', 'a', 'corn', d('21:10')), ''); A.equal(Q.put(p, 'b', 'b', 'corn', d('21:10')), ''); A(Q.eat(p, 'a', d('22:00')).err); A.equal(Q.eat(p, 'a', j('00:10')).gain, 30); A.equal(Q.next(p), null); A.equal(Q.ask(p.d)[1].length, 3);
  p = Q.roll(p, j('08:00')); A(Q.bag(p, 'b') && !Q.bag(p, 'a') && !Q.bag(p, 'c')); A.equal(p.y.L.length, 1, 'one bag each'); A.equal(p.d % 1, 0); ok('the pot of New Year\'s night');
  // 📸
  const Y = require('./nyphoto'), F = require('./fest'), mid = j('00:00'), L = []; let call = 0, snap = 0; for (let t = mid - 6e4; t < mid + 6e5; t += 2500) { const r = Y.look(L, F.show(t, 2500), t, t < mid + 2e4 ? [['a', 'A', {}], ['b', 'B', {}]] : [['a', 'A2', {}], ['c', 'C', {}]]); if (r?.call) call++; if (r?.snap) { snap++; A.equal(t, mid + 6e4); } }
  A.deepEqual([call, snap, L.length, L[0].y, L[0].L.map(x => x[1]).join()], [1, 1, 1, 2027, 'A2,B,C']); A.equal(Y.fresh(L, mid + 2 * 864e5), 2027); A.equal(Y.fresh(L, mid + 4 * 864e5), 0); A.equal(Y.last(L).y, 2027);
  const E = []; for (let t = mid; t < mid + 1e5; t += 2500) Y.look(E, F.show(t, 2500), t, []); A.equal(E.filter(x => x.done).length, 0, 'nobody there, no picture'); ok('the group picture');
}
