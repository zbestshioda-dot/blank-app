'use strict';
// node tools/marketlink.test.js : 🔗 the buy buttons for missing pieces at the workshop, and the card "somebody wants this" (public/marketlink.js)
const fs = require('fs'), path = require('path'), assert = require('assert'), R = f => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const src = require('./client_src').src(); assert(src.includes('function mkWant()') && src.includes('function mkLack('), 'the part is not in game.js');
let clock = 1e6; const out = { pops: [], sent: [], open: [] };
const E = { me: null, wd: null, panel: null, MK_NET: .92, LOCKS: new Set(), FN: { fkPop: m => out.open.push(m) }, FX: { play() { } }, esc: String, money: n => n + ' LC', itemIco: () => '', bindSpr() { }, stgBlocked: () => false, isOpen: () => true, setTimeout: f => f(), Date: { now: () => clock },
  G: { gear: { mats: { pick: { 4: { in_cu: 2, pt_mine_g: 2 } } } }, items: { in_cu: { name: 'cu', base: 132, kind: 'mat' }, pt_mine_g: { name: 'part', base: 40, kind: 'part' }, bass: { name: 'bass', base: 100, kind: 'fish' }, gshard: { name: 'gem', base: 0, nosell: 1, kind: 'mat' }, gr_pick_3: { name: 'pick', base: 9, kind: 'gear', gt: 'pick', glv: 3 } } },
  mkOf: id => E.wd.mk[id] || {}, mkN: id => E.wd.mk[id]?.n || 0, mkCan: id => { const i = E.G.items[id]; return !!i && !i.nosell && i.base > 0; }, mkNpc: id => E.wd.mk[id]?.npc || 0,
  B: (l, m) => `<button ${JSON.stringify(m)}>${l}</button>`, send: m => out.sent.push(m), openPanel: p => out.open.push(p), popup: (h, b) => { const p = { h, b, isConnected: true }; out.pops.push(p); return p; } };
const X = new Function('E', `with (E) { ${R('marketlink.js').replace("'use strict';", '')}; return { mkLack, mkWant, mkWanted, MKW }; }`)(E);
const next = () => { clock += 60e3; for (const p of out.pops) p.isConnected = false; const n = out.pops.length; X.mkWant(); return out.pops.length > n ? out.pops.at(-1) : null; };

E.me = { inv: { in_cu: 1 }, bids: [] }; E.wd = { mk: { in_cu: { n: 4, best: 150 } } };
let h = X.mkLack([['in_cu', 3], ['pt_mine_g', 2], ['gshard', 1]]);
assert(h.includes('cu ×2') && h.includes('ซื้อ 150 LC') && h.includes('"k":"mkBuy","id":"in_cu","n":2'), 'somebody sells it: buy what is missing'); assert(h.includes('part ×2') && h.includes('"k":"mkBid","id":"pt_mine_g","n":2'), 'nobody sells it: ask for it');
assert(!h.includes('gem'), 'what cannot be traded has no button'); E.me.bids = [{ item: 'pt_mine_g', price: 60 }]; h = X.mkLack([['pt_mine_g', 2]]); assert(h.includes('60 LC') && !h.includes('<button'), 'already asked for: no second order');
assert.strictEqual(X.mkLack([['in_cu', 1]]), '', 'nothing missing, nothing shown'); console.log('ok   missing pieces: buy, ask, already asked');

E.me = { inv: { in_cu: 5 }, bids: [] }; E.wd = { mk: { in_cu: { bp: 200, bn: 9, bt: 3, npc: 40 } } }; let p = next();
assert(p && p.b[0][0] === 'ขาย 3 ชิ้น ได้ 552 LC', 'only as many as are wanted at that price'); p.b[0][2](); assert.deepStrictEqual(out.sent.pop(), { t: 'act', st: 'market', a: 'fill', item: 'in_cu', qty: 3, min: 200, ph: 1 });
p = next(); assert(p, 'sold: the next one is told again'); assert(!next(), 'not sold: the same offer is told once'); E.wd.mk.in_cu.bp = 210; assert(next(), 'a better price is told again');
p.b[1][2](); assert(out.open[0].kind === 'market' && out.open[0].ph === 1 && out.open[1].k === 'mkSell', 'have a look first'); X.MKW.said.clear();
X.mkWant(); clock += 60e3; const n = out.pops.length; X.mkWant(); X.MKW.said.clear(); X.mkWant(); assert.strictEqual(out.pops.length, n, 'one card at a time');
const no = (m, f) => { X.MKW.said.clear(); E.me = { inv: { in_cu: 5 }, bids: [] }; E.wd = { mk: { in_cu: { bp: 200, bn: 9, bt: 9, npc: 40 } } }; E.LOCKS.clear(); E.stgBlocked = () => false; E.isOpen = () => true; f(); assert(!next(), m); };
no('locked', () => E.LOCKS.add('in_cu')); no('you want it yourself', () => E.me.bids = [{ item: 'in_cu', price: 200 }]); no('the shop pays as much', () => E.wd.mk.in_cu.npc = 184); no('needed for your next upgrade', () => { E.me.inv = { in_cu: 2, gr_pick_3: 1 }; });
no('a window is open', () => E.stgBlocked = () => true); no('the market sleeps', () => E.isOpen = () => false); no('a newcomer on the first steps', () => E.me.nb = { done: 0 }); no('the fish club pays more', () => { E.me.inv = { bass: 1 }; E.wd.mk = { bass: { bp: 45, bt: 1, npc: 30, farm: 45 } }; });
console.log('ok   somebody wants this: told once, never what you keep, lock or need');
