'use strict';
// 🎡 the plain wheel on the screen: it stops on the field the server chose, and the window says what the next spin costs
const A = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm'), W = require('../server/wheel'), src = fs.readFileSync(path.join(__dirname, '../public/gwheel.js'), 'utf8');
let raf = null, clock = 0, sent = [], toasts = [], drawn = 0; const dial = { style: {}, parentElement: { querySelector: () => ({}) } };
const c = vm.createContext({ FN: {}, ECO: false, GC: { wt: W.TABLE, m: null }, me: { money: 9000, gcf: 1, inv: {} }, GC_CAP: [['', '#1'], ['', '#2'], ['', '#3'], ['', '#4']], panel: { kind: 'gacha', gk: 'w' }, G: {}, FX: { play() { } }, money: n => n + ' LC', gcPic: k => `<i>${k}</i>`, gcText: x => x.k + x.n, B: t => t,
  send: m => sent.push(m), toast: t => toasts.push(t), refreshPanel: () => drawn++, performance: { now: () => clock }, requestAnimationFrame: f => { raf = f; return 1; }, cancelAnimationFrame: () => { raf = null; }, setTimeout: () => 0, clearTimeout() { }, document: { querySelector: s => s.endsWith('.gwD') ? dial : null }, fkRow: (a, b) => b, gcOn: () => true, nbQuiet: () => false });
vm.runInContext(src + ';this.X={GW,gwWay,wheelPanel,gwTurn,gwRow}', c); const { GW, gwWay, wheelPanel, gwTurn, gwRow } = c.X;
// every field, many times over: where the wheel stands still, the pointer is inside that field, and it never turns backwards
for (let k = 0; k < 400; k++) {
  const i = k % 8, b = W.state({ f: 1, d: 'd' }, 'd'), was = GW.ang; gwTurn({ spin: { i, got: [W.PRIZES[i]] }, g: { b } }); const t0 = clock; let last = was;
  while (GW.busy) { clock += 400; const f = raf; f(clock); const a = +/-?[\d.]+/.exec(dial.style.transform)?.[0]; if (GW.busy) { A(a >= last - 1e-6, 'backwards'); last = a; } A(clock - t0 < 9000); }
  const off = ((GW.ang + i * 45 + 180) % 360 + 360) % 360 - 180; A(Math.abs(off) <= 15.001, `field ${i}: ${off}`); A(last - was > 1000);
}
A.equal(drawn, 400); A.equal(c.me.gcf, 0, 'the free spin is used at once');
// what the button says: free, the price, tomorrow
const b = W.state(null, 'd'); c.GC.m = { g: { b } }; A.equal(gwWay(b, 1), 0); A.equal(gwWay(b, 0), 0); b.f = 1; A.equal(gwWay(b, 0), W.COST); b.n = W.MAX; A.equal(gwWay(b, 0), -1); A.equal(gwWay(b, 1), 0, 'a new day while the window is open');
A(/พรุ่งนี้/.test(wheelPanel({}))); b.n = 3; GW.got = null; const h = wheelPanel({}); A(h.includes('<small>2,000</small>') && h.includes('อีก <b>7</b>')); for (const p of W.PRIZES) A(h.includes(p.w / 10 + '%'));
c.FN.gwSpin(); A.equal(sent.length, 1); c.FN.gwSpin(); A.equal(sent.length, 1, 'no double tap');
c.me.gcf = 1; A(gwRow()); c.me.gcf = 0; A.equal(gwRow(), '');
// a window closed meanwhile: the prize is told in words
c.panel = null; gwTurn({ spin: { i: 2, got: [W.PRIZES[2]] }, g: { b } }); clock += 1e4; raf(clock); A.equal(toasts.length, 1);
console.log('ok   plain wheel: stops on the chosen field (400 spins), price on the button, no double spin');
