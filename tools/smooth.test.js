'use strict';
// node tools/smooth.test.js — 🍃 public/smooth.js: one tap lighter, one tap back; a slow computer saves by itself, never against the player's choice; the sign of a slow line
const A = require('node:assert/strict'), fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../public/smooth.js'), 'utf8');
function page(store = {}, o = {}) {
  const c = { now: 30e3, ticks: [], toasts: [], localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } }, document: { hidden: false, getElementById: () => null, querySelector: () => null, createElement: () => ({ addEventListener() { }, remove() { } }), body: { append: e => { c.hint = e; } } },
    performance: { now: () => c.now }, setInterval: f => c.ticks.push(f), setTimeout() { }, toast: t => c.toasts.push(t), resize() { }, refreshPanel() { }, FN: {}, $: () => c.cb, cb: { innerHTML: '5' }, location: { reload() { c.re = 1; } }, Date, Math };
  vm.createContext(c); vm.runInContext(`let ECO = ${!!o.touch}, ECO_SET = ${!!o.set}, TOUCH_UI = ${!!o.touch}, FX_LOW = false, DPR_LOW = false, AUTO30 = false, SMX = false, FPS_CAP = 0, HALF_ATLAS = ${o.half ?? true}, panel = null, LD = { on: false }, G = {}, me = {}, restartAt = 0, lastMsgT = Date.now(), ws = { readyState: 1 }, LG = { ask: 0, rtt: 50, wn: 0, ws: 0 };\n` + src, c);
  c.run = s => vm.runInContext(s, c); return c;
}
{ const st = { lt_creds: 'x' }, c = page(st, { touch: 1 }); c.FN.smooth(); A(c.run('smOn()')); A.deepEqual(Object.keys(st).sort(), ['lt_auto30', 'lt_creds', 'lt_eco', 'lt_fxlow', 'lt_smx']); A(c.run('smCrowd({crowd:1,id:-501}) && !smCrowd({crowd:1,id:-502}) && !smCrowd({id:7})'));
  c.FN.smooth(); A(!c.run('smOn()') && c.run('ECO')); A.deepEqual(Object.keys(st), ['lt_creds'], 'nothing else of the player is touched'); A(!c.run('smCrowd({crowd:1,id:-501})')); }
{ const c = page({}, { half: false }); c.FN.smooth(); A(c.re, 'the big pictures go with a new page'); }
const walk = (c, dt, s) => { for (let t = 0; t < s; t += dt) c.run(`pcWatch(${dt}, false)`); };
{ const st = {}, c = page(st); walk(c, .016, 20); A(!c.run('ECO')); walk(c, .05, 18); A(c.run('ECO')); A.equal(st.lt_ecoauto, '1'); A(!('lt_eco' in st)); A.equal(c.toasts.length, 1); }
{ const c = page({ lt_eco: '0' }, { set: 1 }); walk(c, .08, 60); A(!c.run('ECO'), 'turned off by the player: stays off'); }
{ const c = page(), T = n => { for (let i = 0; i < n; i++) c.ticks[0](); }; T(3); A.equal(c.run('smTxt'), ''); c.run('lastMsgT -= 9000'); T(1); A.equal(c.run('smTxt'), '', 'one second is nothing'); T(2); A.match(c.cb.innerHTML, /สัญญาณช้า/); c.run('lastMsgT = Date.now()'); T(5); A.equal(c.run('smTxt'), ''); c.run('ws.readyState = 3'); T(2); A.match(c.run('smTxt'), /เน็ตหลุด/); }
{ const st = {}, c = page(st); c.now = 160e3; c.run('LG.wn = 900; LG.ws = 50000'); c.ticks[0](); A(c.hint, 'slow: the button'); c.hint = null; c.now = 200e3; c.run('LG.wn = 900; LG.ws = 50000'); c.ticks[0](); A(!c.hint, 'once a day'); }
console.log('ok   smooth: button and back, slow computers, slow line, once a day');
