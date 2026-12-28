'use strict';
// node server/gear.test.js — equipment rules (no server, no DB needed)
const assert = require('node:assert/strict');
const D = require('./data');
const G = require('./gear');
const P = (o = {}) => ({ inv: {}, money: 0, career: 'none', ...o });
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };

T('every career has a tool; every upgrade input is an item', () => {
  for (const c of Object.keys(D.CAREERS)) if (c !== 'none') assert.ok(G.TYPES[c], c);
  for (const t of Object.keys(G.TYPES)) for (let to = 2; to <= G.MAX; to++) for (const k of Object.keys(G.mats(t, to))) assert.ok(D.ITEMS[k], `${t}+${to}: ${k}`);
  assert.equal(D.ITEMS.gr_pick_12.kind, 'gear');
});
T('buy, then money-only upgrades to +3, wait 2 hours', () => {
  const a = P({ money: 100000 });
  assert.ok(G.buy(a, 'police').ok); assert.equal(G.best(a, 'police'), 1);
  const r = G.send(a, 'gr_police_1', 0); assert.ok(r.ok); assert.equal(G.best(a, 'police'), 0);
  assert.equal(G.claim(a, 2 * 3600e3 - 1).length, 0); assert.equal(G.claim(a, 2 * 3600e3).length, 1); assert.equal(G.best(a, 'police'), 2);
});
T('+4 needs smelted ore + parts, 6 hours', () => {
  const a = P({ money: 1e6, inv: { gr_pick_3: 1 } });
  assert.equal(G.send(a, 'gr_pick_3').ok, false);
  a.inv.in_cu = 2; a.inv.pt_mine_g = 2;
  assert.ok(G.send(a, 'gr_pick_3', 0).ok); assert.equal(a.gup[0].done, 6 * 3600e3); assert.equal(a.inv.in_cu, undefined);
});
T('smelt can fail', () => {
  const a = P({ money: 1000, inv: { or_cu: 6 } });
  assert.ok(G.smelt(a, 'cu', () => 0).fail); assert.equal(a.inv.in_cu, undefined);
  assert.ok(!G.smelt(a, 'cu', () => .99).fail); assert.equal(a.inv.in_cu, 1); assert.equal(a.money, 900);
});
T('own career parts are 10% of work drops', () => {
  const a = P({ career: 'police' }); let r = 0; const seq = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 20000; i++) G.workDrop(a, 'police', 5, seq);
  const own = Object.entries(a.inv).filter(([k]) => k.startsWith('pt_police_')).reduce((s, [, n]) => s + n, 0);
  const chef = Object.entries(a.inv).filter(([k]) => k.startsWith('pt_chef_')).reduce((s, [, n]) => s + n, 0);
  const all = Object.values(a.inv).reduce((s, n) => s + n, 0);
  assert.ok(Math.abs(own / all - .1) < .02, `${own} / ${all}`); assert.ok(chef < own);
});
T('jobless anglers get career parts, workers reel parts', () => {
  const a = P(), b = P({ career: 'chef' });
  for (let i = 0; i < 500; i++) { G.fishDrop(a); G.fishDrop(b); }
  assert.ok(Object.keys(a.inv).some(k => !k.startsWith('pt_fish_'))); assert.ok(Object.keys(b.inv).every(k => k.startsWith('pt_fish_')));
});
T('cancel an upgrade gives back the piece, money and materials', () => {
  const inv = { gr_pick_3: 1, in_cu: 2, pt_mine_g: 2 }, a = P({ money: 100000, inv: { ...inv } });
  assert.ok(G.send(a, 'gr_pick_3', 0).ok); assert.equal(a.money, 100000 - G.money(4)); assert.deepEqual(a.inv, {});
  assert.ok(G.cancel(a, 0, 1).ok); assert.equal(a.money, 100000); assert.deepEqual(a.inv, inv); assert.deepEqual(a.gup, []);
  assert.equal(G.cancel(a, 0, 1).ok, false);
  const old = P({ money: 0, gup: [{ t: 'police', to: 4, done: 9e15 }] }); G.cancel(old, 0, 1); assert.equal(old.money, 80000);   // sent at the old price
});
T('you keep working at the old level while a piece is away', () => {
  const a = P({ money: 1e6, inv: { gr_police_3: 1, in_cu: 2, pt_police_g: 2 } });
  assert.ok(G.send(a, 'gr_police_3', 0).ok); assert.equal(G.best(a, 'police'), 0); assert.equal(G.level(a, 'police'), 3);
  G.claim(a, 7 * 3600e3); assert.equal(G.level(a, 'police'), 4); assert.equal(G.level(P(), 'police'), 0);
});
T('+4 to +12: more pay and faster work each tier, never less than before', () => {
  for (let lv = 4; lv <= G.MAX; lv++) { assert.ok(G.extra(lv) > G.extra(lv - 1)); assert.ok(G.extra(lv) >= +(G.bonus(lv) - G.bonus(3)).toFixed(3), lv); assert.ok(G.speed(lv) >= G.speed(lv - 1)); }
  assert.equal(G.extra(3), 0); assert.equal(G.speed(3), 1); assert.equal(G.speed(4), 1.2);
  assert.deepEqual([4, 5, 8, 11, 12].map(G.money), [80000, 120000, 350000, 1000000, 1500000], 'the prices from before 22 Dec (user-set 24 Dec)');
});
T('🔁 four parts of other jobs + a fee = one of your own, same colour', () => {
  const a = P({ career: 'police', money: 1000, inv: { pt_chef_g: 3, pt_monk_g: 6, pt_chef_y: 4, pt_police_g: 4, wood: 9 } }), was = JSON.stringify(a);
  for (const bad of [null, {}, [], 'x', { pt_chef_g: 3 }, { pt_chef_g: 4 }, { pt_chef_g: 2, pt_chef_y: 2 }, { pt_police_g: 4 }, { wood: 4 }, { pt_nobody_g: 4 }, { pt_chef_g: -4, pt_monk_g: 8 }, { pt_monk_g: 4.5 }, { pt_monk_g: '4' }, { pt_monk_g: 400 }])
    { assert.equal(G.swap(a, bad).ok, false, JSON.stringify(bad)); assert.equal(JSON.stringify(a), was); }
  const r = G.swap(a, { pt_chef_g: 3, pt_monk_g: 5 }); assert.deepEqual([r.ok, r.id, r.n, r.cost], [true, 'pt_police_g', 2, 160]);
  assert.deepEqual(a.inv, { pt_monk_g: 1, pt_chef_y: 4, pt_police_g: 6, wood: 9 }); assert.equal(a.money, 840);
  a.money = 299; assert.equal(G.swap(a, { pt_chef_y: 4 }).ok, false); assert.equal(a.inv.pt_chef_y, 4);
  assert.equal(G.swap(P({ money: 80, inv: { pt_chef_g: 4 } }), { pt_chef_g: 4 }).id, 'pt_fish_g', 'no job: reel parts');
  for (const c of 'gypr') assert.ok(G.SWAP_FEE[c] > D.ITEMS['pt_chef_' + c].base);   // never a way to make money
});
T('a tool away being upgraded still counts as having it', () => { const a = { inv: {}, gup: [{ t: 'monk', to: 2, done: 9e15 }] }; assert.equal(G.hasTool(a, 'monk'), true); assert.equal(G.hasTool({ inv: {} }, 'monk'), false); });
{ // 🎁 every career's starter tool, once, skipping ones already owned
  const G2 = require('./gear'), a = { inv: { [G2.id('police', 4)]: 1 } };
  const n = G2.giveAll(a), careers = Object.values(G2.TYPES).filter(T => T.career).length;
  require('assert').strictEqual(n, careers - 1); require('assert').ok(!a.inv[G2.id('police', 1)]); require('assert').strictEqual(a.inv[G2.id('chef', 1)], 1);
  require('assert').strictEqual(G2.giveAll(a), 0);
  console.log('gear giveAll ok');
}
