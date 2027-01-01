'use strict';
// node tools/newfigure.test.js — 🎬 on the map at most one new figure is painted a picture, nobody stays unseen, the unpacked sheets are few (public/pchar.js chStep / shPix)
const A = require('node:assert/strict'), fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '../public/pchar.js'), 'utf8');
const cut = src.slice(src.indexOf('const chNew ='), src.indexOf('// one tinted frame, cached per (frame, colours)')); A(cut.length > 800);
let T = 1000, wait = [], closed = 0;
const E = { performance: { now: () => T }, IOS: false, setInterval: () => {}, createImageBitmap: im => (A(im.file, 'unpacked from the file: an <img> is unpacked in the middle of the game (28 stops of 60 ms in one walk)'), 1) && new Promise(r => wait.push(() => r({ im, close() { closed++; } }))), HAIRS: null, HAIR_E: { im: 'h' }, chCache: new Map(),
  fetch: u => Promise.resolve({ blob: () => Promise.resolve({ file: u }) }), chSheets: Object.fromEntries('abcdefgh'.split('').map(k => [k, { im: { src: k }, ok: true }])), CH_ATLAS: { at: Object.fromEntries('abcdefgh'.split('').flatMap(k => [0, 1, 2].map(i => [`${k}:down${i}`, [k, i]]))) } }; E.window = E;
const F = new Function('E', `with(E){${cut};return { chNew, chKey, chStep, CHPX }}`)(E), lk = { shirt: 1, pants: 1, hair: 1 }, rest = () => new Promise(r => setImmediate(r)), tick = async () => { await rest(); wait.splice(0).forEach(f => f()); await rest(); };
const draw = (k, s) => { const r = F.chStep(k + ':', s, lk); if (r) E.chCache.set(F.chKey(k + ':' + r, lk), 1); return r; };
(async () => {
  A.equal(draw('a', 'down0'), null, 'the sheet is unpacked first'); await tick(); F.chNew.n = 0; A.equal(draw('a', 'down0'), 'down0');
  F.chNew.n = 0; A.equal(draw('a', 'down1'), 'down1'); A.equal(draw('a', 'down2'), 'down0', 'a second one in the same picture: the step it has'); F.chNew.n = 0; A.equal(draw('a', 'down2'), 'down2');
  draw('b', 'down0'); draw('c', 'down0'); await tick(); F.chNew.n = 0; A.deepEqual([draw('b', 'down0'), draw('c', 'down0')], ['down0', null]); F.chNew.n = 0; A.equal(draw('c', 'down0'), 'down0', 'the next picture');
  A.equal(draw('d', 'down0'), null); T += 2600; F.chNew.n = 5; A.equal(draw('d', 'down0'), 'down0', 'never unseen for good');
  for (const k of 'efgh') { draw(k, 'down0'); await tick(); } A(F.CHPX.size <= 5 && closed >= 2, 'old sheets are let go');
  A(/chNew\.n = 0/.test(fs.readFileSync(path.join(__dirname, '../public/drawing.js'), 'utf8')), 'counted anew every picture');
  const pic = fs.readFileSync(path.join(__dirname, '../public/atlaspics.js'), 'utf8'); A(/atlasImg = im; keepPix\(url/.test(pic) && /keepPix = .*!IOS/.test(pic), 'the town sheet is kept unpacked on phones, not on iPhones');
  console.log('ok   new figures: one a picture, nobody unseen, sheets let go');
})();
