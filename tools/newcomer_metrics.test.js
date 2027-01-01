'use strict';
// Exercise the real dashboard and fishing handlers with synthetic accounts only.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const NBM = require('../server/newbie');
const server = require('./server_src').src();
const page = fs.readFileSync(require.resolve('../public/goddata.js'), 'utf8');
const players = Array.from({ length: 10 }, (_, i) => ({
  login: 'mock' + i, created: i ? 11 : 10, seen: i ? [11, 19] : [10, 11, 17]
}));
players.push({ login: 'pending', created: 19, seen: [19, 20] });
const ctx = { NBM, DR: require('../server/dayrows'), payOrders: {}, town: { payOrders: {} }, dayNum: (d = 20) => d, accounts: players, people: () => [...players.values()], isAdmin: () => false };
vm.runInNewContext(server.slice(server.indexOf('function adminStats()'), server.indexOf('  // 🌱 where newcomers stop: players who joined')) +
  'return S; } result = adminStats()', ctx);
const S = ctx.result;
assert.equal(S.retention.d1.pct, 10);
assert.equal(S.retention.d1.eligible, 10);
assert.equal(S.d1.at(-2), null);
assert.equal(S.retention.d7.returned, 1); // came back at +8 only does not count
assert.equal(S.retention.d7.pct, 10);
assert.equal(NBM.retention([3], [0], 1).pct, null);
const sample = ev => ({ nb: { ...NBM.start(1000), trackFish: 2, ev } });
const list = [{ nb: NBM.start(1000) }, sample({}), sample({ cast: 2000, early: 2030, bite: 3100 }),
  sample({ hook: 4000, s1: 600999, s2: 4001, fishSale: 601000 }), sample({ fishSale: 9800 }), { nb: { ...NBM.start(1000), trackFish: true, ev: {s2: 9800} } }];
assert.equal(NBM.firstTen(list, 600999).n, 0);
S.firstTen = NBM.firstTen(list, 601000);
assert.deepEqual(S.firstTen, { n: 4, early: 1, counts: [1, 0, 1, 0, 1, 1] });
assert.equal(NBM.firstTen(list, 1000 + 30 * 86400000).n, 0);
Object.assign(S, { total: 11, nbStep: [], nbN: 0, wN: 0 });
S.thb[1] = 1200;
ctx.esc = String;
ctx.B = label => label;
Object.assign(ctx, { $: () => ({ addEventListener() {} }), addEventListener() {}, FKPOP: {}, FN: {}, svJ: JSON.stringify, fkTop: (a, m, t) => t, gvHd: (t, u = '') => t + u });
vm.runInNewContext(page.slice(page.indexOf('let aStats ='), page.indexOf('// 💎 top-up orders')) +
  "aStats = result; html = ['', 'new', 'use', 'eco'].map(gt => aStatsHtml({ gt })).join('')", ctx);
assert.match(ctx.html, /฿1,200/);
assert.match(ctx.html, /เป้าแนะนำ 30%/); assert.match(ctx.html, /ถึงเป้า \d จาก 5/);
assert.match(ctx.html, /1 จาก 10 คน/);
assert.match(ctx.html, /10 นาทีแรกหลังสมัคร<small>4 คน/);
assert.doesNotMatch(ctx.html, /NaN/); assert.match(ctx.html, /class="gdS" data-s="sd14"/); assert.match(ctx.html, /30 วัน<\/button>/);   // the chart one drags
ctx.W = { newN: Array(30).fill(10), active: [...Array(22).fill(100), ...Array(7).fill(120), 5], goals: { active: 150 } };
vm.runInNewContext("wk = gdWk(W, 'active')", ctx); assert.deepEqual([ctx.wk.a, ctx.wk.b, ctx.wk.d, ctx.wk.goal, ctx.wk.at], [120, 100, 20, 150, 80]);   // today (5) is not over: left out
console.log('ok   exact-day weighted retention, first ten minutes, admin summary');
ctx.now = () => 5000;
ctx.toast = () => {};
ctx.markMe = () => {};
const fishing = require('../server/act_fish')(new Proxy(ctx, { get: (o, k) => k in o ? o[k] : () => { throw Error(k + ' is not part of an early tap'); } }));
ctx.hook = a => fishing['pier.reel pier.hook'](a, {}, { type: 'pier' });
for (const f1 of [0, 1]) {
  const a = sample({});
  a.nb.f1 = f1;
  a.cast = { state: 'wait', bite: 5500 };
  ctx.hook(a);
  ctx.hook(a);
  assert.equal(a.cast.bite, f1 ? 6500 : 5500);
  assert.equal(a.nb.ev.early, f1 ? undefined : 5000);
  assert.equal(a.cast.state, 'wait');
}
console.log('ok   early taps preserve first bite only');
