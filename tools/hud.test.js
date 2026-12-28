'use strict';
// node tools/hud.test.js — which HUD buttons a v2 newcomer sees (reads NB_HUD + hudVisible straight out of public/game.js)
const assert = require('node:assert/strict');
const src = require('./client_src.js').src();
const i = src.indexOf('// ---- NB_HUD start'), j = src.indexOf('// ---- NB_HUD end');
if (i < 0 || j < 0) { console.log('FAIL NB_HUD block not found'); process.exit(1); }
const { NB_HUD, hudVisible } = new Function(src.slice(i, j) + '; return { NB_HUD, hudVisible };')();
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };

T('start: run hidden, act-only buttons are not in the table', () => {
  assert.equal(hudVisible('runBtn', [], false), false);
  assert.equal(NB_HUD.actBtn, undefined);
  assert.equal(hudVisible('actBtn', [], false), true);
});
T('run appears once the rod step is done', () => {
  assert.equal(hudVisible('runBtn', [1], false), true);
});
T('emoji only after the path', () => {
  assert.equal(hudVisible('emoBtn', [1, 3, 1, 1, 1, 1], false), false);
  assert.equal(hudVisible('emoBtn', [1], true), true);
});
T('the current step shows its button (chat when it is step 4)', () => {
  assert.equal(hudVisible('cbOpen', [1, 3, 1], false), true);
  assert.equal(hudVisible('cbOpen', [1, 3], false), false);
});
T("'end' buttons only after the path", () => {
  assert.equal(hudVisible('ev7Btn', [1, 3, 1, 1, 1, 1], false), false);
  assert.equal(hudVisible('ev7Btn', [1, 3, 1, 1, 1, 1], true), true);
});

T('phone and farm badges retain other notifications after reading chat', () => {
  const me = {}, dots = {}, storage = new Map();
  const $ = id => ({ classList: { toggle: (key, on) => { dots[id] = on; } } });
  const { paintPhoneBadge, chatSeen } = new Function('me', '$', 'localStorage', `
    const job = k => me.career === k, achTodo = () => me.ach || [], tbOwed = () => me.tour || [];
    const chatKey = () => 'story', chatCliff = () => false;
    ${src.slice(src.indexOf('const chatNew ='), src.indexOf('function msHud()'))}
    ${src.slice(src.indexOf('function paintPhoneBadge()'), src.indexOf('function paintHud()'))}
    return { paintPhoneBadge, chatSeen };
  `)(me, $, { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) });
  const check = on => assert.deepEqual(dots, { '#phoneBtn': on, '#fmPI': on });
  paintPhoneBadge(); check(true);
  chatSeen(); check(false);
  for (const pending of [{ mailN: 1 }, { bills: [1] }, { ach: [1] }, { tour: [1] },
    { career: 'rider', jobs: [{ state: 'open' }] }]) {
    storage.clear();
    Object.assign(me, pending);
    chatSeen(); check(true);
    for (const k of Object.keys(pending)) delete me[k];
    paintPhoneBadge(); check(false);
  }
  me.jobs = [{ state: 'open' }];
  paintPhoneBadge(); check(false);
  me.career = 'rider'; me.jobs[0].state = 'done';
  paintPhoneBadge(); check(false);
});

T('the eye preserves hidden groups, including after a reload', () => {
  const saved = new Map();
  const storage = { getItem: k => saved.get(k), setItem: (k,v) => saved.set(k,v), removeItem: k => saved.delete(k) };
  const classes = () => {
    const values = new Set();
    return { contains: k => values.has(k), toggle: (k,on) => on ? values.add(k) : values.delete(k) };
  };
  const load = () => {
    const eye = { classList: classes() }, body = { classList: classes() };
    const start = src.indexOf("{ const e = document.getElementById('eyeBtn'); makeDrag");
    const settings = src.slice(src.indexOf('const HV_KEYS ='), src.indexOf('const TS_STEPS', src.indexOf('const HV_KEYS =')));
    const controls = src.slice(start, src.indexOf('const dtTxt =', start));
    const api = new Function('document', 'localStorage', 'makeDrag', 'toast',
      settings + '\n' + controls + '\nreturn { hvSet, hvReset };')({ body, getElementById: () => eye }, storage, () => {}, () => {});
    return { ...api, eye, body: body.classList };
  };
  let page = load();
  const groups = ['status','quests','map','chat','ticker','buttons'];
  for (const k of groups) page.hvSet(k);
  page.eye.onclick();
  assert(page.body.contains('noHud') && page.body.contains('photo'));
  page.eye.onclick();
  assert(!page.body.contains('noHud') && !page.body.contains('photo'));
  for (const k of groups) assert(page.body.contains('hvOff-' + k));
  page = load();
  for (const k of groups) assert(page.body.contains('hvOff-' + k));
  page.hvReset();
  for (const k of groups) assert(!page.body.contains('hvOff-' + k));
});
