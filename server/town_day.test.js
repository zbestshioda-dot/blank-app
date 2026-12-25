'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const D = require('./data');
const src = require('node:fs').readFileSync(require.resolve('./index'), 'utf8');
const HEALTH = require('node:fs').readFileSync(require.resolve('./act_health'), 'utf8');
function section(start, end, src0 = src) {
  const i = src0.indexOf(start), j = src0.indexOf(end, i + 1);
  assert(i >= 0 && j > i, start);
  return src0.slice(i, j);
}
const ST = Object.fromEntries(D.STATIONS.map(s => [s.id, s]));
const FOLK_DEF = Object.fromEntries([...D.FOLK.town, ...D.FOLK.housing].map(f => [f.id, f]));
const FLIFE = require('./folklife');
let hour = 0, day = 0;
const clock = { D: { ...D, dayAt: () => day }, ST, FOLK_DEF, FLIFE, now: () => 0, folkNm: d => d.name.replace(/\s*\(.*$/, ''), hourNow: () => hour };
for (const x of require('./deskfolk')) FOLK_DEF[x.id] ||= x;
vm.runInNewContext(section('const hhmm =', '\n') + '\n' + section('const folkSched =', 'function folkGoAway('), clock);
const en = { window: { LT_EN: {} } };
vm.runInNewContext(require('node:fs').readFileSync(require.resolve('../public/lang_en'), 'utf8'), en);
const missing = new Set();
for (day = 0; day < 2; day++) for (const def of [...D.FOLK.town, ...D.FOLK.housing]) {
  const n = { fid: def.id, sched: def.sched, home0: D.FOLK.town.includes(def) || def.id === 'choei' ? 'town' : 'housing' };
  for (hour = 0; hour < 24; hour++) {
    const plan = clock.folkPlan(n);
    assert.match(plan.time, /^([01]\d|2[0-3]):00$/);
    assert.notEqual(plan.activity, clock.folkDoing(n), def.id + ' at ' + hour);
    for (const label of [plan.activity, clock.folkDoing(n)]) if (!en.window.LT_EN[label]) missing.add(label);
    if (hour === 23) assert.equal(parseInt(plan.time, 10), (FLIFE.plan(def.id, day) || def.sched)[1][0]);
  }
}
assert.deepEqual([...missing], []);
console.log('ok   current and next activities for 9 residents over 24 hours, midnight rollover and translations');

const noop = () => {};
let got = 0;
const ctx = { D, ST, areaId: a => D.areaAt(a.x, a.y)?.id, markMe: noop, toast: noop, quest: noop,
  WPAY: require('./workpay'), DOCR: require('./docrun'), FX0: noop, ecoMis: noop, starWalk: noop, workRow: () => null, stat: noop, joy: noop, workPart: noop, money: String, earn: (a, n) => { got += n; return n; }, tier: () => 0, wellbeing: () => 1 };
vm.runInNewContext(section('function deliveryReached(', 'function doctorTick(') + '\nthis.destinations = DOC_DESTS;', ctx);
const t = Date.now(); day = D.dayAt(t);
const courier = { ...D.SPAWN, docjob: { day, dest: 'market', pay: 100 } };
ctx.officeTick(courier, t, 10);
assert.equal(got, 0);
assert(courier.docjob);
Object.assign(courier, { x: ST.market.x, y: ST.market.y });
ctx.officeTick(courier, t, 10);
ctx.officeTick(courier, t, 10);
assert.equal(got, D.JOB_PAY_MUL * 100);
assert.equal(courier.docjob, null);
for (const dest of ctx.destinations) {
  assert(ctx.deliveryReached(dest, dest), dest.id);
  if (dest.bld) assert(ctx.deliveryReached(D.ROOMS.find(r => r.bld === dest.bld).exit, dest), dest.id);
  for (let level = 1; level <= D.OFFICE_WAGE.length; level++) {
    const worker = { ...D.SPAWN, lastDoc: null };
    Object.assign(ctx, { now: () => t, hourNow: () => 10, depressed: () => false, spend: () => true,
      pick: pool => pool.find(s => s.id === dest.id), lvl: () => level });
    ctx.docPickup(worker);
    const base = worker.docjob.pay;
    assert(Number.isSafeInteger(base) && base > 0);
    got = 0;
    worker.docjob.t -= 6e5;   // walked there: the ceiling for fast cars does not cut it
    ctx.officeTick({ ...worker, x: dest.x, y: dest.y }, t, D.SHIFT.end);
    assert.equal(got, D.JOB_PAY_MUL * base * D.SHIFT.otMul);
  }
}
console.log('ok   market requires arrival, single payment, office routes × levels', ctx.destinations.length * D.OFFICE_WAGE.length);

// Gross per active real hour. Equal visits, no buffs, tips, taxes, breaks or daily soft cap.
Object.assign(ctx, { now: () => t, hourNow: () => 10, depressed: () => false, spend: () => true, ICUG: require('./icugame'),
  earn: (_, n) => { got += Math.round(n); return Math.round(n); },
  boost: () => 0, feed: noop, send: noop, addXp: noop, workPart: noop, JX: { misXp: noop },
  MISFUN: { stars: () => 2, tip: () => 0, starWhy: () => '' }, standNear: (_, x, y) => [x, y] });
vm.runInNewContext([
  section('const SPEED =', '\n'), section('function routeTo(', 'const HAIRS ='),
  section('const jobPay =', '\n'), section('function icuCase(', 'function misView('),
  section('function misNext(', 'const G_CAR_NAME'),
  'this.speed = SPEED; this.cases = ICUG.CASES; function startCase(a) {',
  section("const l = lvl(a, 'doctor'), base = D.ICU.pay", 'return toast(', HEALTH), '}'
].join('\n'), ctx);
const exit = D.ROOMS.find(r => r.bld === 'office').exit;
const inside = Math.hypot(exit.x - ST.office.x, exit.y - ST.office.y);
const walk = ctx.destinations.map(s => {
  const path = ctx.routeTo(ST.door_office, [s.x, s.y], 'town');
  assert(path?.length, s.id);
  return 2 * (path.length + inside) / ctx.speed;
});
function hourly(pay, seconds) {
  assert(pay > 0 && seconds > 0);
  return Math.round(3600 * pay / seconds);
}
for (let level = 1; level <= D.ICU.pay.length; level++) {
  ctx.lvl = () => level;
  ctx.now = () => t;
  got = 0;
  for (const dest of ctx.destinations) {
    ctx.pick = pool => pool.find(s => s.id === dest.id);
    const a = {};
    ctx.docPickup(a); a.docjob.t -= 6e5;
    ctx.officeTick(Object.assign(a, { x: dest.x, y: dest.y }), t, 10);
    assert.equal(a.docjob, null);
  }
  const office = [5, 15].map(delay => hourly(got, walk.reduce((sum, sec) => sum + sec + delay, 0)));
  const icu = [.45, .75].map(frac => {
    let elapsed = 0;
    got = 0;
    for (const def of ctx.cases) {
      const a = { career: 'doctor' };
      ctx.pick = pool => pool === ctx.cases ? def : pool[0];
      ctx.now = () => t;
      ctx.startCase(a);
      const m = a.mis;
      const duration = Math.round(frac * m.limit);
      assert(duration >= m.steps.reduce((sum, s) => sum + (s.sec || 0) * 1000, 0));
      m.i = m.steps.length - 1;
      ctx.now = () => t + duration;
      ctx.misNext(a);
      assert.equal(a.icuNext, t + duration + D.ICU.next);
      elapsed += (a.icuNext - t) / 1000;
    }
    return hourly(got, elapsed);
  });
  assert(office[0] > office[1] && icu[0] > icu[1]);
  console.log('Lv', level, 'office 5s/15s', ...office, 'ICU 45%/75%', ...icu);
}
