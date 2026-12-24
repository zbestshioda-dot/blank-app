'use strict';
// 🕒 node server/shift.test.js
const assert = require('assert'), S = require('./shift'), D = require('./data'), KS = Object.keys(S.CAR);
const rng = n => () => { n |= 0; n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
for (const k of KS) for (let i = 0; i < 60; i++) {
  const { X, L } = S.plan(k, [1, 12, 30][i % 3], i % 4, D.RECIPES, rng(i * 7 + 1)), all = Object.entries(L);
  assert.strictEqual(all.length, 4 * S.MANY(k)); for (let ph = 0; ph < 4; ph++) assert(L[ph * 100 + Math.ceil(((X.at[ph + 1] || 90) - X.at[ph]) * 1000 / S.PACE[k])] || S.MANY(k) * S.PACE[k] >= ((X.at[ph + 1] || 90) - X.at[ph]) * 1000, k + ': the queue must not run dry, however quick the hands'); assert.strictEqual(all.filter(([, c]) => c.vip).length, 1); assert(X.pat.every(s => s > 8) && X.at[0] === 0);
  if (k === 'police') { const day = X.today[0] + X.today[1] * 30; for (const [id, c] of all) {
    const d = c.d[0] + c.d[1] * 30, ph = Math.floor(id / 100), ill = (c.b || []).filter(x => S.ILLEGAL.includes(x)).length; assert(c.d[0] >= 1 && c.d[0] <= 30 && c.d[1] >= 0 && c.d[1] <= 11, JSON.stringify(c));
    assert.strictEqual(d < day, c.a === 'date', 'only an expired card is an expired card'); assert.strictEqual(ill, c.a === 'bag' ? 1 : 0); assert.strictEqual(c.s === X.want.s, c.a === 'want'); assert(!(c.a === 'want' && ph < 3) && !(c.a === 'bag' && ph < 2) && !(c.a === 'date' && ph < 1), 'faults come one step at a time');
  } for (const i of S.LEGAL) assert(D.ITEMS[i], i); }
  if (k === 'chef') { assert.strictEqual(X.menu.length, 4); assert(new Set(X.menu.flatMap(d => d.in)).size <= 8); for (const a of X.menu) for (const b of X.menu) assert(a === b || !a.in.every(q => b.in.includes(q)), 'one dish must not be the start of another'); assert(!(X.menu.some(d => d.in.includes('catfish')) && X.menu.some(d => d.in.includes('tilapia'))), 'two fish that look the same'); for (const [, c] of all) assert(X.menu.some(d => d.id === c.a)); }
  if (k === 'mech') for (const [, c] of all) assert(c.a.split('+').length <= 2 && new Set(c.a.split('+')).size === c.a.split('+').length);
}
for (let i = 0; i < 40; i++) {   // 🧾🍸👩‍🏫 the second set
  const lv = [1, 12, 30][i % 3], P = k => Object.entries(S.plan(k, lv, 0, D.RECIPES, rng(i * 11 + 5)).L);
  for (const [id, c] of P('cashier')) { const t = c.it.reduce((n, x) => n + x[1], 0) - c.cp; assert.strictEqual(+c.a, c.cash - t); assert(+c.a > 0 && +c.a % 5 === 0 && new Set(c.it.map(x => x[0])).size === c.it.length, JSON.stringify(c)); assert(id > 99 || !c.it.some(x => x[2])); assert(id > 199 || !c.cp); let n = +c.a, k = 0; for (const v of S.CASH) while (n >= v) { n -= v; k++; } assert(k <= 6 && !n); }
  for (const [id, c] of P('bartender')) { assert.strictEqual(c.a, c.mx.slice().sort().join('+')); assert(new Set(c.mx).size === c.mx.length && c.mx.length === (id < 100 ? 2 : 3) && !c.mx.includes(c.not) && S.GLASS.includes(c.gl)); assert(!(c.mx.includes('lemon') && c.mx.includes('milk'))); assert(id > 199 || !c.sh); }
  for (const [id, c] of P('teacher')) {
    if (c.k === 'hand') { assert.strictEqual(c.op.filter(o => String(o) === c.a).length, 1); assert.strictEqual(new Set(c.op).size, 3); if (c.m) assert.strictEqual(eval(c.m.replace('x', '*')), +c.a); else assert(c.q >= 0 && c.q < S.ASK); }
    else if (c.k === 'home') { assert(id > 99); const bad = c.ln.filter(([t, v]) => eval(t.replace('x', '*')) !== v).length; assert.strictEqual(bad, c.a === 'ok' ? 0 : 1); } else assert(!c.vip && c.a === { nap: 'wake', toy: 'take' }[c.k]);
  }
}
for (let i = 0; i < 40; i++) {   // 🔍🛵🐄 the third set
  const P = k => S.plan(k, [1, 12, 30][i % 3], 0, D.RECIPES, rng(i * 13 + 3));
  for (const c of Object.values(P('detective').L)) { const ev = Object.fromEntries(c.ev), lies = c.say.map(([e, v], n) => ev[e] !== v ? `${e}+${n}` : '').filter(Boolean); assert.deepStrictEqual(lies, [c.a], 'one lie, and the piece that proves it lies on the table'); assert(c.say.every(([e]) => e in ev) && Object.keys(ev).length === c.ev.length); }
  for (const c of Object.values(P('rider').L)) assert(S.FOOD.includes(c.f) && S.HOUSE.includes(c.a));
  const { X, L } = P('rancher'); assert.deepStrictEqual(X.pens.slice().sort(), S.HERD.slice().sort()); for (const [id, c] of Object.entries(L)) { assert.strictEqual(c.k, c.a); assert(id > 99 || c.k !== 'wolf'); assert(!c.vip || c.k !== 'wolf'); } assert(Object.values(L).some(c => c.k === 'wolf'));
}
for (let i = 0; i < 40; i++) {   // 📷💰⚱️ the fourth set
  const P = k => Object.entries(S.plan(k, [1, 12, 30][i % 3], 0, D.RECIPES, rng(i * 17 + 9)).L);
  for (const [, c] of P('photographer')) assert(S.PROP.includes(c.a) && c.n >= 2 && c.n <= 5 && c.w < 3);
  for (const [id, c] of P('merchant')) { const v = c.full - c.m.reduce((t, x) => t + (S.OFF[x[0]] || 0), 0), fake = c.m.some(x => x[0] === 'peel'); assert.strictEqual(c.a, fake ? 'fake' : String(v)); assert(v > 0 && c.op.length === 3 && new Set(c.op).size === 3 && c.op.includes(v) && c.op.every(o => o > 0), JSON.stringify(c)); assert(new Set(c.m.map(x => x[1] + ':' + x[2])).size === c.m.length && c.m.every(x => x[1] < 4 && (c.two || !x[2]))); assert(id > 199 || !c.two); assert(v === c.full || c.op.includes(c.full)); }
  for (const [id, c] of P('undertaker')) { assert.strictEqual(c.a === 'light', c.k === 'ggrump'); assert(c.a === 'light' || S.GIFT.includes(c.a) && S.GHOST.includes(c.k)); assert(id > 99 || c.k !== 'ggrump' && !c.w); assert(!c.vip || c.k !== 'ggrump'); }
}
for (let i = 0; i < 40; i++) {   // 📦💼🎸 the fifth set
  const P = k => Object.entries(S.plan(k, [1, 12, 30][i % 3], 0, D.RECIPES, rng(i * 19 + 7)).L);
  for (const [id, c] of P('courier')) { assert.strictEqual(c.k, c.a); assert(id % 100 >= S.VAN ? c.k === 'van' : S.PARCEL.includes(c.k)); assert(!c.vip || c.k !== 'van'); assert(id > 99 || !['pbowl', 'pvase'].includes(c.k)); }
  for (const [id, c] of P('office')) { assert.strictEqual(c.k === 'slack', id % 100 % 3 === 2, 'the page counts on every third one'); assert(c.k === 'slack' ? c.a === 'slack' && !c.vip : /^[0-3]{3,6}$/.test(c.a)); }
  for (const [id, c] of P('beggar')) assert(S.TUNE.includes(c.a) && (id > 199 || !c.w));
  for (const [id, c] of P('thug')) { assert(id % 100 >= S.WIN ? c.a === 'win' && !c.vip : S.TELL.includes(c.a)); assert(!c.f || id > 199 && c.f !== c.a); }
  for (const [id, c] of P('templeboy')) assert.strictEqual(c.a, id % 100 >= 85 ? 'bell' : id % 100 >= 70 ? 'shoo' : 'leaf');
  for (const [id, c] of P('brahmin')) { assert(id % 100 >= S.CALM ? c.a === 'calm' && !c.vip : S.SHAPE[c.a] === c.sev && c.k === c.a); assert(!c.f || id > 199); }
  for (const [id, c] of P('shaman')) { assert(S.BREW.includes(c.a) && S.SPOOK.includes(c.k)); assert.strictEqual(c.a, c.a.split('+').sort().join('+'), 'the page sends what is in the pot in order'); assert(id > 199 || !c.a.includes('w'), 'coconut comes with the third step'); }
  { const L = P('monk'); for (const [id, c] of L) assert(S.BELL.includes(c.a) && c.d >= 1 && (id > 99 || !c.h && c.a === 'bowl')); for (let ph = 0; ph < 4; ph++) { const M = L.filter(([id]) => Math.floor(id / 100) === ph), ms = M.reduce((t, [, c]) => t + (c.d + c.h) * 620, 0) / M.length; assert(ms > S.PACE.monk, 'the notes come no faster than the server believes: ' + ms); } }
}
for (const id of Object.values(S.PLACE)) assert(D.STATIONS.some(s => s.id === id), id); for (const c of Object.values(S.CAR)) assert(D.STATIONS.some(s => s.id === S.placeOf(c)), c + ' has a place to work');
{ const q = S.open('teacher', 1, 0, D.RECIPES, 0, rng(1)); q.combo = 4; S.slip(q, -1); assert(q.combo === 0 && !Object.keys(q.dirty).length, 'disturbing a pupil only ends the row'); }
// points: a right answer, a row of five, a slip, an impossible one
const now = 1e6, s = S.open('police', 1, 0, D.RECIPES, now, rng(3)); for (const c of Object.values(s.L)) delete c.vip;
assert.strictEqual(S.done(s, 0, 'x', 1, now + 3000).pts, 0); assert.strictEqual(S.done(s, 0, s.L[0].a, 1, now + 3100), null, 'nobody is served twice');
for (let i = 1; i < 6; i++) assert.strictEqual(S.done(s, i, s.L[i].a, 1, now + 3000 + i * 3000).pts, i < 5 ? 15 : 17); assert.strictEqual(s.combo, 5);
assert.strictEqual(S.done(s, 101, s.L[101].a, 1, now + 15e3), null, 'the second step has not begun'); assert.strictEqual(S.done(s, 999, 'ok', 1, now + 20e3), null);
S.slip(s, 6); assert.strictEqual(s.combo, 0); assert.strictEqual(S.done(s, 6, s.L[6].a, 0, now + 25e3).pts, 5); S.lost(s, 7); assert.strictEqual(S.done(s, 7, s.L[7].a, 1, now + 30e3), null);
const f = S.open('police', 1, 0, D.RECIPES, now, rng(4)); let got = 0; for (let i = 0; i < 26; i++) if (S.done(f, i, f.L[i].a, 1, now + 1000)) got++; assert(got <= 3, 'a page that answers everyone at once gets nothing: ' + got);
const half = S.open('police', 1, 0, D.RECIPES, now, rng(5)), bad = Object.keys(half.L).find(i => i < 100 && half.L[i].a !== 'ok' && !half.L[i].vip); assert.strictEqual(S.done(half, bad, 'no', 0, now + 5000).pts, 5, 'sent back without a reason: half'); assert.strictEqual(half.combo, 0);
// pay: an A pays more a minute than the walking missions did (docs/design/shift.md), leaving at once pays nothing, a bad shift something
const end = (k, score, sec) => S.result({ k, score, t0: 0 }, sec * 1000);
assert.deepStrictEqual(end('police', S.PAR.police, 90), { g: 'A', pay: 500, part: 1 }); assert.strictEqual(end('police', S.PAR.police * 1.3, 90).g, 'S'); assert.strictEqual(end('doctor', S.PAR.doctor, 90).pay, 600);
assert.strictEqual(end('chef', 0, 90).pay, 0); assert.strictEqual(end('chef', 10, 0).pay, 0); assert(end('chef', 20, 90).pay > 50 && end('chef', 20, 90).g === ''); assert(end('mech', 1e4, 30).pay <= 200, 'a third of a shift, a third of the pay');
// records
let r = S.record(null, { k: 'chef', score: 200 }, 'B', '2026-12-21'); assert(r.best && r.rec.n.chef === 1 && r.rec.g.chef === 'B'); r = S.record({ ...r.rec, up: { chef: 2 } }, { k: 'chef', score: 90 }, 'C', '2026-12-28');
assert(!r.best && r.was === 200 && r.rec.best.chef === 200 && r.rec.g.chef === 'B' && r.rec.wk.chef === 90 && r.rec.wk.w === '2026-12-28' && r.rec.up.chef === 2, 'a new week, the same best and helpers');
assert.deepStrictEqual(S.top([{ name: 'A', shift: r.rec }, { name: 'B' }, { name: 'C', shift: { wk: { w: '2026-12-28', chef: 300 } } }], 'chef', '2026-12-28').map(x => x[0]), ['C', 'A']);
assert.deepStrictEqual([S.upPrice(null, 'chef', 0), S.upPrice(r.rec, 'chef', 2), S.upPrice({ up: { chef: 3 } }, 'chef', 3)], [5000, 60000, 0]);
assert.deepStrictEqual([S.upPrice(r.rec, 'chef', 1), S.upPrice(null, 'chef', 1), S.upPrice(null, 'chef'), S.upPrice(null, 'chef', 'x')], [0, 0, 0, 0], 'tapping the same helper twice pays once');
// ⏱️ points from the three-minute days count half, once; grades, helpers and how many shifts stay
const old = { n: { chef: 4 }, best: { chef: 901, police: 700 }, g: { chef: 'A' }, up: { chef: 2 }, wk: { w: '2026-12-21', chef: 640 }, bk: 1 }, hf = S.half(old);
assert.deepStrictEqual(hf, { n: { chef: 4 }, best: { chef: 451, police: 350 }, g: { chef: 'A' }, up: { chef: 2 }, wk: { w: '2026-12-21', chef: 320 }, bk: 1, hf: 1 }); assert.deepStrictEqual(S.half(hf), hf); assert.strictEqual(S.record(null, { k: 'chef', score: 9 }, '', 'w').rec.hf, 1, 'a new player is never halved'); assert.deepStrictEqual(S.half({ up: { chef: 1 } }), { up: { chef: 1 }, hf: 1 });
console.log('ok shift');
