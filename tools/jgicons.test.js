'use strict';
// node tools/jgicons.test.js — in a mini-game where you choose or compare pictures, no two emoji may become the same picture
// (public/assets/icons.json maps several emoji to one drawing: 👨 and 🧑, 🥤 and 🧃 … those rounds could not be solved)
const fs = require('fs'), path = require('path'), assert = require('assert'), pub = path.join(__dirname, '..', 'public');
const m = {}; for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(pub, 'assets/icons.json'))).map)) m[k.replace(/\uFE0F/g, '')] = v;
const src = fs.readFileSync(path.join(pub, 'jobgames.js'), 'utf8'), lists = [require('../server/data').BAR.shelf];
for (const x of src.matchAll(/\[(?:'[^'\w ]{1,8}'(?:, )?){3,}\]/g)) if (!/const DR = $/.test(src.slice(x.index - 11, x.index))) lists.push(eval(x[0]));   // DR = the vending machine: its own drawings
assert.ok(lists.length >= 2, 'found the lists: ' + lists.length);   // (the store's games have drawings of their own since 25 Dec)
for (const L of lists) { const seen = {}; for (const e of L) { const k = m[e.replace(/\uFE0F/g, '')] ?? e; assert.ok(!(k in seen), `${L.join('')}: ${e} looks the same as ${seen[k]}`); seen[k] = e; } }
console.log('ok   mini-game pictures are all different (' + lists.length + ' lists)');
