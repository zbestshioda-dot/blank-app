'use strict';
// Offline comparison. Extract the same handlers as server/town_day.test.js without starting the game.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const D = require('../server/data');
const MIS = require('../server/missions');
const JX = require('../server/jobxp');
const MISFUN = require('../server/misfun'), MISOFF = require('../server/misoffer');
const MP = require('../server/misplay');
const ICUG = require('../server/icugame');
const WPAY = require('../server/workpay');
const src = require('./server_src').src(), HEALTH = fs.readFileSync(require.resolve('../server/act_health'), 'utf8');
function section(start, end, src0 = src) {
  const i = src0.indexOf(start), j = src0.indexOf(end, i + 1);
  assert(i >= 0 && j > i, start);
  return src0.slice(i, j);
}
function simulate() {
  const noop = () => {};
  let seed = 7, clock = 0, cash = 0, xp = 0;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const ST = Object.fromEntries(D.STATIONS.map(s => [s.id, s]));
  const env = { D, MIS, JX, MISFUN, MISOFF, MP, ICUG, WPAY, workRow: () => null, ST, jobXp: JX.jobXp, lvXp: JX.lvXp,
    Math: Object.assign(Object.create(Math), { random }), now: () => clock,
    pick: pool => pool[Math.floor(random() * pool.length)], rnd: (a, b) => a + random() * (b - a),
    clamp: (x, lo, hi) => Math.min(hi, Math.max(lo, x)), standNear: (_, x, y) => [x, y],
    earn: (_, n) => { cash += Math.round(n); return Math.round(n); }, boost: () => 0, isAdmin: () => false,
    addXp: (a, n) => { xp += JX.gain(a.career, env.lvl(a), n); },
    beds: [], need: () => true, cd: () => true, spend: () => true, docLog: noop, hCap: () => 100,
    DZ: { test: { cure: 'test' } }, seer: () => true, areaId: () => 'town', mapOfArea: id => id,
    addItem: noop, addVirtue: noop, ghostQ: [], ghostVer: 0,
    send: noop, feed: noop, markMe: noop, quest: noop, toast: noop, stat: noop, ecoMis: noop, joy: noop, money: String };
  vm.runInNewContext([
    ...['const SPEED =', 'const lvl =', 'const jobPay ='].map(s => section(s, '\n')),
    section('function reachFrom(', 'function misView('),
    section('function misNext(', 'const G_CAR_NAME'),
    section('const EXAM_MS =', '\n'), section('function ghostGive(', 'function ghostTick('),
    'const town = { wdAt: 0 }, H = {', section("'bed.revive bed.treat':", "\n    },", HEALTH), '} };',
    'function treat(a) { return H["bed.revive bed.treat"](a, { a: "treat", tx: "test" }, { idx: 0 }, { wb: 1 }); }',
    section('function jobGame(', '\n}\n') + '\n}',
    'this.lvl = lvl; this.cases = ICUG.CASES; function startCase(a) {',
    section("const l = lvl(a, 'doctor'), base = D.ICU.pay", 'return toast(', HEALTH), '}'
  ].join('\n'), env);
  // Build each route once from the job desk. No twists, exams or story missions.
  const routes = Object.entries(MIS.M).map(([car, defs]) => [car, defs.map(def =>
    env.misBuild({ ...ST['staff_' + car], twAt: 0 }, car, null, def))]);
  const rows = [];
  for (const level of [1, 10, 20, 30, 50]) {
    const total = Array.from({ length: level - 1 }, (_, i) => JX.xpNeed(i + 1)).reduce((a, b) => a + b, 0);
    function measure(car, mode, pace, energy, sample) {
      cash = xp = clock = 0;
      const actor = () => ({ career: car, xp: { [car]: car === 'office' ? 3 * (level - 1) : total } });
      assert.equal(env.lvl(actor()), level);
      let count = 0, at100 = 0;
      while (clock < 1800000) {
        const before = clock;
        const wait = sample(actor(), count);
        if (wait == null) break;
        assert(clock > before && wait >= 0 && cash > 0);
        count++;
        if (energy * count <= 100) at100 = cash;
        clock += wait;
      }
      assert(count && Number.isFinite(cash) && Number.isFinite(xp));
      rows.push({ car, level, mode, pace, count, cash, perMin: +(cash / 30).toFixed(1),
        energy: count * energy, at100, xp: +xp.toFixed(2) });
    }
    for (const frac of [.45, .75]) {
      function finish(a, m) {
        const duration = Math.round(frac * m.limit);
        if (clock + duration > 1800000) return null;
        assert(duration >= m.steps.reduce((s, step) => s + (step.sec || 0) * 1000, 0));
        a.mis = { ...m, t0: clock, i: m.steps.length - 1 };
        clock += duration;
        env.misNext(a);
        return (a.icuNext ?? a.misNext) - clock;
      }
      for (const [car, tasks] of routes) {
        measure(car, 'mission', frac, 5, (a, i) => finish(a, tasks[i % tasks.length]));
      }
      measure('doctor', 'icu', frac, D.ICU.energy, (a, i) => {
        const pick = env.pick;
        env.pick = pool => pool === env.cases ? pool[i % pool.length] : pool[0];
        env.startCase(a);
        env.pick = pick;
        return finish(a, a.mis);
      });
    }
    // Service intervals are assumptions, not the server's NPC spawn rates.
    for (const seconds of [10, 30, 60]) {
      measure('doctor', 'bed', seconds, 8, a => {
        if (clock + seconds * 1000 > 1800000) return null;
        a.exam = { bed: 0, pid: 1, dz: 'test', t: clock };
        env.beds[0] = { id: 1, npc: true, dz: ['test'], health: 50 };
        clock += seconds * 1000;
        env.treat(a);
        assert.equal(env.beds[0], null);
        return 0;
      });
    }
    for (const car of ['shaman', 'brahmin']) {
      measure(car, 'ghost', 120, 0, (a, i) => {
        if (clock + 120000 > 1800000) return null;
        const w = i % D.GHOST.wishes.length;
        Object.assign(a, { ...D.SPAWN, inv: { [D.GHOST.wishes[w][0]]: 1 } });
        env.ghostsW = [{ ...D.SPAWN, area: 'town', id: 1, w }];
        clock += 120000;
        env.ghostGive(a, { id: 1 });
        assert.equal(env.ghostsW.length, 0);
        return 0;
      });
    }
    for (const [k, g] of Object.entries(D.JOBGAMES)) {
      if (!g.career) continue;
      measure(g.career, k, .8, g.energy, a => {
        if (clock + 30000 > 1800000) return null;
        a.jg = { k, t0: clock };
        clock += 30000;
        env.jobGame(a, { k, op: 'end', score: Math.floor(g.max * .8) });
        return a.jgNext[k] - clock;
      });
    }
  }
  return rows;
}
if (require.main === module) {
  const rows = simulate();
  console.log(Object.keys(rows[0]).join(','));
  for (const row of rows) console.log(Object.values(row).join(','));
}
module.exports = simulate;
