'use strict';
// node server/tguide.test.js — 📘 town guide rules
const assert = require('node:assert/strict');
const TG = require('./tguide');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };

T('starts only after the starter path, once', () => {
  assert.equal(TG.start({}, 1), false);
  assert.equal(TG.start({ nb: { p: [] } }, 1), false);
  const a = { nb: { done: 5 } };
  assert.equal(TG.start(a, 9), true); assert.deepEqual(a.tg, { c: 0, s: {}, t0: 9 });
  assert.equal(TG.start(a, 10), false);
});
T('a key ticks a step of the current chapter only', () => {
  const a = { tg: { c: 0, s: {} } };
  assert.equal(TG.step(a, 'wpray.pray', 1, 1), null);   // temple is a later chapter
  const r = TG.step(a, 'job', 1, 1);
  assert.equal(r.got[0].id, 'job'); assert.equal(r.fin, null); assert.equal(a.tg.s.job, 1);
  assert.equal(TG.step(a, 'job', 1, 1), null);           // no double count
});
T('dotted keys match their prefix, not other words', () => {
  assert.equal(TG.hit({ did: ['hbed'] }, 'hbed.sleep'), true);
  assert.equal(TG.hit({ did: ['hbed'] }, 'hbedx'), false);
  assert.equal(TG.hit({ did: ['idea.post'] }, 'idea.like'), false);
});
T('a state check ticks without a key; finishing moves to the next chapter', () => {
  const a = { tg: { c: 0, s: { job: 1 } }, bank: 50 };
  const r = TG.step(a, '', 1, 1);
  assert.equal(r.fin.id, 'work'); assert.equal(a.tg.c, 1); assert.deepEqual(a.tg.s, {});
});
T('a level-locked chapter waits', () => {
  const i = TG.CH.findIndex(c => c.lv); const a = { tg: { c: i, s: {} } };
  assert.equal(TG.step(a, 'req', 1, 1), null);
  assert.ok(TG.step(a, 'req', TG.CH[i].lv, 1));
});
T('the last chapter ends the guide', () => {
  const L = TG.CH.length - 1, ch = TG.CH[L], s = {}; ch.steps.slice(1).forEach(st => { s[st.id] = 1; });
  const a = { tg: { c: L, s } };
  const r = TG.step(a, ch.steps[0].did[0], 99, 7);
  assert.equal(r.all, true); assert.equal(a.tg.done, 7); assert.equal(TG.step(a, 'job', 99, 8), null);
});
T('skip ends it; view and pub carry no functions', () => {
  const a = { tg: { c: 2, s: {} } };
  assert.equal(TG.skip(a, 3), true); assert.equal(a.tg.done, 3); assert.equal(TG.skip(a, 4), false);
  assert.deepEqual(TG.view(a), { c: 2, s: {}, done: 3 });
  assert.ok(!JSON.stringify(TG.pub()).includes('=>'));
  assert.equal(TG.pub().ch.length, TG.CH.length);
});
T('every step can be ticked (a key or a check)', () => {
  for (const ch of TG.CH) for (const st of ch.steps) assert.ok((st.did && st.did.length) || st.chk, ch.id + '.' + st.id);
});
T('school step ticks for players who already graduated', () => {
  const a = { tg: { c: TG.CH.findIndex(c => c.id === 'pro'), s: {}, t0: 1 }, licenses: ['degree'] };
  const r = TG.step(a, 'q.work', 10, 2); assert.ok(r && r.got.some(s => s.id === 'school'));
});
T('love step ticks for players who already have a partner or are married', () => {
  const c = TG.CH.findIndex(c => c.id === 'pro');
  for (const x of [{ npcLove: { id: 'nuan' } }, { spouse: { login: 'b' } }]) { const a = { tg: { c, s: {}, t0: 1 }, ...x }; assert.ok(TG.step(a, 'q.work', 10, 2).got.some(s => s.id === 'love')); }
});
