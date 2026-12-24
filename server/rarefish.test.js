'use strict';
// node server/rarefish.test.js — the fish that want a season, a spot, an hour
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const R = require('./rarefish'), D = require('./data');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const day = h => h >= D.CLOCK.dawn && h < D.CLOCK.dusk, ids = Object.keys(R.ITEMS), of = set => ids.filter(k => R.ITEMS[k].set === set);
const ctx = (x, y, h, se, o = {}) => ({ h, day: day(h), se, zone: R.zoneOf(D.areaAt(x, y)?.id, D.waterPool(x, y)), x, y, rain: false, ppe: true, duo: false, ...o });
// every spot of the outdoor maps where a person can stand and cast
const shore = []; for (const id of ['town', 'housing', 'temple', 'toxic']) { const a = D.AREAS.find(q => q.id === id); for (let y = a.y + .5; y < a.y + a.h; y++) for (let x = a.x + .5; x < a.x + a.w; x++) if (!D.blocked(x, y) && D.waterPool(x, y)) shore.push([x, y]); }

T('54 fish: 12 a set, 6 of หิมพานต์, each with its two pictures', () => {
  assert.deepEqual(Object.keys(R.SETS).map(s => of(s).length), [12, 12, 12, 12, 6]); assert.equal(R.HIMMA.length, 6);
  for (const id of ids) for (const d of ['', 's/']) assert.ok(fs.existsSync(path.join(__dirname, '../public/assets/fish', d + id + '.webp')), d + id);
  for (const id of ids) assert.ok(D.ITEMS[id] === R.ITEMS[id] && D.ITEMS[id].spr === 'fish_' + id);
  assert.equal(new Set(Object.values(D.ITEMS).filter(i => i.kind === 'fish').map(i => i.name)).size, Object.values(D.ITEMS).filter(i => i.kind === 'fish').length, 'no two fish of one name');
});
T('not in the everyday tables (so never asked for by an order)', () => { const t = new Set(Object.values(D.FISH).flat().map(r => r[0])); assert.ok(ids.every(k => !t.has(k))); });
T('each of them can be caught: somebody can stand at its spot, at its hour, in its season', () => {
  const lost = ids.filter(id => { const f = R.ITEMS[id], h = f.hr ? f.hr[0] + .5 : f.tod === 'n' ? 22 : 12; return !shore.some(([x, y]) => R.open(f, ctx(x, y, h, f.se ?? 0, { rain: !!f.rain, duo: !!f.duo }))); });
  assert.deepEqual(lost, []);
});
T('each named spot has room for several people', () => { for (const k in R.AT) assert.ok(shore.filter(([x, y]) => R.inside(k, x, y)).length >= 3, k + ' ' + shore.filter(([x, y]) => R.inside(k, x, y)).length); });
T('seasons: ก.พ. hot, มิ.ย. wet, ต.ค. and ม.ค. cool; the cool season is one over New Year', () => {
  assert.deepEqual([0, 1, 4, 5, 8, 9, 11].map(R.seasonOf), [2, 0, 0, 1, 1, 2, 2]);
  assert.equal(R.seasonKey({ month: 11, year: 2600 }), R.seasonKey({ month: 0, year: 2601 })); assert.notEqual(R.seasonKey({ month: 0, year: 2601 }), R.seasonKey({ month: 11, year: 2601 }));
});
T('season, hour, day, rain, PPE, company: each one closes the door', () => {
  const [x, y] = [30, 64], sun = R.ITEMS.ss_sunlion; assert.ok(R.open(sun, ctx(x, y, 12.5, 0))); assert.ok(!R.open(sun, ctx(x, y, 12.5, 1))); assert.ok(!R.open(sun, ctx(x, y, 14, 0)));
  const p = D.STATIONS.find(s => s.id === 'pier_s1'), m = R.ITEMS.tm_meteor; assert.ok(!R.open(m, ctx(p.x, p.y, 22, 0))); assert.ok(R.open(m, ctx(p.x, p.y, 22, 0, { rain: true })));
  const l = R.ITEMS.tm_pair; assert.ok(!R.open(l, ctx(101, 80, 19.5, 0))); assert.ok(R.open(l, ctx(101, 80, 19.5, 0, { duo: true })));
  const g = R.ITEMS.tx_gasmask; assert.ok(R.open(g, ctx(136.5, 72, 12, 0))); assert.ok(!R.open(g, ctx(136.5, 72, 12, 0, { ppe: false })));
  assert.ok(R.open(R.ITEMS.vl_guard, ctx(210, 39.5, 1, 0)) && !R.open(R.ITEMS.vl_guard, ctx(210, 39.5, 12, 0)), '22–04 runs over midnight');
  assert.ok(!of('ss').some(id => R.open(R.ITEMS[id], { ...ctx(206, 77.6, 12.5, 0), zone: 'wat' })), 'no season fish at the temple');
});
T('the piers of the riddles are where the map has them', () => { for (const [k, st] of [['l1', 'pier_l1'], ['l2', 'pier_l2'], ['light', 'pier_s1'], ['north', 'pier_s2'], ['park', 'pier_p'], ['wat', 'merit_t']]) { const s = D.STATIONS.find(q => q.id === st); assert.ok(R.inside(k, s.x, s.y), k); } });
T('a riddle never says place and hour outright, the others need none', () => { for (const id of ids) assert.equal(!!R.ITEMS[id].tip, ['tm', 'hm'].includes(R.ITEMS[id].set), id); });
T('rolls: none out = null; one หิมพานต์ a season; newcomers get no wild ones', () => {
  const [x, y] = [81, 52.2], c = ctx(x, y, 12.5, 0); assert.ok(R.open(R.ITEMS.hm_lion, c)); const all = (o, n = 4000) => { const s = {}; for (let i = 0; i < n; i++) { const r = R.roll(c, o, () => (i + .5) / n); s[r] = (s[r] || 0) + 1; } return s; };
  const a = all({}); assert.ok(a.hm_lion / 4000 > .045 && a.hm_lion / 4000 < .065 && a.null / 4000 > .6, JSON.stringify(a));
  assert.ok(!all({ mine: { hm_lion: '2600.0' }, key: '2600.0' }).hm_lion); assert.ok(all({ mine: { hm_lion: '2599.0' }, key: '2600.0' }).hm_lion);
  assert.ok(Object.keys(all({ max: 3 })).every(k => k === 'null' || R.ITEMS[k].rar <= 3));
  assert.equal(R.roll({ ...c, zone: 'wat', x: 206, y: 77.6 }, {}, () => 0), null);
});
T('the water tells when a secret fish is out, the rarest first, and only once it is remembered', () => {
  const c = ctx(81, 52.2, 12.5, 0); assert.equal(R.sense(c), 'hm_lion'); assert.equal(R.sense(c, { mine: { hm_lion: 'k' }, key: 'k' }), 'tm_pinto'); assert.equal(R.sense(ctx(81, 52.2, 15, 0)), null);
  const a = {}; assert.ok(R.found(a, 'tm_pinto')); assert.ok(!R.found(a, 'tm_pinto')); assert.ok(!R.found(a, 'ss_melon')); assert.deepEqual(a.rf, { s: ['tm_pinto'], m: {} });
});
T('worth about the same: a cast pays at most 1.35× the everyday one in town, 1.5× in the village, 1.8× in the poisoned forest', () => {
  const spots = { lake: [30, 64], sea: [101, 80], park: [81, 52.2], bus: [45.5, 70], light: [105, 61], vil: [210, 39.5], wood: [218, 42], tox1: [154.5, 66], tox3: [130.5, 84], wat: [206, 77.6] };
  const norm = (pool, h, rod) => { let s = 0, v = 0; for (const [id, w0] of D.FISH[pool]) { const it = D.ITEMS[id], r = it?.rar || 1; let w = w0; if (id === null) w = Math.max(5, w - 10) * rod.junk; else if (it.tod && (it.tod === 'd') !== day(h) || it.hr && !(it.hr[0] < it.hr[1] ? h >= it.hr[0] && h < it.hr[1] : h >= it.hr[0] || h < it.hr[1])) continue; else if (r >= 3) w *= rod.luck * (r >= 4 ? rod.luck : 1) ** .5; else if (r === 2) w *= Math.sqrt(rod.luck); s += w; v += w * (it?.base || 0); } return v / s; };
  for (const rod of [D.RODS.bamboo, D.RODS.dragon]) for (const k in spots) for (const se of [0, 1, 2]) {
    let N = 0, V = 0; for (let h = .5; h < 24; h++) { const c = ctx(...spots[k], h, se), pool = D.waterPool(...spots[k]); assert.ok(pool, k); const n = norm(pool, h, rod); let p = 0, v = 0; for (const id of ids) if (R.ITEMS[id].rar < 6 && R.open(R.ITEMS[id], c)) { const q = R.chance(R.ITEMS[id], rod.luck); p += q; v += q * R.ITEMS[id].base; } assert.ok(p < .5, k + ' ' + h); N += n; V += n * (1 - p) + v; }
    const max = /^tox/.test(k) ? 1.8 : /^(vil|wood)/.test(k) ? 1.5 : 1.35; assert.ok(V / N <= max, `${k} season ${se}: ${(V / N).toFixed(2)}`);
  }
});
T('the everyday table: day, night and hours still count, a better rod finds more', () => {
  const n = 3000, run = o => { const s = {}; for (let i = 0; i < n; i++) { const r = R.common(D.FISH.lake, D.ITEMS, o, () => (i + .5) / n); s[r] = (s[r] || 0) + 1; } return s; };
  const noon = run({ h: 12, day: true }), night = run({ h: 23, day: false }); for (const k in noon) assert.ok(k === 'null' || D.ITEMS[k].tod !== 'n', k); for (const k in night) assert.ok(k === 'null' || D.ITEMS[k].tod !== 'd', k);
  const rare = s => Object.keys(s).reduce((t, k) => t + (D.ITEMS[k]?.rar >= 3 ? s[k] : 0), 0); assert.ok(rare(run({ luck: 3.2, junk: .12 })) > 2 * rare(run({}))); assert.ok(run({ junk: .12 }).null < run({}).null / 3);
});
T('goals: a set of its own each, the old ones count the old fish', () => { for (const s in R.SETS) assert.ok(D.FISH_COL.find(g => g.set === s)?.gems === R.SETS[s].gems, s); });
T('a statue for each หิมพานต์, its picture is there', () => { const at = require('../public/assets/atlas.json').sprites; for (const id of R.HIMMA) { const k = R.STATUE(id); assert.ok(D.FURNITURE[k]?.craft && at[D.FURNITURE[k].spr], k); assert.ok(fs.existsSync(path.join(__dirname, `../public/assets/bld/${D.FURNITURE[k].spr}.webp`)), k); } });
