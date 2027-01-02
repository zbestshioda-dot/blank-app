'use strict';
// node server/juice.test.js — 💥 public/juice.js: the jolt is small, dies away, never adds up, can be switched off; the held blink of the fishing bar catches nothing up
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
let now = 1000; const still = { matches: false }, C = vm.createContext({ Math, matchMedia: () => still, FX: { opts: { shake: true } }, panel: null, performance: { now: () => now } });
vm.runInContext(read('juice.js') + ';this.JU = JU; this.juHit = juHit; this.juShake = juShake; this.juStop = juStop;', C);
const peak = (ms = 900) => { let m = 0; for (let t = now; t < now + ms; t += 8) { const s = C.juShake(t); m = Math.max(m, Math.abs(s.x), Math.abs(s.y)); assert.ok(Number.isInteger(s.x) && Number.isInteger(s.y)); } return m; };
const T = (n, f) => { C.JU.tr = 0; C.panel = null; C.FX.opts.shake = true; still.matches = false; now += 5000; f(); console.log('ok   ' + n); };
T('still when nothing happens', () => assert.equal(peak(), 0));
T('stronger for a bigger thing, a few pixels at most', () => { C.juHit(.4); const a = peak(); C.JU.tr = 0; C.juHit(.75); const b = peak(); assert.ok(a >= 1 && b > a && b <= 5, a + ' ' + b); });
T('gone within half a second', () => { C.juHit(1); now += 420; assert.equal(peak(), 0); });
T('ten at once are not ten times as strong', () => { for (let i = 0; i < 10; i++) C.juHit(.7); assert.ok(C.JU.tr <= C.JU.max); assert.ok(peak() <= 5); });
T('off: the switch, the phone\'s own setting, an open window', () => {
  C.juHit(.7); C.panel = {}; assert.equal(peak(), 0); C.panel = null; still.matches = true; assert.equal(peak(), 0); assert.equal(C.juStop(90), 0); still.matches = false; C.FX.opts.shake = false; assert.equal(peak(), 0); assert.equal(C.juStop(90), 0);
});
T('the fishing bar: held, then on at its own speed (no burst after it)', () => {
  const src = read('fishing.js'), fn = src.slice(src.indexOf('function stepFight('), src.indexOf("// 🎨 the bar's art")), hold = now + 90;
  const X = vm.createContext({ Math, performance: { now: () => now }, me: { cast: {} }, reelHold: false, FB: { vmax: 1, up: 1, down: 1, bounce: .2 }, FX: { play() {} }, navigator: {}, fightEnd() {}, TOUCH_UI: false, clamp: (v, a, b) => Math.max(a, Math.min(b, v)) });
  vm.runInContext(fn + ';this.step = d => stepFight(d); this.set = g => FG = g; var FG;', X); const g = { hold, bar: .3, bv: 0, by: .5, prog: .3, fill: .22, drain: .16, rnd: () => .5, t0: now, fy: .4, ft: .4, fs: .3, fn: 0, ten: .4, dist: .7, lastTick: 0, str0: .1, pow: .1, sway: 0 };
  X.set(g); const was = g.by; for (let i = 0; i < 5; i++) { now += 16; X.step(.016); } assert.equal(g.by, was); assert.equal(g.prog, .3); assert.equal(g.t0, hold - 90 + 80);
  now = hold + 1; X.step(.5); assert.ok(was - g.by <= .05 * .05 + 1e-9, String(was - g.by));
});
