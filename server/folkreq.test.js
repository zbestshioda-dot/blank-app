'use strict';
// node server/folkreq.test.js — today's favours: same all day, a fair pay, and every townsperson can be found on the map
const assert = require('node:assert/strict');
const D = require('./data'), { make, spot, WANT } = require('./folkreq'), desk = require('./deskfolk'), folk = [...D.FOLK.town, ...D.FOLK.housing, ...desk];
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
T('🎣🧩 fish and tool parts are asked for too: everyday fish with a real water, parts of the asker\'s own job, a handful a day and never everything', () => {
  const ids = new Set(folk.map(f => f.id)); let fish = 0, part = 0, sea = 0; const days = 60;
  for (const [id, w] of Object.entries(WANT)) {
    assert(ids.has(id), id + ': nobody'); assert(!w.fish || w.say?.[1].includes('{item}'), id);
    for (const x of w.fish || []) { const it = D.ITEMS[x], pools = ['lake', 'sea'].filter(p => D.FISH[p].some(q => q[0] === x)); assert(it?.kind === 'fish' && it.rar <= 2 && !it.nosell && !it.tip && !it.set, id + ' ' + x); assert(pools.length, x); assert.equal(!!it.sea, pools.join() === 'sea', x); }
    if (w.part) for (const c of 'gy') assert.equal(D.ITEMS[`pt_${w.part}_${c}`]?.kind, 'part', id);
  }
  for (const f of folk) for (let i = 0; i < days; i++) { const r = make(f, `2026-12-${i}${f.id}bob`, D.ITEMS), k = D.ITEMS[r.item].kind; fish += k === 'fish'; part += k === 'part'; sea += !!D.ITEMS[r.item].sea; assert(!/[{}]/.test(r.story), r.story); }
  assert(fish / days > 3 && fish / days < 9, 'fish a day ' + fish / days); assert(part / days > 3 && part / days < 9, 'parts a day ' + part / days); assert(sea > 0);
  console.log('      a day:', (fish / days).toFixed(1), 'fish,', (part / days).toFixed(1), 'parts of', folk.length);
});
