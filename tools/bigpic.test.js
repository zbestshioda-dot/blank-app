'use strict';
// 🔍 pictures kept at screen size (picDraw in atlaspics.js, chBig in pchar.js): made the second time, copied after that, given back when there are too many or the size changes
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const src = f => fs.readFileSync(__dirname + '/../public/' + f, 'utf8'), cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
let now = 0; const drawn = [], g = () => ({ drawImage() { } }), canvas = () => ({ width: 0, height: 0, getContext: g });
const ctx = { drawImage: im => drawn.push(im) }, C = vm.createContext({ document: { createElement: canvas }, performance: { now: () => now }, DPR: 2, IOS: false, ctx, mainCtx: ctx, CH_ATLAS: { w: 126, h: 120, feet: [63, 112] } });
vm.runInContext(cut(src('atlaspics.js'), 'const picBigs', '// draw atlas sprite') + cut(src('pchar.js'), 'const chBigs', 'function drawFace(') + ';Object.assign(globalThis, { picDraw, picBigs, chBig, chBigs, chBigDrop, px: () => picPx, turn: () => { chBigN = 0; } })', C);
const im = { naturalWidth: 400 }, put = (o, w, h) => { now += 40; C.picDraw(o, 0, 0, w, h); return drawn.pop(); };
assert.equal(put(im, 100, 90), im); const k = put(im, 100, 90); assert.notEqual(k, im); assert.deepEqual([k.width, k.height], [200, 180]); assert.equal(put(im, 100, 90), k);
assert.equal(put(im, 50, 45), im); assert.equal(k.width, 0); assert.equal(C.px(), 0);   // another size: the old one is given back
assert.equal((put(im, 900, 900), put(im, 900, 900)), im);   // a whole house is never kept
for (let i = 0; i < 60; i++) { const o = { naturalWidth: 300 }; put(o, 250, 250); put(o, 250, 250); assert(C.px() <= 4e6); } assert.equal(C.picBigs.size, 16);
const fr = { width: 126, _bb: [30, 10, 90, 114] }; assert.equal(C.chBig(fr, 1.5), null); const b = C.chBig(fr, 1.5); assert(b.im.width < 126 * 1.5 && b.x <= (30 - 63) * 1.5 && b.x + b.im.width >= (90 - 63) * 1.5); assert.equal(C.chBig(fr, 1.5), b);
for (let i = 0; i < 300; i++) { const f = { width: 126 }; C.turn(); C.chBig(f, 2); C.chBig(f, 2); } assert.equal(C.chBigs.size, 140); assert.equal(fr._big, null);
console.log('ok pictures kept at screen size');
