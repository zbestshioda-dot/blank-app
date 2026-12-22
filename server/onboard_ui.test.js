'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const OB = require('./onboard');
const a = { ob: OB.fresh() };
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
  FX: { play() {} }, tr: s => s, esc: s => s, G: {}, me: { career: 'none' },
  panel: null, dlgQ: null, msQ: null, near: null, guide: null, waterNear: false,
  P: new Map(), myId: 1, targetOf: () => null, fishShop: () => 'fishclub', pendingDaily: {},
  nbEggCard() { eggs++; nodes.set('hatchPop', element()); },
  setGuide: (...args) => paths.push(args), jobPick: () => jobs++, showDaily: () => daily++,
};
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
vm.runInContext('OBX.egg = true', ctx);
ctx.panel = { kind: 'fishclub' };
now += 45000;
ctx.obTick();
assert.equal(nodes.get('obTrack').style.visibility, 'hidden');
assert.equal(daily, 0);
assert.equal(eggs, 0);
ctx.panel = null;
ctx.dlgQ = true;
ctx.obTick();
assert.equal(daily, 0);
ctx.dlgQ = false;
ctx.obTick();
assert.equal(nodes.get('obTrack').style.visibility, '');
assert.equal(daily, 0);
now += 13000;
ctx.obTick();
assert.equal(eggs, 1);
now += 35000;
ctx.obTick();
assert.equal(daily, 0);
assert.equal(nodes.get('obTrack').style.visibility, 'hidden');
nodes.delete('hatchPop');
ctx.obTick();
ctx.obTick();
assert.equal(daily, 1);
nodes.get('obTrack').onclick();
assert.equal(jobs, 1);
ctx.obTick();
assert.equal(nodes.has('obTrack'), false);
console.log('ok   onboarding destinations, deferred daily and first job shortcut');
