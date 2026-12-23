'use strict';
// a work step's mini-game comes up by itself after a moment of standing still, once per step: `node tools/miniauto.test.js`
// (players lost a star for a game they never saw: it waited for the ⚡ button, and later for any question card in the corner to be answered)
const assert = require('assert'), src = require('./client_src').src(), cut = (a, b) => { const i = src.indexOf(a); assert(i >= 0, a); return src.slice(i, src.indexOf(b, i) + b.length); };
const auto = cut('const MGA = {', '\n}\n'), busy = cut('const obBusy = ', '\n');
const run = o => {
  const W = { t: 0, on: new Set(o.on || []), sent: 0, x: 5, me: { mis: { t0: 1, i: 0, kind: o.kind || '', cur: { k: o.k || 'work' } } }, panel: o.panel || null };
  const $ = q => { if (/#mapView|#tut$/.test(q)) return { classList: { contains: () => true } }; return q.split(',').map(s => s.trim()).some(s => W.on.has(s)) ? {} : null; };
  const step = new Function('W', '$', `const P = new Map([[1, { get x() { return W.x; }, y: 5 }]]), myId = 1, performance = { now: () => W.t }, document = { hidden: false, activeElement: null }, near = { type: 'misboost' }, FG = null, placing = null, picking = null, msQ = null, dlgQ = null, obWalking = () => false, send = () => W.sent++; let me = W.me, panel = W.panel; ${busy}; ${auto}; return miniAuto;`)(W, $);
  for (let i = 0; i < 20; i++) { W.t += 250; if (o.walk) W.x += .5; step(); } return { sent: W.sent, step, W };
};
assert.strictEqual(run({}).sent, 1, 'standing still: comes up once');
assert.strictEqual(run({ on: ['#reqs .req'] }).sent, 1, 'a question card waiting in the corner does not hold it back');
for (const o of [{ walk: 1 }, { panel: { kind: 'bag' } }, { on: ['.catchPop'] }, { on: ['#miniG'] }, { k: 'go' }, { kind: 'icu' }]) assert.strictEqual(run(o).sent, 0, JSON.stringify(o));
{ const r = run({}); r.W.me.mis.i = 1; for (let i = 0; i < 8; i++) { r.W.t += 250; r.step(); } assert.strictEqual(r.W.sent, 2, 'the next work step has its own'); }
console.log('ok   mini-game of a work step: comes up by itself, once a step, never while walking or with a window open');
