'use strict';
// 📱 a phone empties every canvas while the game is in the background (28 Dec: black lawns after folding the phone):
// whatever is painted once and copied from later must be painted again by gfxRecover (shadows.js)
//   node tools/foldback.test.js
const assert = require('node:assert/strict'), src = require('./client_src').src();
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert(i >= 0 && j > i, a); return src.slice(i, j); };
const back = cut('function gfxRecover()', '\nlet hiddenAt');
for (const n of ['seaGround()', 'clearGroundCache()', 'PCACHE', 'PIER_C', 'KEPT', 'bmTS = edgeTS = 0', 'bmTmp = null', 'anCache', 'npcPlCache', 'TURF_ART', 'DG_ART', 'FM.tint', 'AQT.bg', 'MK_SIL', 'monkFr', 'zSilC', 'wwSilC', '_auC', 'fwMemo', 'statueArt', 'stSignK', 'wgKey', 'nySign', 'MK_CV'])
  assert(back.includes(n), n + ' is not painted again');
assert(back.indexOf('seaGround()') < back.indexOf('resize()'));
console.log('ok   everything painted once is painted again after the background');
// the lawn is always painted from the loaded picture, never from its own last copy
assert(/TEXA\.raw \|\|= TEXA\.img/.test(src) && /seaPaint\(TEXA\.raw/.test(src));
// soil + crop sheets: fetched and painted again, but only once they had come the first time
const im = []; let paints = 0; const doc = { createElement: () => ({ getContext: () => ({ drawImage: () => paints++ }) }) };
const { keptSheet, KEPT } = new Function('document', 'Image', 'late', cut('const KEPT = []', 'const CROP_TINT') + 'return { keptSheet, KEPT };')(doc, function () { this.naturalWidth = 8; this.naturalHeight = 4; im.push(this); }, f => f());
const c = keptSheet('a.webp'); KEPT[0](); assert.equal(im.length, 1); im[0].onload(); assert.equal(c.naturalWidth, 8);
KEPT[0](); assert.equal(im.length, 2); assert.equal(c.complete, true); im[1].onload(); assert.equal(paints, 2);
console.log('ok   kept sheets are painted again');
