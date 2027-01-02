'use strict';
// 🎣 a newcomer's first fish teaches the bar (public/fishing.js): doing nothing does not catch it at once, the meter never runs empty, holding wins, and nobody is stuck for good
const A = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm'), FF = require('./fishfight');
const src = fs.readFileSync(path.join(__dirname, '../public/fishing.js'), 'utf8'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
function play(easy, hold) {   // hold(FG) = is the button down? -> [won, seconds, lowest meter]
  let t = 0, end = null; const c = { performance: { now: () => t }, me: { cast: {} }, navigator: {}, FX: { play() { }, ring() { }, burst() { } }, PFX: { at() { } }, P: new Map(), myId: 1, bobber: null, doAct: (_, a) => { end = a; }, Math };
  Object.assign(c, { juHit() {}, juStop: () => 0 }); vm.createContext(c); vm.runInContext(cut('const FB =', 'function strike') + cut('function fightStart', "// 🎨 the bar's art") + ';globalThis.go = { start: fightStart, step: stepFight, fg: () => FG, hold: v => { reelHold = v; } }', c);
  c.go.start({ ...FF.fight({ bar: .25 }, 1, 3, 50, easy, 7), guide: easy, easy }); let low = 1;
  while (!end && t < 60000) { c.go.hold(hold(c.go.fg())); t += 16; c.go.step(.016); const f = c.go.fg(); if (f) low = Math.min(low, f.prog); }
  return [end === 'land', t / 1000, low];
}
const idle = play(true, () => false); A(idle[0], 'never lost'); A(idle[1] > 12 && idle[1] < 22, 'an idle hand: shown for a while, then it comes by itself: ' + idle[1]); A(idle[2] >= .119);
const good = play(true, f => f.need === 1); A(good[0]); A(good[1] < 9, 'doing what the card says catches it soon: ' + good[1]);
const old = play(false, () => false); A.equal(old[0], false, 'everybody else can still lose a fish');
console.log('ok   the first fish teaches the bar', idle[1].toFixed(1), good[1].toFixed(1));
