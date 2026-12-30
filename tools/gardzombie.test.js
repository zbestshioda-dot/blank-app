'use strict';
// 🧟 node tools/gardzombie.test.js: the hired gardener (public/gardzombie.js): there only while he is paid, the same way for everybody, never through a wall, never says "ripe", leaves the big button to the garden
const fs = require('fs'), path = require('path'), vm = require('vm'), A = require('assert'), src = fs.readFileSync(path.join(__dirname, '../public/gardzombie.js'), 'utf8');
const YARD = { id: 'yard2', yard: 1, house: 2, spawn: { x: 20, y: 30 } }, said = [], sent = []; let at = { x: 0, y: 0 }, area = YARD, wall = () => false, held = null;
const H = []; H[2] = []; H[7] = {}; H[9] = []; H[10] = {}; H[17] = 0;
const X = vm.createContext({ GSRC: 0, clockOff: 0, wd: { houses: [0, 0, H], ev: null }, me: { house: 2 }, myId: 1, G: { gard: { price: 3000, max: 7 }, shop: { furniture: { gsoil: { tile: 1 } } } }, P: { get: () => at }, areaOf: () => area, STN: () => null, fbase: k => k.split('#')[0], furnPos: (h, k) => h[7][k], yX: () => 0, yY: () => 0,
  yzOpen: () => true, yZone: () => 4, blockedAt: (x, y) => wall(x, y), late: f => f(), Image: function () { }, performance: { now: () => 0 }, tr: x => x, TS: 48, money: n => n + ' LC', heldTool: '', heldNow: () => held, FX: { play() { }, burst() { } }, dialog: o => said.push(o), dialogClose() { }, send: m => sent.push(m) });
vm.runInContext(src.replace("'use strict';", '') + ';this.T={GZ,GZ_T,GZ_BUB,GZ_LINES,GZ_FIVE,gzEnts,gzAt,gzStops,gzNear,gzTalk,gzReport,gzLeft,gzHides}', X); const T = X.T;
const bed = (n, w = 6) => { H[2] = []; H[7] = {}; for (let i = 0; i < n; i++) { const k = 'gsoil#d' + i; H[2].push(k); H[7][k] = [9, 5.5 + i % w, 8 + (i / w | 0)]; } }, ents = () => { const e = []; T.gzEnts(e, () => true); return e.length; };
bed(18); A.equal(ents(), 0, 'not hired: nobody'); H[17] = Date.now() - 5; A.equal(ents(), 0, 'his time is up'); H[17] = Date.now() + 9e6; A.equal(ents(), 1); area = { id: 'town' }; A.equal(ents(), 0, 'only in the yard'); area = YARD;
// a whole round: no jump that is not a dive, always beside the cell he waters
for (const [n, w] of [[18, 6], [1, 6], [0, 6], [60, 12]]) { bed(n, w); const L = T.gzStops(YARD, H); A(L.length >= 2 && L.length <= 10); let p = null, wet = 0;
  for (let t = 0; t < T.GZ_T * 22; t += 100) { const a = T.gzAt(YARD, L, 1e6 * T.GZ_T + t); if (p) A(Math.hypot(a.x - p.x, a.y - p.y) < .3 || a.sink > .8, `jumps with ${n} cells`); if (a.pour >= 0) { wet++; A(Math.abs(Math.abs(a.x - a.w.c[0]) - .95) < 1e-6 && (a.dir === 'right') === a.x < a.w.c[0]); } p = a; } A.equal(wet > 0, n > 0, 'waters only soil'); }
// a wall in the way: he dives, never walks through it nor stands in it
bed(18); wall = x => x > 7.2 && x < 7.8; { const L = T.gzStops(YARD, H); let dive = 0; for (let t = 0; t < T.GZ_T * 22; t += 100) { const a = T.gzAt(YARD, L, 3e6 * T.GZ_T + t); if (a.sink) dive++; if (a.mv) A(!wall(a.x)); } A(dive > 0); } wall = () => false;
// rain: he does not water
X.wd.ev = { id: 'rain' }; { const L = T.gzStops(YARD, H); for (let t = 0; t < T.GZ_T * 3; t += 200) A(T.gzAt(YARD, L, t).pour < 0); } X.wd.ev = null;
// the big button: his only when the bed does not need it
ents(); const g = T.GZ.a; g.sink = 0; at = { x: g.x, y: g.y + .6 }; A(T.gzNear(at, null, 9)); A(T.gzNear(at, { type: 'yfield' }, .2)); held = {}; A.equal(T.gzNear(at, { type: 'yfield' }, .2), null); held = null; X.heldTool = 'wcan'; A.equal(T.gzNear(at, { type: 'yfield' }, .2), null); X.heldTool = ''; A.equal(T.gzNear({ x: g.x + 3, y: g.y }, null, 9), null);
// the talk: the owner can keep him, a visitor can't pay for somebody else's garden
T.gzTalk(); A.equal(said[0].choices.length, 3); said[0].choices[0].fn(); A.deepEqual(JSON.parse(JSON.stringify(sent)), [{ t: 'yfarm', op: 'gard' }]); X.me.house = 1; T.gzTalk(); A.equal(said[1].choices.length, 2); X.me.house = 2; H[17] = Date.now() + 6.5 * 864e5; T.gzTalk(); A.equal(said[2].choices.length, 2, 'seven days at most');
H[10] = { 'gsoil#d1': ['corn', Date.now() - 5, 1] }; A(!/สุก|เก็บได้|เก็บเกี่ยว|พร้อมเก็บ/.test(src.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')) && /ว่างอยู่ 17/.test(T.gzReport(H)));
for (const s of T.GZ_BUB) A(s.length <= 30, 'too long for a bubble: ' + s); for (const f of ['gardz', 'gardz_h']) A(fs.existsSync(path.join(__dirname, `../public/assets/${f}.webp`)));
console.log('ok   the zombie gardener: hired only, one way for everybody, no walls, no ripe news, the garden keeps the big button');
