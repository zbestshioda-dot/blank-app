'use strict';
// 📔 the town book on the page (public/tour.js): every stamp has its picture and somewhere to go, the next one is a sensible pick, full rows are told once. Run: node tools/tour_ui.test.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const R = f => path.join(__dirname, '..', f), src = fs.readFileSync(R('public/tour.js'), 'utf8'), all = require('./client_src').src(), TR = require('../server/tour'), D = require('../server/data');
const ok = m => console.log('ok   ' + m);
// ---- somewhere to go
const own = new Set([...src.slice(src.indexOf('function tbWalk'), src.indexOf('Object.assign(FN')).matchAll(/case '(\w+)'/g)].map(m => m[1])), ids = new Set(D.STATIONS.map(s => s.id));
for (const k of TR.KEYS) { const at = TR.STAMPS[k].at; assert(own.has(k) || at === 'lotto' || ids.has(at), `${k}: nowhere to go (${at})`); assert(!own.has(k) || !at, `${k} has a place and a case of its own`); }
for (const k of own) assert(TR.STAMPS[k], `a case for a stamp that is gone: ${k}`);
ok('every stamp leads somewhere');
// ---- pictures: the sheets are cut in the order of the rows
assert(/^keys = .*server\/tour|ROWS/m.test(fs.readFileSync(R('tools/cut_tour.py'), 'utf8')), 'cut_tour.py reads its order from server/tour.js');
for (const f of ['tour', 'tour_n', 'phapp2/tour']) assert(fs.existsSync(R(`public/assets/${f}.webp`)), f + '.webp is missing: python3 tools/cut_tour.py');
assert.strictEqual(TR.KEYS.length, 24); assert(all.includes("case 'tour': return tourPanel()") && all.includes("case 'tour': tbMsg(m)") && all.includes("{ fn: 'openTour' }"));
ok('24 pictures, the window, the phone app');
// ---- the page's own rules
const said = [], FKPOP = {}, FN = {}, ctx = vm.createContext({ FKPOP, FN, window: {}, performance, setInterval() { }, tr: x => x, gainText: t => said.push(t), me: { money: 0, tour: { s: {}, r: [], op: 1 } }, G: { tour: TR.book() }, P: new Map(), FX: { play() { } }, assert });
vm.runInContext(src.replace(/^'use strict';/, '') + ';Object.assign(globalThis, { tbNext, tbOwed, tbNew, tbMsg, tbHas });', ctx);
const s = L => { ctx.me.tour.s = Object.fromEntries(L.map(k => [k, 0])); };
assert.strictEqual(TR.STAMPS[ctx.tbNext()].min || 0, 0, 'no money: something free first');
s(['fish', 'job', 'market', 'uni']); assert.strictEqual(ctx.tbNext() !== 'lotto', true, 'a ticket you cannot pay for is not the pick'); ctx.me.money = 5000; assert.strictEqual(ctx.tbNext(), 'lotto', 'the row nearest to full comes first');
s(TR.KEYS.filter(k => k !== 'car')); ctx.me.money = 0; assert.strictEqual(ctx.tbNext(), 'car', 'only a dear one left: still told'); s(TR.KEYS); assert.strictEqual(ctx.tbNext(), undefined);
s(TR.ROWS[2][1]); assert.deepStrictEqual([...ctx.tbOwed()], [2]); assert(ctx.tbNew()); ctx.me.tour.r = [2]; assert(!ctx.tbNew()); s(TR.KEYS); ctx.me.tour.r = [0, 1, 2, 3, 4, 5]; assert.deepStrictEqual([...ctx.tbOwed()], [6], 'the whole book');
ok('what next, what is owed');
s(['fish', 'job']); ctx.tbMsg({ got: ['pray'] }); assert(said.length === 1 && /ไหว้พระ/.test(said[0]) && /3\/24/.test(said[0]), said.join());
said.length = 0; ctx.me.tour.s = { fish: 0, job: 0, market: 0, lotto: 5 }; ctx.tbMsg({ got: ['lotto'] }); assert(said.length === 1 && /ครบแถว/.test(said[0]), 'a full row is said instead: ' + said.join());
said.length = 0; s(['fish']); ctx.tbMsg({ got: ['pray', 'claw', 'arcade'] }); assert(said.length === 1 && /3 ดวง/.test(said[0]) && /4\/24/.test(said[0]), 'many at once: one line');
ok('one line for a new stamp');
