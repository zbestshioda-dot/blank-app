'use strict';
// 🎬 node tools/storyscene.test.js: the page's side of the story scenes (public/storyscene.js, storygames.js): it knows every picture the server sends, where people stand in it, and every speaker's colour is readable
const fs = require('fs'), path = require('path'), assert = require('assert'), R = p => path.join(__dirname, '..', p), src = fs.readFileSync(R('public/storyscene.js'), 'utf8'), games = fs.readFileSync(R('public/storygames.js'), 'utf8');
const { used, who } = require('../server/storyscene.test.js'), has = k => fs.existsSync(R('public/assets/' + (k.includes('/') ? k : 'ms/' + k) + '.webp'));
const obj = n => new Function('return (' + src.match(new RegExp(`const ${n} = (\\{[\\s\\S]*?\\});`))[1] + ')')(), PIC = obj('SS_PIC'), INK = obj('SS_INK');
const FX = new Set([...src.match(/const SS_FX = \{([\s\S]*?)\n\};/)[1].matchAll(/(\w+)(?:: ssMote\(|\(g, t, w, h\) \{)/g)].map(m => m[1])); assert(FX.size > 6, 'effects not found: ' + [...FX]);
for (const k of used) assert(PIC[k], `${k}: public/storyscene.js SS_PIC does not say where to look in it`);
for (const [k, v] of Object.entries(PIC)) {
  assert(has(k), 'SS_PIC names a picture that is not there: ' + k); const w = v.split(' ').filter(Boolean); if (!w[0].startsWith('_')) assert(FX.has(w.shift()), `${k}: no such effect in "${v}"`);
  assert(/^_\d{1,2}(-\d{1,2})?(,\d{1,2})?$/.test(w[0]), `${k}: where to look at rest? "${v}"`);
  for (const p of w.slice(1)) { if (/^z1\.\d+$/.test(p)) continue; const m = p.match(/^([a-z_]+)(\d{1,2})(,\d{1,2})?$/); assert(m, `${k}: "${p}"`); assert(INK[m[1]], `${k}: who is ${m[1]}?`); }
}
for (const k of src.match(/const MS_VID = new Set\(\[(.*?)\]\)/)[1].matchAll(/'([^']+)'/g)) assert(fs.existsSync(R('public/assets/' + (k[1].includes('/') ? k[1] : 'ms/' + k[1]) + '.mp4')), 'no film ' + k[1]);
// white letters on the name band: contrast 4.5 or more
const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0);
for (const [k, c] of Object.entries(INK)) { const r = 1.05 / (lum(c) + .05); assert(r >= 4.5, `${k} ${c}: contrast ${r.toFixed(2)}`); }
for (const w of who) assert(INK[w], 'no name colour for ' + w);
// a game stops with its scene: its loop, its clock and its end all ask first
const shell = games.slice(games.indexOf('function s3Mg(')); for (const f of ['loop(f)', 'clock(sec', 'end(n']) { const i = shell.indexOf(f); assert(i > 0 && /if \(off\(\)/.test(shell.slice(i, i + 420)), `${f}: goes on after the scene has moved on`); }
for (const c of require('../server/season3').CH) for (const s of c.steps) if (s.k === 'mg') assert(new RegExp(`\\b${s.mg}: \\{|\\b${s.mg}\\(`).test(games), 'no game ' + s.mg);
assert(/case 'mscut': case 'msplay': msShow\(m\)/.test(fs.readFileSync(R('public/network.js'), 'utf8'))); assert(fs.readFileSync(R('public/style.css'), 'utf8').includes('🎬 Story scenes'));
console.log(`ok: ${Object.keys(PIC).length} pictures framed, ${who.size} speakers, ${FX.size} effects`);
