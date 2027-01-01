// 🍂 the seasons you can see: which look a month has, how long it stays, every picture on the disk, nothing blocks the way
//   node tools/season.test.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const R = path.join(__dirname, '..'), src = fs.readFileSync(path.join(R, 'public/season.js'), 'utf8'), V = 'SEA, SEA_HAS, SEA_NAME, SEA_SAY, SEA_IC, SEA_RAMP, SEA_DECO, SEA_FALL, SEA_ALT, SEA_TREES, SEA_SNOW, SEA_SHEET, seaFile, seaOf, seaFest, seaTick, SEA_FEST, seaSrc, seaLeft, seaAlt, seaWet, seaStand, seaTick, seaSky';
let shown = [], cleared = 0, said = [], store = {};
const lawn = (x, y) => x > 5 && x < 95 && y > 5 && y < 95;
const box = { SVI: null, NM_IMG: { src: 'stall' }, HQ_IMG: { src: 'x' }, HQ_TINT: new Map(), GATE_IMG: null, WIMG: null, BNIMG: null, TL_IMG: {}, Image: function () { shown.push(this); }, me: { date: { day: 1, month: 0, year: 1 } }, Set, Map, Math, Date: class extends Date { static now() { return 0; } }, clockOff: 0, wd: null, BLDI: new Map(), bldBusy: 0, fallOf: 1, TEXA: null, BANK_IMG: {}, KERB_IMG: {}, G: { areas: [{ id: 'town', x: 0, y: 0, w: 100, h: 100 }, { id: 'toxic', x: 100, y: 0, w: 50, h: 50 }], trees: [[30, 30, 'tree']] }, lawnOpen: lawn,
  hash: (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); }, hqHides: () => false, clearGroundCache: () => cleared++, placeSign: t => said.push(t), lsGet: k => store[k] ?? null, lsSet: (k, v) => { store[k] = v; }, setTimeout: f => f(), $: () => null, FX: { opts: {} }, FX_LOW: false, TOUCH_UI: true, VW: 390, VH: 844, TS: 40, DPR: 1, toast() { } };
vm.createContext(box); vm.runInContext(src + `\nglobalThis.T = { ${V} };`, box); const T = box.T; let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };

ok('twelve months, four looks', () => assert.equal(Array.from({ length: 12 }, (_, m) => T.seaOf(m)).join(''), 'whhhhrrrraww'));
ok('a new look: baked ground cleared once, old pictures gone, one line only when it turns', () => {
  box.me.date.month = 9; box.BLDI.set('tree', { img: {}, ok: true }); box.BLDI.set('bench', { img: {}, ok: true }); T.seaTick(); T.seaTick();
  assert.equal(T.SEA.k, 'a'); assert.equal(cleared, 1); assert(!box.BLDI.has('tree') && box.BLDI.has('bench')); assert.deepEqual(said, []); assert.equal(store.lt_sea, 'a');
  box.me.date.month = 10; T.seaTick(); assert.equal(T.SEA.k, 'w'); assert.deepEqual(said, ['หิมะตกแล้ว']); box.me.date.month = 11; T.seaTick(); assert.equal(cleared, 2); assert.equal(said.length, 1);
});
ok('time left: a whole snow season = 3 game months, across New Year', () => {
  const left = (month, day) => { box.me.date = { month, day, year: 1 }; return T.seaLeft(); };
  assert.equal(left(10, 1), 36); assert.equal(left(0, 1), 12); assert.equal(left(1, 1), 48); assert.equal(left(9, 1), 12); for (let m = 0; m < 12; m++) for (const d of [1, 30]) assert(left(m, d) > 0 && left(m, d) <= 48, m + '/' + d);
});
ok('every picture a look names is there, and none lies unused', () => {
  for (const k of 'hraw') { const dir = path.join(R, 'public/assets/season', k), on = new Set(fs.readdirSync(dir).map(f => f.replace('.webp', ''))); T.SEA.k = k; for (const x of T.SEA_HAS[k]) { assert(on.has(x), k + '/' + x); assert(T.seaSrc(x).startsWith(`assets/season/${k}/${x}.webp?v=`)); } for (const x of on) assert(T.SEA_HAS[k].has(x), 'unused ' + k + '/' + x); assert.equal(T.seaSrc('bench'), ''); }
  assert(fs.existsSync(path.join(R, 'public/assets/season/icons.webp'))); for (const m of ['town', 'housing', 'temple']) for (const k of 'hraw') assert(fs.existsSync(path.join(R, 'public/assets/maps', `${m}_${k}.webp`)), m + k);
});
ok('snowy sheets (gang bases, traffic lights) come up only once loaded, the everyday ones come back after', () => {
  const go = m => { box.me.date.month = m; shown = []; T.seaTick(); return shown; }; go(9); assert.equal(go(10).length, 3); const old = box.HQ_IMG, im = shown.find(q => /gang_hq/.test(q.src)); assert(/season\/w\/gang_hq/.test(im.src)); assert.equal(box.HQ_IMG, old); im.onload();
  const stall = shown.find(q => q.src.includes('season/w/nightmarket_stall')); stall.onload(); assert.equal(box.NM_IMG, stall);
  const late = im, back = go(1).find(q => /gang_hq/.test(q.src)); assert(/^assets\/gang_hq/.test(back.src)); late.onload(); back.onload();
  const normal = shown.find(q => q.src.startsWith('assets/nightmarket_stall')); normal.onload(); stall.onload(); assert.equal(box.NM_IMG, normal); assert.equal(go(3).length, 0);
});
ok('transit shelters and player stalls switch both ways on the map', () => {
  box._trImg = { bus: {}, win: {} };
  box.STALL_IMG = {};
  for (const month of [10, 1]) {
    shown = [];
    box.me.date.month = month;
    T.seaTick();
    for (const [name, current] of [['bus_stop', () => box._trImg.bus], ['win_moto', () => box._trImg.win], ['stalls_map', () => box.STALL_IMG]]) {
      const src = T.seaFile(name);
      assert.equal(src.includes('season/w/'), month === 10);
      const next = shown.find(q => q.src === src);
      assert(next, src);
      next.onload();
      assert.equal(current(), next);
    }
  }
  delete box._trImg;
  delete box.STALL_IMG;
});
ok('a snowy building has the shape of the everyday one, so doors and signs stay put', () => {
  const at = JSON.parse(fs.readFileSync(path.join(R, 'public/assets/atlas.json'))).sprites, size = f => { const b = fs.readFileSync(f), i = b.indexOf('VP8X'); if (i > 0) return [b.readUIntLE(i + 12, 3) + 1, b.readUIntLE(i + 15, 3) + 1]; const l = b.indexOf('VP8L'), v = b.readUInt32LE(l + 9); return [(v & 16383) + 1, (v >> 14 & 16383) + 1]; };
  for (const n of T.SEA_SNOW) { assert(at[n], n); const [w, h] = size(path.join(R, 'public/assets/season/w', n + '.webp')); assert(Math.abs(w / h / (at[n][2] / at[n][3]) - 1) < .035, n + ' ' + w + 'x' + h + ' ' + at[n].slice(2)); }
  const G = n => size(path.join(R, 'public/assets', n + '.webp')).join(); for (const n of ['gang_hq', 'benches', 'watgate', 'temple', 'nightmarket_stall', 'stalls_map']) assert.equal(G('season/w/' + n), G(n)); for (const n of ['traffic_light', 'bus_stop', 'win_moto']) assert.equal(G('season/w/' + n), G('props/' + n));
});
ok('ground pieces come from the season or from the everyday atlas', () => {
  const at = JSON.parse(fs.readFileSync(path.join(R, 'public/assets/atlas.json'))).sprites, has = (k, x) => T.SEA_HAS[k].has(x) || at[x] || x === 'tuft';
  for (const [k, L] of Object.entries(T.SEA_DECO)) for (const [x] of L) assert(has(k, x), k + '/' + x); for (const [k, F] of Object.entries(T.SEA_FALL)) for (const x of Object.values(F)) assert(has(k, x), k + '/' + x); for (const L of Object.values(T.SEA_ALT)) for (const [, x] of L) assert(T.SEA_HAS.h.has(x), x);
});
ok('flowering trees only in the hot season, the same ones for everyone', () => { T.SEA.k = 'r'; assert.equal(T.seaAlt('tree_oak', 5, 5), ''); T.SEA.k = 'h'; const c = {}; for (let i = 0; i < 400; i++) { const a = T.seaAlt('tree_oak', i % 20, i / 20 | 0); assert.equal(a, T.seaAlt('tree_oak', i % 20 + .5, (i / 20 | 0) + .4)); c[a] = (c[a] || 0) + 1; } assert(c.goldtree > 120 && c.flametree > 50 && c[''] > 50, JSON.stringify(c)); assert.equal(T.seaAlt('bench', 1, 1), ''); });
ok('snowmen and stones: on open lawn, apart, off the trees, none in the hot season', () => { T.SEA.k = 'w'; T.seaStand(); const L = T.SEA.st; assert(L.length > 2 && L.length < 40, L.length); for (const q of L) { assert(lawn(q.x | 0, q.y | 0)); assert(q.x < 100); for (const o of L) assert(o === q || Math.hypot(o.x - q.x, o.y - q.y) >= 9); assert(Math.abs(q.x - 30.5) >= 2.5 || Math.abs(30 - q.y) > 1.5); } T.SEA.k = 'h'; T.seaStand(); assert.equal(T.SEA.st.length, 0); });
ok('it rains about half of the rains, snows more than half of the snow, never snows in the heat', () => { const share = k => { T.SEA.k = k; let c = 0; for (let i = 0; i < 2000; i++) c += T.seaWet(i * 24e4) === k; return c / 2000; }; const r = share('r'), w = share('w'); assert(r > .38 && r < .52, r); assert(w > .53 && w < .67, w); T.SEA.k = 'h'; assert.equal(T.seaWet(1), 'h'); box.wd = { ev: { id: 'rain' } }; assert.equal(T.seaWet(1), 'r'); box.wd = null; });
ok('the sky: few pieces, no fill over the screen, off with the switch', () => {
  let p = 0, rect = 0; const C = new Proxy({}, { get: (o, k) => k in o ? o[k] : (...a) => { if (k === 'moveTo') p++; if (/Rect|drawImage/.test(k)) rect++; }, set: (o, k, v) => { o[k] = v; return true; } }); box.ctx = C; T.SEA.try = 'x';
  for (const k of 'hraw') { T.SEA.k = k; p = 0; T.seaSky(0, 0, 1000, { id: 'town' }); assert(p > 0 && p <= 40, k + p); const all = p; box.FX_LOW = true; p = 0; T.seaSky(0, 0, 1000, { id: 'town' }); assert(p > 0 && p <= all / 2 + 1); box.FX_LOW = false; p = 0; T.seaSky(0, 0, 1000, { id: 'toxic' }); assert.equal(p, 0); box.FX.opts.sky = false; T.seaSky(0, 0, 1000, { id: 'town' }); assert.equal(p, 0); box.FX.opts.sky = true; } assert.equal(rect, 0);
});
ok('the map colours in the cutter are the same as the lawn', () => { const py = fs.readFileSync(path.join(R, 'tools/cut_season.py'), 'utf8').match(/^RAMP = (.*?)\s+# =/m)[1].replace(/\(/g, '[').replace(/\)/g, ']').replace(/'/g, '"'); assert.deepEqual(JSON.parse(py), JSON.parse(JSON.stringify(T.SEA_RAMP))); });
ok('Christmas and New Year: it snows on those real days only (Bangkok), the calendar comes back after', () => {
  const D = (y, m, d, h) => Date.UTC(y, m - 1, d, h - 7); assert.equal([D(2026, 12, 23, 23.9), D(2026, 12, 24, 0), D(2026, 12, 26, 23.9), D(2026, 12, 27, 0), D(2026, 12, 30, 23), D(2026, 12, 31, 0), D(2027, 1, 1, 23.9), D(2027, 1, 2, 0), D(2027, 6, 24, 9)].map(t => T.seaFest(t) || '-').join(''), '-xx--nn--');
  let at = D(2026, 12, 26, 23.9); box.Date = class extends Date { static now() { return at; } }; box.wd = { ev: { id: 'rain' } }; box.me.date.month = 6; said.length = 0; T.SEA.try = ''; T.SEA.ft = 0; T.SEA.k = 'r'; T.SEA.m = 6;
  T.seaTick(); assert.equal(T.SEA.k, 'w'); assert.deepEqual(said, ['หิมะตกรับคริสต์มาส']); assert(T.seaWet(1) !== 'r'); at = D(2026, 12, 27, 0.1); T.seaTick(); assert.equal(T.SEA.k, 'r'); assert.equal(T.seaWet(1), 'r'); box.wd = null; box.Date = Date;
});
console.log(`${n} ok`);
