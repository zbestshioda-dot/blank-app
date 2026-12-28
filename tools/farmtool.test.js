'use strict';
// 🚿⛏️ node tools/farmtool.test.js: which cell the can waters, one press = one swing, the server's echo never plays it twice
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = f => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8'), g = src('garden.js'), cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
let T = 5000; const me = { x: 104.5, y: 56.6, view: 'left' };
const c = vm.createContext({ yX: A => A.x, yY: A => A.y, performance: { now: () => T }, Date: { now: () => 1e6 }, clockOff: 0, myId: 1, me: { house: 3 }, P: new Map([[1, me]]), FTOOL: new Map(), drawArea: { yard: 1, house: 3, x: 100, y: 50 }, panel: null, placing: null, picking: null, Image: function () { }, FX: {}, navigator: {},
  fbase: k => k.split('#')[0], G: { shop: { furniture: { gsoil: { tile: 1 }, gfield: {} } } }, furnPos: (h, k) => h.pos[k], wd: { houses: [] } });
c.wd.houses[3] = { 10: { 'gsoil#1': ['carrot', 2e6, 0], 'gsoil#2': ['carrot', 2e6, 0], 'gsoil#3': ['carrot', 2e6, 1], 'gsoil#4': ['carrot', 5e5, 0], 'gfield#1': ['carrot', 2e6, 0] }, pos: { 'gsoil#1': [9, 3.5, 7], 'gsoil#2': [9, 4.5, 7], 'gsoil#3': [9, 5.5, 7], 'gsoil#4': [9, 4.5, 8], 'gfield#1': [9, 4.5, 6] } };
vm.runInContext(src('digfx.js') + cut(g, 'function waterCell()', 'function heldAct()') + ';this.X = { waterCell, toolGo, toolEcho, digBusy, digPhase, digSoon, DIG_CFG, DIG_MS };', c);
const X = c.X, at = v => { me.view = v; return X.waterCell()?.k; };
assert.strictEqual(at('left'), 'gsoil#1', 'the cell in front');
assert.strictEqual(at('right'), 'gsoil#2', 'front is wet already: the one under the feet');
assert.strictEqual(at('down'), 'gsoil#2', 'ripe in front needs no water'); assert.strictEqual(at('up'), 'gsoil#2', 'the big old bed has its own card');
assert(!X.digBusy()); X.toolGo(0, { x: 103, y: 56 }); assert(X.digBusy()); assert(X.toolEcho({ id: 1, k: 0 }) && !X.toolEcho({ id: 2, k: 0 }) && !X.toolEcho({ id: 1, k: 1 }), 'only the echo of my own swing is skipped');
assert(X.digSoon(103, 56) && !X.digSoon(104, 56)); T += X.DIG_CFG.wind + 40; assert(!X.digSoon(103, 56), 'the soil shows when the blade is down'); assert.strictEqual(X.digPhase(me.id ? me : { id: 1 }).ph, 'impact');
T += X.DIG_MS; assert(!X.digBusy()); assert(X.DIG_MS <= 650, 'a swing never holds you long');
X.toolGo(1, X.waterCell()); assert(X.digBusy()); T += X.DIG_CFG.can.busy + 1; assert(!X.digBusy()); assert(X.DIG_CFG.can.hit * 1100 < X.DIG_CFG.can.busy, 'you see the water land');
c.FTOOL.set(1, [1, T]); assert(!X.digBusy(), 'watering a whole bed from its card does not hold you');
// ✊ toolgrip.js: arms never pull out of the shoulder, both fists lie on the hoe's handle, the hit cell is reached, poses are few (each one is a stored picture)
c.G.items = require('../server/data').ITEMS; vm.runInContext(cut(src('baginfo.js'), 'const farmLevel =', 'const farmIcon ='), c);
c.CH_REF = 96; c.heldTool = 'hoe'; vm.runInContext(src('toolgrip.js') + ';this.G2 = { TG, TG_SH, tgMix, tgPose };', c); const G2 = c.G2;
for (const [t, V] of Object.entries(G2.TG)) for (const v of ['side', 'front', 'back']) for (const k of ['rest', 'act', 'hit']) { const q = V[v][k]; if (!q) continue;
  for (const [h, s] of [['a', 0], ['b', 1]]) { const d = Math.hypot(q[h][0] - G2.TG_SH[v][s][0], q[h][1] - G2.TG_SH[v][s][1]); assert(d < 26, `${t} ${v} ${k}: arm ${h} is ${d.toFixed(0)} px long`); }
  if (t === 'hoe' && k !== 'rest') { const w = V[v].im === 'hoe_left' ? [-Math.cos(q.r), -Math.sin(q.r)] : [-Math.sin(q.r), Math.cos(q.r)], dx = q.b[0] - q.a[0], dy = q.b[1] - q.a[1]; assert(Math.abs(dx * w[1] - dy * w[0]) < 5, `${v} ${k}: the second fist is off the handle`); } }
