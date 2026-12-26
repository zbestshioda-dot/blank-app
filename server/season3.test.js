'use strict';
// node server/season3.test.js — season 3 story rules
const assert = require('node:assert/strict');
const S = require('./season3');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const walk = (s, day, picks = {}) => { let fin = null; while (!fin) { const st = S.step(s); if (st.k === 'choice') S.pick(s, picks[st.id] || st.opts[0].id); fin = S.advance(s, day); } return fin; };

T('fresh save is sane, bad save is fixed', () => {
  assert.deepEqual(S.norm(null), S.fresh());
  const s = S.norm({ ch: 2, f: 'x', dead: null }); assert.equal(s.ch, 2); assert.deepEqual(s.f, {}); assert.deepEqual(s.dead, {});
});
T('every step has a kind and a label; choices have options; minigames have both results', () => {
  for (const c of S.CH) for (const st of c.steps) {
    assert.ok(['scene', 'go', 'choice', 'quiz', 'mg', 'stat'].includes(st.k), c.t); assert.ok(st.label, c.t);
    if (st.k === 'choice') assert.ok(st.id && st.opts.length, c.t);
    if (st.k === 'mg') assert.ok(st.mg && st.win && st.lose, c.t);
  }
});
T('a chapter ends after its last step and the next one waits for tomorrow', () => {
  const s = S.fresh();
  const c = walk(s, 100); assert.equal(c.ch, 19); assert.equal(s.ch, 1); assert.equal(s.cday, 100);
  assert.equal(S.locked(s, 100), true); assert.equal(S.locked(s, 101), false);
});
T('the first chapter is never day-locked', () => assert.equal(S.locked(S.fresh(), 0), false));
T('choices set flags; `if` steps follow them', () => {
  const i = S.CH.findIndex(c => c.ch === 20), s = S.fresh(); s.ch = i;
  walk(s, 5, { late: 'sleep' }); assert.equal(s.f.late, 1);
  assert.equal(S.step(s).label, 'ไปสะพานปลา (สายไปแล้ว)');
  const s2 = S.fresh(); s2.ch = i; walk(s2, 5); assert.ok(!s2.f.late); assert.equal(S.step(s2).label, 'ไปสะพานปลาตามนัด');
});
T('pick only works on a choice step and a real option', () => {
  const s = S.fresh(); assert.equal(S.pick(s, 'tell'), null);
  s.st = S.CH[0].steps.findIndex(x => x.k === 'choice'); assert.equal(S.pick(s, 'nope'), null); assert.ok(S.pick(s, 'tell')); assert.equal(s.f.told, 1);
});
T('the death scene records the day; the last letter comes 7 days later, once', () => {
  const s = S.fresh(); s.ch = S.CH.findIndex(c => c.ch === 21);
  walk(s, 50); assert.equal(s.dead.dam, 50);
  assert.equal(S.letterReady(s, 'dam', 56), false); assert.equal(S.letterReady(s, 'dam', 57), true);
  s.lt.dam = 1; assert.equal(S.letterReady(s, 'dam', 80), false);
});
T('the fire: one of the two, never both; later chapters follow what was chosen', () => {
  const i = S.CH.findIndex(c => c.ch === 25), run = pick => { const s = S.fresh(); s.ch = i; walk(s, 9, { save: pick }); return s; }, a = run('mp'), b = run('sj');
  assert.deepEqual([a.dead, b.dead], [{ somjai: 9 }, { mprang: 9 }]);
  const st = S.CH[i].steps.find(x => x.sec); assert.ok(st.opts.some(o => o.id === st.auto), 'time runs out = a real answer');
  for (const s of [a, b]) for (const e of ['tell', 'alone']) {   // nobody who has gone speaks again in chapters 26 and 27
    const z = structuredClone(s), who = Object.keys(z.dead)[0], said = []; while (S.CH[z.ch] && S.CH[z.ch].ch < 28) { const q = S.step(z); if (q.k === 'choice') S.pick(z, (q.opts.find(o => o.id === e) || q.opts[0]).id); said.push(...q.lines, ...(q.win || []), ...(q.lose || [])); S.advance(z, 10); }
    assert.ok(said.length > 30 && !said.some(l => l.startsWith('@' + who) || l.startsWith('@dam')), `${who} speaks after the fire`);
  }
  assert.ok(S.ok('a&!b', { a: 1 }) && !S.ok('a&!b', { a: 1, b: 1 }) && !S.ok('a&b', { a: 1 }));
});
T('stars are 0–3 whole numbers', () => { assert.equal(S.stars(9), 3); assert.equal(S.stars(-1), 0); assert.equal(S.stars('x'), 0); assert.equal(S.stars(2.7), 2); });
T('whoever died is gone from the town, except for the one who loves them', () => {
  const a = { s3: { dead: { dam: 5 } }, folk: { dam: { p: 9 }, may: { p: 1 } } };
  assert.deepEqual([S.gone(a, 'dam'), S.gone(a, 'may'), S.gone({}, 'dam')], [true, false, false]); assert.deepEqual(S.goneList(a), ['dam']); assert.deepEqual(S.goneList({}), []); assert.deepEqual(Object.keys(S.alive(a)), ['may']);
  assert(!S.gone({ ...a, npcLove: { id: 'dam' } }, 'dam')); assert(!S.gone({ ...a, fam: { id: 'dam' } }, 'dam'));
});
