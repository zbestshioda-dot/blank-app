'use strict';
// 🧸 node server/plush.test.js
const assert = require('assert'), D = require('./data'), P = require('./plush'), C = require('./craft'), at = require('../public/assets/atlas.json').sprites, ok = m => console.log('ok  ', m);
const ids = Object.keys(D.ARCADE.prizes); assert.equal(ids.length, 9);
for (const id of ids) { const k = id.slice(3), s = D.FURNITURE['pl_' + k], g = D.FURNITURE['pg_' + k]; assert(s && g && at[s.spr] && s.craft && g.craft && g.big && s.py === id && g.py === id, id); assert.equal(D.CRAFTS.find(r => r.id === 'pg_' + k).in[id], 3); }
ok('all nine stand at home, small and giant');
const a = { hown: { lv: 1 }, inv: { py_duck: 3, cloth: 2, wood: 1 }, furniture: ['bed'], fpos: {} };
assert.equal(P.home({ inv: { py_duck: 1 } }, 'py_duck', D).no, 'home'); assert.equal(P.home(a, 'wood', D).no, 'none'); assert.equal(P.home(a, 'py_cat', D).no, 'none'); assert.equal(P.home(a, '__proto__', D).no, 'none');
assert.equal(P.home(a, 'py_duck', D).k, 'pl_duck'); assert.equal(P.home(a, 'py_duck', D).k, 'pl_duck#2'); assert.equal(a.inv.py_duck, 1); a.fpos['pl_duck'] = [1, 4, 4, 0];
assert.equal(P.bag(a, 'bed', D), null); assert.equal(P.bag(a, 'pl_duck', D), 'py_duck'); assert.equal(P.bag(a, 'pl_duck', D), null, 'once'); assert(!a.fpos.pl_duck && a.inv.py_duck === 2 && a.furniture.length === 2);
assert.equal(P.home(a, 'py_duck', D).k, 'pl_duck'); assert.deepEqual(P.nice(a.furniture, D), ['bed', 'pl_duck#2']); P.bag(a, 'pl_duck', D); P.bag(a, 'pl_duck#2', D); assert.equal(a.inv.py_duck, 3); ok('bag → home → bag, no toy made or lost');
assert(C.craft(a, 'pg_duck', D).ok); assert(!a.inv.py_duck && !a.inv.cloth && a.furniture.includes('pg_duck')); assert.equal(P.bag(a, 'pg_duck', D), null); a.inv = { py_duck: 3, cloth: 2 }; assert(!C.craft(a, 'pg_duck', D).ok, 'one giant of a kind'); ok('three of a kind → a giant');
const f = { hown: {}, inv: { py_cat: 99 }, furniture: [] }; for (let i = 0; i < 60; i++) P.home(f, 'py_cat', D); assert.equal(f.furniture.length, P.MAX); assert.equal(f.inv.py_cat, 99 - P.MAX); ok('not more than ' + P.MAX);
