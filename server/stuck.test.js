'use strict';
// node server/stuck.test.js — 🧭 public/stuck.js against recorded walks (no browser), what the server keeps of it, and the cards of firststeps.js that were overtaken
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const C = vm.createContext({ Math, Object }); vm.runInContext(read('stuck.js') + ';this.stkNew = stkNew; this.stkStep = stkStep; this.STK = STK;', C);
// a walk: f(second) → what the phone sees; → [[second, reason], …]
const play = (secs, f) => { const s = C.stkNew(), out = []; for (let i = 0; i < secs * 4; i++) { const t = i / 4, r = C.stkStep(s, { g: 'pier', calm: true, dt: .25, x: 0, y: 0, left: 30, here: false, tap: 0, shut: 0, ...f(t, i) }); if (r) out.push([t, r]); } return out; };
const T = (n, f) => { f(); console.log('ok   ' + n); };

T('walks straight there: never a word', () => assert.deepEqual(play(20, t => ({ x: t * 2, left: 40 - t * 2 })), []));
T('walks the wrong way: helped after 12 s, again 30 s later at the earliest, twice at most', () => {
  const r = play(200, t => ({ x: t * 2, left: 30 + t * 2 })); assert.equal(r.length, 2); assert.equal(r[0][1], 'away'); assert.ok(r[0][0] >= 11 && r[0][0] <= 14, r[0][0]); assert.ok(r[1][0] - r[0][0] >= 30);
});
T('runs in circles (new ground, never nearer): noticed too', () => assert.equal(play(20, t => ({ x: Math.sin(t) * 6, y: Math.cos(t) * 6, left: 30 + Math.sin(t) * 3 }))[0]?.[1], 'away'));
T('shut the arrow to look around: left alone for 45 s', () => { const r = play(60, t => ({ x: t * 2, left: 30 + t * 2, shut: t === 1 ? 1 : 0 })); assert.ok(r[0][0] >= 44, String(r[0])); });
T('presses the big button where it does nothing: third press', () => { const r = play(10, (t, i) => ({ tap: [4, 8, 12].includes(i) ? 1 : 0 })); assert.deepEqual(r, [[3, 'tap']]); });
T('the same presses at the right place are play, not being lost', () => assert.deepEqual(play(10, (t, i) => ({ here: true, left: 1, tap: i % 4 ? 0 : 1 })), []));
T('gave up without a step or a press: one quiet offer after 75 s', () => { const r = play(76, () => ({})); assert.equal(r.length, 1); assert.equal(r[0][1], 'long'); });
T('reading, talking, being led: the clock stands', () => assert.deepEqual(play(300, t => ({ x: t, left: 30 + t, calm: false })), []));
T('led half the way, then lost: counted from there', () => { const r = play(40, t => t < 20 ? { calm: false, x: t, left: 40 - t } : { x: t, left: t }); assert.ok(r[0][0] >= 31, String(r[0])); });
T('a goal done = a clean start', () => { const r = play(24, t => ({ g: t < 11 ? 'pier' : 'sell', x: t * 2, left: 30 + t * 2 })); assert.ok(r.length === 1 && r[0][0] >= 22, JSON.stringify(r)); });
T('said no thanks: quiet for this goal', () => { const s = C.stkNew(); let n = 0; for (let i = 0; i < 800; i++) { if (i === 1) s.hush = 1; if (C.stkStep(s, { g: 'pier', calm: true, dt: .25, x: i, y: 0, left: 30 + i })) n++; } assert.equal(n, 0); });

// 🗣️ a card in the line whose goal was done meanwhile is never shown, and one on screen goes
T('a card overtaken by the player is dropped (popstage.js)', () => {
  const src = read('popstage.js'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a))); let now = 0, blocked = false, goal = 'pier'; const shown = [], el = k => ({ className: k, textContent: k, remove() { shown.push('-' + k); } });
  const X = vm.createContext({ performance: { now: () => now }, STG: { q: [], cur: null, until: 0 }, stgBlocked: () => blocked, gainSay() {}, lowWait: () => false, popHit: () => false, popSelf: () => null, popRects: () => [], POP_HUD: '', popMoved() {}, bindSpr() {}, setTimeout() {}, stgPut: () => ({ q: 3 }), document: { body: { classList: { remove() {} }, appendChild(e) { shown.push(e.className); } } } });
  vm.runInContext(cut('function stage(', 'function stgPut(') + cut('function stgTick(', 'const reqWay') + ';this.stage = stage; this.stgTick = stgTick;', X);
  blocked = true; X.stage(el('a'), 4000, { ok: () => goal === 'pier' }); X.stage(el('b'), 4000, { ok: () => goal !== 'sell' }); goal = 'fish'; blocked = false; X.stgTick(); assert.deepEqual(shown, ['b']);
  goal = 'sell'; X.stgTick(); assert.deepEqual(shown, ['b', '-b']);
});

// 📊 the server's side
const N = require('./newbie'), D = 86400e3, t0 = 40 * D, day = t => Math.floor(t / D);
T('server: only known goals and reasons, each once, nothing for older accounts', () => {
  const a = { nb: N.start(t0) }; assert.equal(N.stuckAt(a, 'pier', 'away'), true); assert.equal(N.stuckAt(a, 'pier', 'away'), false); assert.equal(N.stuckAt(a, '__proto__', 'away'), false); assert.equal(N.stuckAt(a, 'pier', { x: 1 }), false);
  assert.deepEqual(a.nb.sk, ['pier:away']); assert.equal(N.stuckAt({ nb: { p: [] } }, 'pier', 'away'), false); assert.equal(N.view(a, 1, 1).sk, undefined);
});
T('server: where they were lost, and where they stopped', () => {
  const P = (ob, nx, sk, seen) => ({ nb: { ...N.start(t0), sk }, ob: { v: 2, s: 0, ...ob }, nx, seen });
  const V = N.stuckView([P({ s: 1 }, null, ['pier:away', 'fish:long'], [40]), P({ done: 1 }, { w: ['work1'], g: 'job' }, null, [40]), P({ s: 2 }, null, ['sell:tap'], [40, 42]), P({ done: 1 }, { g: '' }, null, [40])], t0 + 2 * D, day), R = Object.fromEntries(V.rows);
  assert.equal(V.n, 4); assert.equal(V.left, 2); assert.equal(R.fish.left, 1); assert.equal(R.job.left, 1); assert.equal(R.sell.left, 0); assert.equal(R.pier.lost, 1); assert.equal(R.sell.tap, 1);
});
