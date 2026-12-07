'use strict';
const assert = require('assert'), W = require('./gwar'), { GW } = W;
const ok = (c, m) => { assert.ok(c, m); console.log('ok  ', m); };
// 2026-12-07 is a Monday (Thai time). Next war: Sat 12 Dec 19:00 TH = 12:00 UTC
const mon = Date.parse('2026-12-07T05:00:00Z'), s = W.slotAt(mon);
ok(s.key === '2026-12-12' && s.start === Date.parse('2026-12-12T12:00:00Z') && s.end - s.start === GW.dur, 'next war is Saturday 19:00 Thai time');
ok(W.slotAt(s.start + 60e3).key === '2026-12-12', 'during the war the slot is that war');
ok(W.slotAt(s.end).key === '2026-12-13', 'after Saturday comes Sunday');
ok(W.slotAt(Date.parse('2026-12-13T12:30:00Z')).key === '2026-12-19', 'after Sunday comes next Saturday');
ok(W.holder({ a: 2, b: 1 }) === 'a' && W.holder({ a: 2, b: 2 }) === null && W.holder({}) === null, 'most members holds the flag, a tie holds nothing');
{ const t0 = W.fresh('x'); W.tick(t0, [[1, 2, 3, 4, 5].map(i => ({ l: 'a' + i, g: 'a' })).concat([1, 2, 3].map(i => ({ l: 'b' + i, g: 'b' }))), [], []]); ok(t0.flags[0] === null, '5 vs 3 at one flag is a tie: only 3 of a gang count'); }
const st = W.fresh(s.key); st.signed = { a: 1, b: 1, c: 1 };
const near = [[{ l: 'x', g: 'a' }, { l: 'y', g: 'a' }, { l: 'z', g: 'b' }], [{ l: 'w', g: 'b' }], []];
const mv = W.tick(st, near);
ok(mv.length === 2 && st.flags[0] === 'a' && st.flags[1] === 'b' && st.flags[2] === null, 'flags change hands');
ok(W.tick(st, near).length === 0 && st.pts.a === 2 && st.pts.b === 2 && st.ind.x === 2 && !st.ind.z, 'held flags score each tick; only the holders count');
for (let i = 0; i < 5; i++) W.tick(st, [[{ l: 'x', g: 'a' }], [{ l: 'w', g: 'b' }], []]);
const r = W.results(st, (l, g) => l !== 'y');
ok(r.rank.length === 2 && r.rank[0].bank === Math.floor(15000 * .6) + GW.bonus && r.rank[1].bank === 4500, 'fees split + bonus for 1st');
ok(r.pay.length === 2 && r.pay.find(p => p.l === 'x').money === GW.prize[0].money && !r.pay.some(p => p.l === 'y'), 'members with 1 min on a flag get paid; those who left do not');
