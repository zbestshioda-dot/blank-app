'use strict';
const assert = require('assert'), O = require('./misoffer'), M = require('./missions').M;
for (const [car, list] of Object.entries(M)) for (let n = 0; n < 60; n++) {
  const recent = [0, 1, 2, 3, 4, 5], L = O.offers(list, recent); assert.equal(new Set(L).size, 3, car); assert.ok(L.every(i => list[i]));
  if (list.length > 9) assert.ok(!L.some(i => recent.includes(i)), car + ' offers something new');
  const V = O.view(list, L); assert.ok(V.every(v => v.t && v.icon && v.s && v.k.length)); assert.ok(!JSON.stringify(V).includes('null'));
}
const F = require('./misfun'), s = F.miniSpec('chef'); assert.equal(s.pub.g, 'cook');
assert.equal(F.miniScore(s, { hits: 6 }, 6000), 1); assert.equal(F.miniScore(s, { hits: 3 }, 6000), .5); assert.equal(F.miniScore(s, { hits: 99 }, 6000), 1); assert.equal(F.miniScore(s, { hits: 6 }, 900), null);
const c = F.miniSpec('thug', Math.random, { icon: '🥊' }); assert.equal(c.pub.g, 'cool'); assert.equal(c.pub.rounds.length, 5); assert.equal(new Set(c.pub.rounds.map(x => x.q)).size, 5); assert.equal(F.miniScore(c, { ans: c.pub.rounds.map(x => x.a) }, 9000), 1); assert.equal(F.miniScore(c, { ans: [] }, 9000), 0); assert.equal(F.miniScore(c, {}, 500), null);
for (const [car, icon, g] of [['thug', '💪', 'carry'], ['beggar', '🎶', 'song'], ['beggar', '🧽', 'wipe'], ['beggar', '📦', 'carry'], ['chef', '🧽', 'wipe'], ['beggar', '🙏', 'tap'], ['beggar', '🛌', 'mash'], ['rider', '🛵', 'ride'], ['merchant', '💰', 'haggle'], ['courier', '📮', 'sort'], ['police', '🔦', 'torch']]) assert.equal(F.miniSpec(car, Math.random, { icon }).pub.g, g);
const ph = F.miniSpec('photographer').pub, PH = require('./photo'), sh = ph.C.slice(0, 3).map((c, i) => { const t = (c[0] + c[1]) / 2; return [t, PH.xAt(ph, t) - ph.want[i]]; }); assert.ok(PH.judge(ph, sh, 60000) > .99, 'the wish is met'); assert.ok(PH.judge(ph, sh.map((v, i) => [v[0], v[1] + ph.want[i] * 2]), 60000) < .95); const w = F.miniSpec('chef', Math.random, { icon: '🍲' }); assert.equal(w.pub.g, 'stew'); assert.equal(F.miniScore(w, { in: 7 }, 9800), 1); assert.equal(F.miniScore(w, { in: 1 }, 3000), null);
console.log('ok   misoffer: three different missions for every job, the cooking score');
{   // 🌱 the very first job of a newcomer: two steps at most, close by, no warm-up; everybody else's missions stay whole
  const A = require('node:assert/strict'), O = require('./misoffer'), M = require('./missions').M, whole = JSON.stringify(M);
  for (const [car, L] of Object.entries(M)) for (const [title, , , raw] of L) { const s = O.short(raw); A(s.length > 0 && s.length <= 2, car + ' ' + title); A(s.every(x => !x.warm && x[1] !== 'far'), car + ' ' + title); A(s[0][1] !== 'here', car + ' ' + title + ': starts somewhere'); }
  const shop = M.police.find(m => m[0] === 'ตรวจร้านค้ายามดึก'); A.equal(shop[3].length, 4); A.equal(shop[3][0].warm, 1); A.deepEqual(O.short(shop[3]).map(x => x[0]), ['work', 'work']);
  A.equal(JSON.stringify(M), whole); A.equal(O.first({ nx: { g: 'work1' } }), true); A.equal(O.first({ nx: { g: 'work2' } }), false); A.equal(O.first({}), false);
  console.log('ok   the first job is short');
}
