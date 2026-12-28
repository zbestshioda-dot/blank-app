'use strict';
// ☂️🔍 node tools/rainzoom.test.js: the umbrella stays open while a garden tool is in the hands; the page cannot be zoomed by accident; two different cuts of an outfit only where they exist
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = f => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
// ☂️ leaning on the shoulder: no raised arm, the shaft beside the head on every side
const c = vm.createContext({ performance: { now: () => 1 }, Math }); vm.runInContext(src('handheld.js') + ';this.hold = hhHold;', c);
for (const v of ['front', 'back', 'side']) { const o = c.hold({ rx: 1, ry: 1 }, true, false, v, false, false, 10, true); assert(o.umb && o.lean && Math.abs(o.ux) < .2, v); assert(!c.hold({ rx: 1, ry: 1 }, true, false, v, false, false, 10).lean); }
assert(/o\.sit \|\| o\.lean/.test(src('handheld.js')), 'the arms stay on the tool');
const umb = src('drawplayer.js').match(/const umb = [^?]*/)[0]; assert(!/work/.test(umb), 'a tool in the hand never folds the umbrella');
// 🔍 uifit.js with a page zoomed to 2.5: no keyboard is imagined, a pinch is let through; at normal size it is stopped
const run = scale => { const on = {}, cls = new Set(), st = {}, root = { dataset: {}, style: { setProperty: (k, v) => { st[k] = v; } }, classList: { toggle: (k, v) => { v ? cls.add(k) : cls.delete(k); }, contains: k => cls.has(k) } };
  const w = { innerWidth: 820, innerHeight: 1100, visualViewport: { scale, width: 820 / scale, height: 1100 / scale, offsetTop: 300, addEventListener: () => { } }, document: { documentElement: root, activeElement: null, addEventListener: (k, f, o) => { on[k] = [f, o]; } }, localStorage: { getItem: () => null }, matchMedia: () => ({ matches: false, addEventListener() { } }), requestAnimationFrame: f => f(), addEventListener() { }, dispatchEvent() { }, Event: class { }, setTimeout() { } };
  w.window = w; vm.runInNewContext(src('uifit.js'), w); const hit = (k, e = {}) => { let n = 0; on[k][0]({ cancelable: true, preventDefault: () => n++, ...e }); return n; };
  for (const k of ['gesturestart', 'gesturechange', 'dblclick', 'touchmove']) assert.strictEqual(on[k][1].passive, false, k + ' must be able to stop the zoom');
  return { cls, st, two: hit('touchmove', { touches: [1, 2] }), one: hit('touchmove', { touches: [1] }), g: hit('gesturestart'), d: hit('dblclick') }; };
const a = run(1), z = run(2.5); assert.deepStrictEqual([a.two, a.one, a.g, a.d], [1, 0, 1, 1]); assert.deepStrictEqual([z.two, z.g, z.cls.has('zoomed'), z.cls.has('kb'), z.st['--kb']], [0, 0, true, false, '0px']); assert(!a.cls.has('zoomed'));
assert(/html\{touch-action:pan-x pan-y\}html\.zoomed/.test(src('css/base.css')), 'the page itself never zooms');
// 👗 two cuts = both sheets are there, and the women's singer dress is not the men's suit again (it was, 19-28 Dec)
const two = vm.runInNewContext(src('shopview.js').match(/const OF_TWO = (\[[^\]]*\])/)[1]), at = JSON.parse(src('assets/pchar/index.json')).at;
for (const k of two) assert(at[k + ':down0'] && at['f' + k + ':down0'], k + ' needs both sheets'); const own = fs.readFileSync(path.join(__dirname, 'build_newchar.py'), 'utf8').match(/OWN_F = .*/)[0], bin = f => fs.readFileSync(path.join(__dirname, '../public/assets/pchar', f));
for (const k of ['lukthung', 'swim']) { assert(two.includes(k)); assert(own.includes(`'${k}'`), 'a rebuild of the characters must not bring the men\'s drawing back: ' + k); assert(!bin(`f${k}.webp`).equals(bin(k + '.webp'))); }
console.log('ok   umbrella with a tool, no page zoom, outfits with two cuts');
