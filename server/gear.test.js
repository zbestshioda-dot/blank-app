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
  assert.ok(G.send(a, 'gr_pick_3', 0).ok); assert.equal(a.money, 20000); assert.deepEqual(a.inv, {});
  assert.ok(G.cancel(a, 0, 1).ok); assert.equal(a.money, 100000); assert.deepEqual(a.inv, inv); assert.deepEqual(a.gup, []);
  assert.equal(G.cancel(a, 0, 1).ok, false);
});
T('a tool away being upgraded still counts as having it', () => { const a = { inv: {}, gup: [{ t: 'monk', to: 2, done: 9e15 }] }; assert.equal(G.hasTool(a, 'monk'), true); assert.equal(G.hasTool({ inv: {} }, 'monk'), false); });
{ // 🎁 every career's starter tool, once, skipping ones already owned
  const G2 = require('./gear'), a = { inv: { [G2.id('police', 4)]: 1 } };
  const n = G2.giveAll(a), careers = Object.values(G2.TYPES).filter(T => T.career).length;
  require('assert').strictEqual(n, careers - 1); require('assert').ok(!a.inv[G2.id('police', 1)]); require('assert').strictEqual(a.inv[G2.id('chef', 1)], 1);
  require('assert').strictEqual(G2.giveAll(a), 0);
  console.log('gear giveAll ok');
}
