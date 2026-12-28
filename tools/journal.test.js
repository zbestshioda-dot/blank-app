'use strict';
// 📋 node tools/journal.test.js: today's favours window (public/journal.js) — the right shop for every thing a townsperson can ask for, order, shopping list
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const D = require('../server/data'), folk = [...D.FOLK.town, ...D.FOLK.housing, ...require('../server/deskfolk')];
const me = { inv: {} }, G = { items: D.ITEMS, cstore: D.CSTORE, pshop: D.PSHOP, tshop: D.TSHOP };
const ctx = vm.createContext({ G, me, myId: 1, P: new Map([[1, { x: 10, y: 10 }]]), areaOf: () => ({ id: 'town' }), esc: String, money: n => n + ' LC', folkFace: () => "", itemIco: () => "", mkLack: () => "", fkNm: f => f.name, fkPic: () => "", fkTop: () => "", svJ: o => JSON.stringify(o), B: (l, m, c) => `<button class="${c || ''}" data-m='${JSON.stringify(m)}'>${l}</button>`, FOLKS: null });
vm.runInContext(fs.readFileSync(path.join(__dirname, '../public/journal.js'), 'utf8') + ';this.X={reqShop,reqGo,whereGet,reqSort,reqBuy,journalPanel,RQ_TABS}', ctx);
const { reqShop, reqGo, whereGet, reqSort, reqBuy, journalPanel, RQ_TABS } = ctx.X, st = new Set(D.STATIONS.map(s => s.id)); st.add('pier_l1');
for (const w of Object.values(require('../server/folkreq').WANT)) for (const id of [...(w.fish || []), ...(w.part ? [`pt_${w.part}_g`] : [])]) { const it = D.ITEMS[id]; assert.strictEqual(reqShop(id), it.kind, id); assert.strictEqual(reqGo(id), it.kind === 'part' ? 'market' : it.sea ? 'pier_s1' : 'pier_l1', id); }
assert(journalPanel({}).includes('กำลังโหลด'), 'waits for the list');
for (const f of folk) for (const id of [...(f.asks || f.likes), f.love]) if (D.ITEMS[id]) { assert(st.has(reqGo(id)), `${id}: no such place ${reqGo(id)}`); assert(RQ_TABS.some(t => t[0] === reqShop(id)), id); }
for (const [id, k, w] of [['water', 'cs', 'สะดวกซื้อ'], ['malai', 'wat', 'วัด'], ['khaotom', 'wat', 'วัด'], ['popcorn', 'park', 'สวนสนุก'], ['corn', 'farm', 'สวน'], ['kaprao', 'food', 'ร้านอาหาร'], ['py_duck', 'food', 'ตู้คีบ']]) { assert.strictEqual(reqShop(id), k, id); assert(whereGet(id).includes(w), id + ': ' + whereGet(id)); }
const R = (id, item, n, x, done = 0, area = 'town') => ({ id, name: id, x, y: 10, area, req: { item, n, done, pay: 100, title: 't', story: 's' } });
me.inv = { bread: 2, water: 1 };
const L = [R('done', 'bread', 1, 10, 1), R('far', 'corn', 1, 90), R('home', 'corn', 1, 11, 0, 'r_x'), R('near', 'corn', 1, 12), R('some', 'water', 3, 80), R('ready', 'bread', 2, 70)];
assert.strictEqual(reqSort(L, { x: 10, y: 10, area: 'town' }).map(f => f.id).join(), 'ready,some,near,far,home,done', 'ready, started, nearest … helped last');
assert.strictEqual(JSON.stringify(reqBuy(L)), '[["corn",3],["water",2]]', 'what is still missing in all, not what is helped or in the bag');
// a real day: 52 people; the first page is short and nobody is lost between the tabs
ctx.FOLKS = folk.map((f, i) => R(f.id, (f.asks || f.likes).filter(x => D.ITEMS[x])[i % 2], 2, i)); const rows = h => (h.match(/class="jEntry/g) || []).length;
assert.strictEqual(rows(journalPanel({})), 6); const per = RQ_TABS.slice(1).map(t => rows(journalPanel({ tab: t[0] }))); assert.strictEqual(per.reduce((a, b) => a + b), folk.length, 'tabs together = everyone'); assert(Math.max(...per) <= 26, 'longest tab ' + per);
for (const f of ctx.FOLKS) f.req.done = 1; assert(journalPanel({}).includes('ช่วยครบทุกคนแล้ว'));
console.log('ok   favours window: tabs', per.join('+'), '=', folk.length);
