'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const OB = require('./onboard');
const a = { ob: { s: 0 } };   // the five steps of those who joined before 28 Dec (same bar)
const nodes = new Map();
const hidden = { classList: { contains: () => true } };
const element = () => ({ style: {}, dataset: {}, remove() { nodes.delete(this.id); } });
let now = 1, jobs = 0, daily = 0, eggs = 0;
const paths = [];
const ctx = {
  document: { body: { classList: { toggle() {} }, appendChild(e) { nodes.set(e.id, e); } },
    getElementById: id => nodes.get(id), createElement: element },
  $: s => ['#mapView', '#tut'].includes(s) ? hidden : nodes.get(s.slice(1)),
  performance: { now: () => now }, addEventListener() {}, setInterval() {},
  FX: { play() {} }, tr: s => s, esc: s => s, ngPic: s => s, ngCoin: n => ' +' + n, G: {}, me: { career: 'none' },
  panel: null, dlgQ: null, msQ: null, near: null, guide: null, waterNear: false,
  P: new Map(), myId: 1, targetOf: () => null, fishShop: () => 'fishclub', pendingDaily: {},
  nbEggCard() { eggs++; nodes.set('hatchPop', element()); },
  setGuide: (...args) => paths.push(args), jobPick: () => jobs++, showDaily: () => daily++,
};
Object.assign(ctx, { juHit() {}, fsPaid: () => '', fsEnd() {}, STG: { q: [], cur: null } });
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require.resolve('../public/onboard.js'), 'utf8'), ctx);
for (const ev of ['talk:staff_beggar','eat','at:pier_l1','fish','sell']) {
  ctx.me.ob = OB.view(a);
  ctx.obTick();
  if (ev !== 'eat') nodes.get('obTrack').onclick();
  const r = OB.ev(a, ev, now++);
  ctx.obMsg({ s: a.ob.s, fin: r.fin });
}
assert.deepEqual(paths, ['staff_beggar','pier_l1','pier_l1','fishclub'].map(k => [k,true,true]));
// 28 Dec: the fish life, three steps, drawn by the same bar
{ const f = { ob: OB.fresh() }; paths.length = 0; const seen = [];
  for (const ev of ['at:pier_l1', 'fish', 'sell']) { ctx.me.ob = OB.view(f); ctx.obTick(); const t = nodes.get('obTrack'); seen.push(/<b>([^<]+)/.exec(t.innerHTML)[1] + (/<u>/.test(t.innerHTML) ? '>' : '')); t.onclick(); const r = OB.ev(f, ev, now++); ctx.obMsg({ s: f.ob.s, fin: r.fin }); }
  assert.deepEqual(paths.map(p => p[0]), ['pier_l1', 'pier_l1', 'fishclub']); assert.deepEqual(seen, ['ไปท่าตกปลา>', 'ตกปลาตัวแรก>', 'เอาปลาไปขาย>']); ctx.me.ob = OB.view(a); ctx.obTick(); }
// the goals are over: the goal line leaves (the signs' bar takes over, public/nextgoal.js) and nothing opens over the shop, however long it stays open
const fin = egg => { ctx.obMsg({ s: a.ob.s, fin: true }); vm.runInContext(`OBX.egg = ${!!egg}`, ctx); };
fin(1);
ctx.panel = { kind: 'fishclub' };
now += 45000;
ctx.obTick();
assert.equal(nodes.has('obTrack'), false);
assert.deepEqual([eggs, daily, jobs], [0, 0, 0]);
ctx.panel = null;
ctx.dlgQ = true;
ctx.obTick();
ctx.dlgQ = false;
ctx.obTick();
now += 3400;
ctx.obTick();
assert.deepEqual([eggs, daily], [0, 0]);   // 3.5 s after the town is back
now += 200;
ctx.obTick();
assert.deepEqual([eggs, daily], [1, 0]);   // the egg first; the login gift after it is the HUD's (hud.js)
now += 35000;
ctx.obTick();
assert.deepEqual([eggs, daily], [1, 0]);
nodes.delete('hatchPop');
// no egg yet: the login gift alone, also only after the shop
fin(0);
ctx.panel = { kind: 'fishclub' };
now += 45000;
ctx.obTick();
assert.equal(daily, 0);
ctx.panel = null;
ctx.obTick();
now += 3600;
ctx.obTick();
assert.deepEqual([eggs, daily], [1, 1]);
// nothing to give: no waiting, the signs may come at once
fin(0);
ctx.pendingDaily = null;
ctx.obTick();
assert.equal(vm.runInContext('OBX.rewardAt', ctx), 0);
assert.equal(jobs, 0);   // the first job is one of the signs now, not a button of its own
console.log('ok   onboarding destinations, gifts after the shop, then the way is free for the signs');
