'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const D = require('../server/data');
const server = require('./server_src').src();
const profile = fs.readFileSync(require.resolve('../public/profile'), 'utf8');
function block(src, start, end) {
  const i = src.indexOf(start), j = src.indexOf(end, i + 1);
  assert(i >= 0 && j > i, start);
  return src.slice(i, j);
}
const me = { stats: { fish: 12 }, ach: ['s_fish1'], gems: 4 };
const ctx = { D, me, G: { ach: D.ACHIEVEMENTS }, dirty: false, markMe() { ctx.dirty = true; }, toast() {},
  window: { LT_LANG: 'th' }, esc: String, B: (text, m) => JSON.stringify(m) + text, fkTop: (b, m) => JSON.stringify(m), mdTabs: k => k, fkGem: n => '💎' + n };
vm.runInNewContext([
  block(server, 'const SAVE_KEYS =', 'let nextListing'),
  block(server, 'const recOf =', '\n'),
  block(server, 'const ACH_GEMS =', 'function achClaim('), block(server, 'function achClaim(', '\n}\n') + '\n}',
  block(profile, 'const achRew =', 'function achvPanel()'),
  'this.save = recOf; this.keys = Object.keys(DREAMS); this.ids = [...LIFE_GOALS];'
].join('\n'), ctx);
assert.deepEqual(ctx.keys, ctx.ids);
assert.equal(ctx.keys.length, 8);
assert.equal(ctx.dreamPath(undefined), null);
for (const id of [null, ['fish'], 'unknown', '__proto__', 's_fish1']) ctx.selectLifeGoal(me, id);
assert.equal(ctx.dirty, false);
for (const id of ctx.keys) {
  ctx.selectLifeGoal(me, id);
  assert(ctx.dirty);
  assert.equal(JSON.parse(JSON.stringify(ctx.save(me))).lifeGoal, id);
  const d = ctx.dreamPath(id);
  assert(d.steps.length >= 3 && d.steps.every((s, i) => !s.secret && (!i || s.n > d.steps[i-1].n)));
  assert(ctx.dreamsPanel('profile').includes(d.name));
}
assert.equal(me.gems, 4);
ctx.selectLifeGoal(me, 'fish');
assert.equal(ctx.dreamPath('fish').next.n, 25);
assert(ctx.dreamsPanel().includes('12 / 25'));
ctx.achClaim(me, 'fis1');
assert.equal(me.gems, 4);
ctx.achClaim(me, 's_fish1');
const gems = me.gems;
assert(gems > 4);
ctx.selectLifeGoal(me, '');
assert.equal(ctx.save(me).lifeGoal, '');
ctx.selectLifeGoal(me, 'fish');
ctx.achClaim(me, 'all');
assert.equal(me.gems, gems);
assert.equal(me.stats.fish, 12);
me.ach = ctx.dreamPath('fish').steps.map(s => s.id);
assert(ctx.dreamsPanel().includes('สำเร็จครบทุกขั้นแล้ว'));
ctx.window.LT_LANG = 'en';
assert(ctx.dreamsPanel().includes('All milestones reached!'));
console.log('ok   life goals, saved selection, existing progress, single reward, completion');
// 🧹 the shop's drop pictures share the class name drC: their size must stay on the canvas, it once squeezed the goal buttons to 42 px (bug report, 1 Jan)
assert(!/(^|[\s,}>])\.drC\{[^}]*width/m.test(require('fs').readFileSync(require('path').join(__dirname, '../public/css/shopview.css'), 'utf8')), 'shopview.css: .drC without canvas');