const hs = G2.TG.hoe.side.hit, tip = 63 - (hs.a[0] - hs.g[0] * G2.TG.hoe.k); assert(tip > 40 && tip < 75, 'the blade reaches the cell in front');
for (const [k, tool] of [[0, 'hoe'], [1, 'can']]) for (const dir of ['left', 'up', 'down']) { const ids = new Set(); c.FTOOL.set(1, [k, T, {}]); const t0 = T; for (; T < t0 + 1000; T += 4) { const p = G2.tgPose({ ...me, id: 1 }, dir); assert(p, 'held all the time'); ids.add(p.id); } assert(ids.size <= 8, `${tool} ${dir}: ${ids.size} pictures`); }
const sheets = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/assets/pchar/index.json'), 'utf8')).at, noUp = [...new Set(Object.keys(sheets).filter(k => k.endsWith(':down0')).map(k => k.split(':')[0]))].filter(o => ['down0', 'up0', 'left0', 'left1', 'left2'].some(f => !sheets[`${o}:r${f}`]));
assert.strictEqual(noUp.join(), '', 'outfits without the raised-arm rows cannot hold the farm tools');
c.FTOOL.clear(); c.heldTool = null; assert.strictEqual(G2.tgPose({ ...me, id: 1 }, 'left'), null); c.heldTool = 'hoe'; assert.strictEqual(G2.tgPose({ ...me, id: 2 }, 'left'), null, 'nobody else holds my hoe');
// 🧰 toolbtn.js: hoe → seeds → can → empty hand → hoe, only what you own; something else in the hand goes to the first tool
const tb = src('toolbtn.js'), N = vm.runInNewContext(cut(tb, 'const TOOLS', 'const toolOwn') + ';toolNext'), all = () => true, no = () => false;
assert.deepStrictEqual(['hoe', 'sd_carrot', 'wcan', '', 'rose'].map(k => N(k, all)), ['seed', 'wcan', '', 'hoe', 'hoe']); assert.deepStrictEqual(['', 'wcan'].map(k => N(k, id => id === 'wcan')), ['wcan', '']); assert.strictEqual(N('rose', no), ''); assert.strictEqual(N('hoe', id => id !== 'seed'), 'wcan');
// 🎒 garden tools go back into the bag only after leaving your own place, not when they were taken out elsewhere, nor in a doorway; other things never by themselves
{ const L = vm.runInNewContext(cut(tb, 'const toolIs', 'const toolYard') + cut(tb, 'const toolLeft', 'const toolAt') + ';toolLeft'), run = (id, w) => { const S = { in: 0, out: 0 }; return [...w].map(h => L(S, id, h === 'h') ? 1 : 0).join(''); };
  assert.strictEqual(run('hoe', 'oooo'), '0000', 'taken out in town: it stays'); assert.strictEqual(run('hoe', 'oohhoohoooo'), '00000000010', 'home, a door, then really gone: once'); assert.strictEqual(run('sd_carrot', 'hooo'), '0001'); assert.strictEqual(run('rose', 'hoooo'), '00000'); assert.strictEqual(run('', 'hooo'), '0000'); }
assert(!/yfarm[^}]*all: 1/.test(g + src('panelhome.js')), 'sowing, watering and picking are cell by cell (user-set 24 Dec)');
// 🌱🧺 the cell a seed goes into / a plant is picked from: in front, else under the feet
Object.assign(c, { panel: null, placing: null, picking: null }); c.wd.houses[3][2] = Object.keys(c.wd.houses[3].pos); delete c.wd.houses[3][10]['gsoil#1'];
vm.runInContext('this.S2 = { soilAt, fillCell, isRipe };', c); const S2 = c.S2; me.view = 'left';
assert.strictEqual(S2.soilAt(q => !q)?.k, 'gsoil#1', 'the empty cell in front'); assert.strictEqual(S2.fillCell()?.k, 'gsoil#1'); assert.strictEqual(S2.fillCell().fill, 1);
me.view = 'down'; assert.strictEqual(S2.soilAt(S2.isRipe)?.k, 'gsoil#4', 'the ripe one in front'); me.view = 'left'; assert.strictEqual(S2.soilAt(S2.isRipe), null, 'nothing ripe in front or underfoot');
console.log('ok farm tools');
