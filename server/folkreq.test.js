'use strict';
// node server/folkreq.test.js — today's favours: same all day, a fair pay, and every townsperson can be found on the map
const assert = require('node:assert/strict');
const D = require('./data'), { make, spot } = require('./folkreq'), desk = require('./deskfolk'), folk = [...D.FOLK.town, ...D.FOLK.housing, ...desk];
const ST = Object.fromEntries(D.STATIONS.map(s => [s.id, s]));
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('the same key gives the same favour', () => { for (const f of folk) assert.deepEqual(make(f, '2026-12-22' + f.id + 'x', D.ITEMS), make(f, '2026-12-22' + f.id + 'x', D.ITEMS)); });
T('a real item, 1–3 of it, paid above its price, with a story', () => {
  for (const f of folk) for (let i = 0; i < 40; i++) { const r = make(f, 'd' + i + f.id, D.ITEMS), b = D.ITEMS[r.item].base || 50; assert(r.n >= 1 && r.n <= 3); assert(r.pay > b * r.n, f.id); assert(r.title && !r.story.includes('{item}')); }
});
T('every desk person has a place to be guided to', () => { for (const f of desk) { const s = spot(f, ST); assert(s && s.x != null && s.area, f.id); } });
T('people who walk have no counter', () => { for (const f of D.FOLK.town) assert.equal(spot(f, ST), null); });
T('home-grown vegetables: every crop is asked for by somebody, and pays better than the market', () => {
  const asked = new Set(folk.flatMap(f => f.asks || f.likes)); for (const c of Object.keys(D.CROPS)) assert(asked.has(c), c);
  let veg = 0; for (const f of folk) for (let i = 0; i < 60; i++) { const r = make(f, 'v' + i + f.id, D.ITEMS); if (!D.CROPS[r.item]) continue; veg++; assert(r.pay > D.ITEMS[r.item].base * r.n * 1.5); }
  assert(veg / 60 >= 6, 'a player sees about ' + (veg / 60).toFixed(1) + ' vegetable favours a day');
});
