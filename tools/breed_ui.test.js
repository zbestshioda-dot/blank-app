'use strict';
// 🥚 the page side of pet breeding: node tools/breed_ui.test.js
const assert = require('assert'), fs = require('fs'), path = require('path'), R = f => path.join(__dirname, '..', f), read = f => fs.readFileSync(R(f), 'utf8');
const D = require('../server/data'), BR = require('../server/breed'), all = require('./client_src.js').src(), sheet = JSON.parse(read('public/assets/pets.json')).pets, view = read('public/breedview.js');
for (const f of ['nest', 'nest_f', 'inc', 'egg1', 'egg2', 'egg3', 'egg4']) assert(fs.existsSync(R(`public/assets/breed/${f}.webp`)), f + '.webp is missing: python3 tools/cut_breed.py');
// every pet has its picture; every bred pet is a mix, is not for sale, and never comes out of an egg you buy
for (const [k, p] of Object.entries(D.PETS)) { assert(sheet[k], k + ' has no picture: tools/add_pets.py'); if (p.bred) assert(BR.MIX[k] && !p.price && !p.gem && p.rar >= 4, k); }
for (const k of Object.keys(BR.MIX)) assert(!D.PETS[k] || D.PETS[k].bred, k + ' must say bred: 1');
const srv = require('./server_src').src(), pools = srv.match(/const EGG_POOL = \{.*?\}, EGG_BACK/s)[0].split(/, (?=[234]:)/); for (const q of pools.slice(0, 3)) assert(q.includes('!p.bred'), q);
assert(/'petshop.buy':[\s\S]{0,260}P\.bred\) return/.test(read('server/act_shop.js')), 'a bred pet has no price: the shop must refuse it');
// the page and the server agree on who may be a parent
const plain = new Function('G', view.match(/const brPlain = .*?; };/s)[0] + 'return brPlain;')({ pets: D.PETS }); for (const k of Object.keys(D.PETS)) assert.strictEqual(plain(k), BR.plain(D.PETS[k]), k);
// the window, its message, the way in: ลุงทุ่ง, his board, the pet window, the red dot
for (const q of ["case 'breed': return breedPanel(p)", "case 'brd': brMsg(m)", "if (n.career === 'rancher') { const br = brTalk()", "${brRow()}", "if (l === 'สัตว์เลี้ยง') return brReady()", "{ fn: 'brOpen' }"]) assert(all.includes(q), q);
assert(!/petBond.*try|\.h\b/.test(view), 'the page must not know what is inside the egg');
console.log('ok breed ui');
