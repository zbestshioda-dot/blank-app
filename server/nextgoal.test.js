'use strict';
const assert = require('node:assert/strict');
const NX = require('./nextgoal'), D = require('./data');
let n = 0; const T = (name, f) => { f(); n++; console.log('ok   ' + name); };
const ST = Object.fromEntries(D.STATIONS.map(s => [s.id, s]));
// a newcomer right after the last starter goal: at the fish club, fish just sold, no job, a free home, an egg with no name
const P = (o = {}) => ({ x: 35.5, y: 62, energy: 90, money: 1500, career: 'none', house: 3, inv: {}, nb: { egg: { d: '1' } }, ...o });
const C = (a, o = {}) => ({ fish: 0, favour: true, story: true, veg: true, home: false, dist: id => { const l = (NX.GOALS[id].at || []).map(k => ST[k]).filter(Boolean).map(s => Math.hypot(s.x - a.x, s.y - a.y)); return l.length ? Math.min(...l) : id === 'chat' ? 25 : null; }, ...o });
const go = (a, key, k = 1, o) => NX.ev(a, key, k, () => C(a, o), 'd1');

T('the first three signs: fish nearby, first job, the pet egg; each in its own lane', () => {
  const a = P(); assert.equal(NX.start(a, C(a)), true); assert.deepEqual(a.nx.o, ['fish2', 'job', 'egg']);
  assert.equal(NX.start(a, C(a)), false, 'starts once');
  const v = NX.view(a, 'd1'); assert.equal(v.o.length, 3); assert.deepEqual(v.o.map(o => o.r), [50, 100, 75]); assert.equal(v.g, '');
});
T('the money sign always pays the most, the near sign is the closest one with a place', () => {
  assert.ok(NX.PAY[1] > NX.PAY[0] && NX.PAY[1] > NX.PAY[2]);
  const a = P(); NX.start(a, C(a)); const d = C(a).dist;
  assert.ok(d(a.nx.o[0]) <= Math.min(...NX.NEAR.filter(id => NX.GOALS[id].at && !a.nx.o.includes(id) && NX.GOALS[id].can(a, { ...C(a), done: () => false })).map(d)));
});
T('pick → do it → paid once → three new signs, never the one just done', () => {
  const a = P(); NX.start(a, C(a)); assert.equal(NX.pick(a, 0, C(a)), 'fish2'); assert.equal(a.nx.ln[0], 1);
  assert.equal(go(a, 'q.sell'), null, 'another thing does not count');
  assert.deepEqual(go(a, 'q.fish'), { id: 'fish2' }); assert.equal(NX.view(a, 'd1').p, 1);
  const r = go(a, 'q.fish', 1, { fish: 2 }); assert.equal(r.done, 1); assert.equal(r.pay, 50); assert.equal(r.k, 1);
  assert.ok(!a.nx.o.includes('fish2')); assert.equal(a.nx.o[0], 'sell', 'two fish in the bag: sell them next door'); assert.equal(a.nx.o[1], 'job', 'still no job: the job sign stays'); assert.equal(a.nx.o[2], 'home');
  assert.equal(a.nx.g, ''); assert.equal(go(a, 'q.fish'), null, 'not paid twice');
});
T('no sign to a shop that is shut, nor to a stamp of the town book that is there already (2 Jan)', () => {
  for (let i = 0; i < 40; i++) { const a = P({ career: 'cook' }), c = { shut: id => id === 'eat' || id === 'sell', had: id => id === 'tarot' || id === 'sing', fish: 3 }; NX.start(a, C(a, c)); a.nx.sh = Object.fromEntries(Object.keys(NX.GOALS).filter(k => !['eat', 'sell', 'tarot', 'sing'].includes(k)).map(k => [k, 99]));
    a.nx.g = 'chat'; go(a, 'folktalk', 1, c); assert.ok(!a.nx.o.some(k => ['eat', 'sell', 'tarot', 'sing'].includes(k)), a.nx.o.join()); assert.ok(a.nx.o.some(Boolean)); }
  const a = P(); NX.start(a, C(a)); a.nx.g = 'eat'; assert.equal(go(a, 'q.eat', 1, { shut: () => true }).done, 1, 'one already picked still counts');
});
T('no sign picked: doing one of the three counts as picking it', () => {
  const a = P(); NX.start(a, C(a)); assert.equal(go(a, 'eggname').id, 'egg'); assert.equal(a.nx.k, 1); assert.deepEqual(a.nx.ln, [0, 0, 0]);
});
T('changing your mind: tap another sign; tapping the same one keeps the progress', () => {
  const a = P(); NX.start(a, C(a)); NX.pick(a, 0, C(a)); go(a, 'q.fish'); assert.equal(NX.pick(a, 0, C(a)), 'fish2'); assert.equal(a.nx.p, 1);
  a.nx.o = ['fish2', 'job', 'egg']; assert.equal(NX.pick(a, 2, C(a)), 'egg'); assert.equal(a.nx.p, 0);
  for (const i of [-1, 3, 7, 'x', undefined, null, '__proto__', 'length']) assert.equal(NX.pick(a, i, C(a)), '', 'bad sign number: ' + i);
});
T('a sign that was done meanwhile is swapped for a fresh set, not picked', () => {
  const a = P(); NX.start(a, C(a)); a.career = 'police'; assert.equal(NX.pick(a, 1, C(a)), ''); assert.equal(a.nx.o[1], 'work1'); assert.equal(a.nx.g, '');
});
T('signs not picked come round again; the first job keeps its place three times', () => {
  const a = P(), cash = [], nu = []; NX.start(a, C(a));
  for (let i = 0; i < 12; i++) { cash.push(a.nx.o[1]); nu.push(a.nx.o[2]); a.nx.l = ''; NX.offer(a, C(a)); }
  assert.deepEqual(cash.slice(0, 4), ['job', 'job', 'job', 'favour']); assert.ok(cash.slice(4).includes('job'));
  assert.deepEqual(nu.slice(0, 4), ['egg', 'home', 'furn', 'story']); assert.ok(new Set(nu.slice(0, 9)).size >= 8, 'nearly all the new things before any comes back (one may stand on the near sign instead)');
});
T('any state gives up to three different signs, all doable, over a long life', () => {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let r = 0; r < 300; r++) {
    const a = P({ energy: Math.floor(rnd() * 100), money: Math.floor(rnd() * 2000), career: rnd() < .5 ? 'none' : 'chef', house: rnd() < .9 ? 2 : -1, nb: rnd() < .5 ? null : { egg: {} } });
    const o = { fish: rnd() < .5 ? 3 : 0, favour: rnd() < .8, story: rnd() < .8, veg: rnd() < .5, home: rnd() < .3 }; NX.start(a, C(a, o));
    for (let i = 0; i < 12; i++) {
      const ids = a.nx.o.filter(Boolean); assert.ok(ids.length >= 2, JSON.stringify(a.nx)); assert.equal(new Set(ids).size, ids.length);
      for (const id of ids) assert.ok(NX.GOALS[id].can(a, { ...C(a, o), done: k => !!a.nx.dn[k] }), id + ' can not be done');
      const id = ids[Math.floor(rnd() * ids.length)]; assert.equal(NX.pick(a, a.nx.o.indexOf(id), C(a, o)), id);
      if (id === 'job') a.career = 'chef'; if (id === 'egg') a.nb.egg.n = 'x';
      const res = go(a, NX.GOALS[id].ev, 9, o); assert.equal(res.done, 1, id);
    }
  }
});
T('the bonus: ten goals a day, then none; a new day starts again', () => {
  const a = P(); NX.start(a, C(a)); let sum = 0;
  for (let i = 0; i < 14; i++) { const id = a.nx.o.find(Boolean); NX.pick(a, a.nx.o.indexOf(id), C(a)); if (i >= 10) assert.equal(NX.view(a, 'd1').o[0].r, 0); sum += go(a, NX.GOALS[id].ev, 9).pay; if (id === 'job') a.career = 'chef'; }
  assert.ok(sum <= 10 * 100 && sum >= 10 * 50); assert.equal(NX.view(a, 'd2').o[0].r, 50);
  const id = a.nx.o[0]; NX.pick(a, 0, C(a)); assert.equal(NX.ev(a, NX.GOALS[id].ev, 9, () => C(a), 'd2').pay, 50);
});
T('signs come up by themselves four times at most, stop after two ✕, never for ข้าม or when switched off', () => {
  const a = P(); NX.start(a, C(a)); let up = 0;
  for (let i = 0; i < 9; i++) { if (NX.shown(a)) up++; assert.equal(NX.shown(a), false, 'already up'); NX.closed(a, 'idle'); }
  assert.equal(up, NX.POPS); assert.equal(NX.auto(a), false); assert.equal(a.nx.idle, 4);
  const b = P(); NX.start(b, C(b)); NX.shown(b); assert.equal(NX.closed(b, 'x'), true); assert.equal(NX.closed(b, 'x'), false, 'one ✕ per time'); NX.shown(b); NX.closed(b, 'x'); assert.equal(NX.auto(b), false);
  const q = P(); NX.start(q, C(q), true); assert.equal(NX.auto(q), false); assert.equal(NX.shown(q), false); assert.equal(NX.view(q, 'd').o.length, 3, 'the bar still works');
  const s = P(); NX.start(s, C(s)); NX.setOff(s, 1); assert.equal(NX.auto(s), false); assert.equal(go(s, 'q.fish', 9), null, 'off: nothing counts'); NX.setOff(s, 0); assert.equal(NX.auto(s), true);
  const w = P(); NX.start(w, C(w)); assert.equal(NX.auto(w, true), false, 'town-wide stop');
  assert.equal(NX.closed(P(), 'x'), false); assert.equal(NX.setOff(P(), 1), false);
});
T('older players (no a.nx): nothing at all', () => { const a = P(); assert.equal(NX.view(a, 'd'), null); assert.equal(go(a, 'q.fish'), null); assert.equal(NX.auto(a), false); assert.equal(NX.pick(a, 0, C(a)), ''); assert.ok(!('nx' in a)); });
T('town-wide stop: more than half closed with ✕, counted only after 50 pop-ups; the numbers for the God page', () => {
  const mk = (pop, x) => { const a = P(); NX.start(a, C(a)); Object.assign(a.nx, { pop, x }); return a; };
  assert.equal(NX.tooMany(NX.stats([mk(4, 4), mk(4, 4)])), false); const many = Array.from({ length: 20 }, () => mk(4, 2));
  assert.equal(NX.tooMany(NX.stats(many)), false, 'exactly half is fine'); assert.equal(NX.tooMany(NX.stats([...many, mk(2, 2)])), true);
  const a = P(); NX.start(a, C(a)); NX.pick(a, 1, C(a)); a.career = 'chef'; go(a, 'hired'); const s = NX.stats([a, P()]);
  assert.deepEqual([s.n, s.pick, s.one, s.four, s.lanes], [1, 1, 1, 0, [0, 1, 0]]); assert.equal(s.top[0][1], 1);
});
T('every place, picture and free gift is real; every goal is on some sign', () => {
  const fs = require('fs'), path = require('path'), ICONS = require('../public/assets/icons.json').map;
  for (const [id, g] of Object.entries(NX.GOALS)) {
    for (const k of g.at || []) assert.ok(ST[k] || k === 'lotto', id + ' → ' + k);   // (the lottery seller walks round the fountain)
    assert.ok(/\//.test(g.ic) ? fs.existsSync(path.join(__dirname, '../public/assets', g.ic + '.webp')) : ICONS[g.ic] >= 0, g.ic); assert.ok(g.m >= 1 && g.m <= 5, id); assert.ok(g.t.length <= 24 && g.h.length <= 36, id);
    assert.ok([...NX.CASH, ...NX.NEW, ...NX.NEAR].includes(id), id);
  }
  for (const id of [...NX.CASH, ...NX.NEW, ...NX.NEAR]) assert.ok(NX.GOALS[id], id);
  for (const k of NX.GIFTS) assert.ok(D.FURNITURE[k] && D.FURNITURE[k].price <= 1000 && !D.FURNITURE[k].gem, k);
  const a = P({ furniture: ['xocactus'] }); assert.equal(NX.gift(a), ''); NX.start(a, C(a)); assert.equal(NX.gift(a), 'cactus'); assert.equal(NX.gift(a), '', 'one free piece only');
});
// does the first sign there is, on the given day; returns what the server is told
const one = (a, day) => { const i = a.nx.o.findIndex(Boolean), id = a.nx.o[i]; NX.pick(a, i, C(a)); const r = NX.ev(a, NX.GOALS[id].ev, 9, () => C(a), day); if (id === 'job') a.career = 'chef'; if (id === 'egg') a.nb.egg.n = 'x'; return r; };
T('🎁 five goals light five lamps = one gift box a day; the lamps stay lit overnight', () => {
  const a = P(); NX.start(a, C(a)); const lit = () => NX.view(a, 'd1').b; assert.equal(lit(), 0); assert.equal(NX.view(a, 'd1').bx, 0);
  for (let i = 1; i <= 4; i++) { assert.equal(one(a, 'd1').box, 0); assert.equal(lit(), i); }
  assert.equal(one(a, 'd1').box, 1); assert.equal(lit(), -1, 'no lamps on the day of a box'); assert.equal(NX.view(a, 'd1').bx.length, 3);
  for (let i = 0; i < 7; i++) assert.equal(one(a, 'd1').box, 0, 'one box a day'); assert.equal(a.nx.bx, 1); assert.equal(NX.view(a, 'd2').b, 0, 'tomorrow: five new lamps');
  for (let i = 0; i < 3; i++) one(a, 'd2'); assert.equal(NX.view(a, 'd3').b, 3, 'three from yesterday still burn'); assert.equal(one(a, 'd3').box, 0); assert.equal(one(a, 'd3').box, 1); assert.equal(a.nx.bx, 2, 'a box not opened is never lost');
});
T('🎁 the box: one of three gifts, once; anything else gives nothing', () => {
  for (const [i, want] of [[0, { lc: NX.BOX.lc }], [2, { gem: NX.BOX.gem }]]) { const a = P(); NX.start(a, C(a)); assert.equal(NX.open(a, i), null, 'no box yet'); for (let k = 0; k < 5; k++) one(a, 'd1'); assert.deepEqual(NX.open(a, i), want); assert.equal(NX.open(a, i), null, 'only once'); assert.equal(NX.view(a, 'd1').bx, 0); }
  const a = P(); NX.start(a, C(a)); for (let k = 0; k < 5; k++) one(a, 'd1'); const f = NX.view(a, 'd1').bx[1];
  for (const i of [-1, 3, 1.5, NaN, '1', null, undefined, '__proto__']) assert.equal(NX.open(a, i), null, 'bad gift: ' + i);
  const b = P({ nx: JSON.parse(JSON.stringify(a.nx)) }); assert.equal(NX.view(b, 'd9').bx[1], f, 'the same piece after coming back');
  assert.deepEqual(NX.open(b, 1), { furn: f }); assert.deepEqual(b.nx.bp, [0, 1, 0]); assert.ok(!('bx' in b.nx) && !('bk' in b.nx));
  assert.equal(NX.open(P(), 0), null, 'older players');
  for (let r = 0; r < 40; r++) { const c = P(); NX.start(c, C(c)); for (let k = 0; k < 10; k++) one(c, k < 5 ? 'd1' : 'd2'); assert.equal(c.nx.bx, 2); const p = c.nx.bk; NX.open(c, r % 3); assert.equal(c.nx.bx, 1); assert.ok(NX.DECO.includes(c.nx.bk) && c.nx.bk !== p, 'the second box shows another piece'); }
});
T('🎁 the home piece: real, 1,500 LC or less, not owned yet, the best five first', () => {
  for (const k of [...NX.DECO, ...NX.AGAIN]) { const f = D.FURNITURE[k]; assert.ok(f && f.price > 0 && f.price <= 1500 && !f.gem && !f.gift && !f.craft && !f.dgc && !D.AUC_LOTS.includes(k), k); assert.ok(!/\p{Extended_Pictographic}/u.test(f.name), 'a clean name: ' + f.name); }
  for (const k of NX.AGAIN) assert.ok(D.FURNITURE[k].multi, k); assert.equal(new Set(NX.DECO).size, NX.DECO.length);
  const a = P({ furniture: ['xgnome', 'xfan#2'], keep: ['xblanket'] }); NX.start(a, C(a)); for (let r = 0; r < 1; r += .05) assert.ok(['xcoatrack', 'xmagrack', 'xbarstool', 'gtulips', 'xdlamp'].includes(NX.piece(a, () => r)));
  a.nx.bp = [1, 0, 0]; assert.equal(NX.piece(a, () => .999), NX.DECO.at(-1)); a.furniture = [...NX.DECO]; for (let r = 0; r < 1; r += .1) assert.ok(NX.AGAIN.includes(NX.piece(a, () => r)), 'owns them all');
});
T('🎁 only the first box opens by itself; never for ข้าม, when switched off or when the town is tired of it', () => {
  const mk = (q, day = 'd1') => { const a = P(); NX.start(a, C(a), q); for (let k = 0; k < 5; k++) one(a, day); return a; };
  const a = mk(); assert.equal(NX.boxAuto(a), true); assert.equal(NX.boxAuto(a, true), false); NX.setOff(a, 1); assert.equal(NX.boxAuto(a), false); assert.equal(a.nx.bx, 1, 'it waits'); NX.setOff(a, 0);
  a.nx.x = NX.MAX_X; assert.equal(NX.boxAuto(a), false, 'closed two pop-ups: no more of them'); a.nx.x = 0;
  NX.open(a, 0); assert.equal(NX.boxAuto(a), false); for (let k = 0; k < 5; k++) one(a, 'd2'); assert.equal(a.nx.bx, 1); assert.equal(NX.boxAuto(a), false, 'the second one waits in the bar'); assert.equal(NX.boxAuto(mk(true)), false); assert.equal(NX.boxAuto(P()), false);
  const s = NX.stats([a, mk(), P()]); assert.deepEqual([s.box, s.wait], [[1, 0, 0], 2]);
});
T('saved and loaded again: same signs, same progress', () => {
  const a = P(); NX.start(a, C(a)); NX.pick(a, 0, C(a)); go(a, 'q.fish'); const b = P({ nx: JSON.parse(JSON.stringify(a.nx)) });
  assert.deepEqual(NX.view(b, 'd1'), NX.view(a, 'd1')); assert.equal(go(b, 'q.fish').done, 1);
});
T('🌱 the life picked at the start: its goals one by one, all of them pay the same, then the three signs', () => {
  const OB = require('./onboard');
  for (const [k, ids] of Object.entries(OB.WAYS)) {
    if (!ids) continue; const a = P({ energy: 100, money: 1050 }), c = o => ({ ...C(a), ...o }); let lc = 0, n = 0;
    assert.equal(NX.way(a, c(), ids, OB.WAY_PAY), ids[0], k); assert.equal(NX.way(a, c(), ids, 1), '', 'once');
    for (const id of ids) {
      const v = NX.view(a, 'd1'); assert.equal(v.g, id); assert.equal(v.w, 1); assert.equal(v.o.length, 1, 'one goal, nothing to choose'); assert.equal(NX.pick(a, 0, c()), id);
      if (id === 'job') a.career = 'police';
      const r = NX.ev(a, NX.GOALS[id].ev, 9, c, 'd1'); lc += r.pay; n++; assert.equal(r.fin, n === ids.length ? 1 : 0); assert.equal(r.go, ids[n] || '');
    }
    assert.equal(lc, OB.WAY_PAY, k); const v = NX.view(a, 'd1'); assert.equal(v.w, 0); assert.equal(v.g, ''); assert.ok(v.o.length >= 2, 'the signs'); assert.equal(NX.auto(a, false), true); assert.equal(a.nx.b, ids.length);
  }
});
T('🌱 a step that cannot be done is passed over; "something else" goes straight to the signs and pays nothing more', () => {
  const a = P({ nb: {} }); assert.equal(NX.way(a, C(a), ['egg', 'chat'], 650), 'chat');
  const b = P(); NX.way(b, C(b), ['chat', 'story'], 650); assert.equal(NX.free(b, C(b)), true); assert.equal(NX.free(b, C(b)), false); assert.equal(b.nx.g, ''); assert.ok(b.nx.o.filter(Boolean).length >= 2);
  assert.equal(NX.ev(b, 'folktalk', 1, () => C(b), 'd1')?.pay ?? 50, 50, 'the usual pay');
  const s = P({ nx: undefined }); NX.way(s, C(s), ['chat', 'story'], 650); s.nx = JSON.parse(JSON.stringify(s.nx)); assert.equal(NX.ev(s, 'folktalk', 1, () => C(s), 'd1').go, 'story', 'kept over a restart');
});
console.log(`ok   nextgoal: ${n} checks`);
