'use strict';
// 🧭 node tools/itemuse.test.js: "เอาไปทำอะไรได้" in the bag (public/itemuse.js) against the real recipes, crafts and things
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const D = require('../server/data'), GR = require('../server/gear'), rd = f => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const me = { inv: {}, furniture: [], career: 'chef', money: 9e9 }, sent = [];
const G = { items: D.ITEMS, recipes: D.RECIPES, crafts: D.CRAFTS, any: D.ANY, shop: { furniture: D.FURNITURE }, gear: { types: GR.TYPES, smeltN: GR.SMELT_N } };
const pic = n => () => `<${n}>`, ctx = vm.createContext({ G, me, FOLKS: null, WKV: null, panel: {}, FKPOP: {}, FN: {}, LOCKS: new Set(), STARS: new Set(), console, window: {}, clockOff: 0, CV: {},
  esc: s => String(s), svJ: JSON.stringify, B: t => `[${t}]`, send: m => sent.push(m), money: n => n + ' LC', itemIco: pic('ico'), fkPic: pic('face'), fkNm: f => f.name, fkGoM: f => ({ fn: 'folkGo', fid: f.id }), cvPic: pic('furn'), hnPic: pic('hen'), wkFace: pic('wk'),
  wkS: () => ctx.WKV && { id: 'x' }, wkStep: () => ctx.step, wkIds: k => k === 'wood' ? ['wood'] : [], pswTo: () => me.career });
const line = (f, re) => { const m = rd(f).match(re); assert(m, `${f}: ${re} is gone`); return m[0]; };
vm.runInContext([line('cookview.js', /const ckAny = [^\n]*/), line('cookview.js', /const ckHas = [^\n]*/), line('cookview.js', /const ckUses = [^\n]*/), line('craftview.js', /const cvOwn = [^\n]*/), line('craftview.js', /const cvCan = r => [^,]*(?:,[^,]*)*?cvHas\(k\) >= q\)/) + ';',
  'const HNZ = {};', line('henview.js', /const hnFish = [^\n]*/), rd('itemuse.js'), 'this.X = { itUses, itUseHtml }'].join('\n'), ctx);
const { itUses, itUseHtml } = ctx.X, has = (L, w) => L.find(u => u.t.includes(w));

for (const id of Object.keys(D.ITEMS)) for (const u of itUses(id)) { assert(u.p && u.t && u.s && u.m, id); assert(!/undefined|NaN|null/.test(u.t + u.s), `${id}: ${u.t} ${u.s}`); if (u.m.fn === 'guide') assert(D.STATIONS.some(s => s.id === u.m.key), `${id}: no place ${u.m.key}`); }
me.inv = { wood: 99, cloth: 99, shell: 99 }; assert(has(itUses('wood'), 'คราฟของแต่งบ้าน').hot);
const n = D.CRAFTS.filter(r => r.in.wood); me.furniture = n.map(r => r.id); assert(!has(itUses('wood'), 'คราฟ'), 'pieces already owned are not offered again'); me.furniture = [];
assert(has(itUses('mackerel'), 'เมนู'), '"any fish" counts for a plain fish'); assert(!has(itUses('mackerel'), 'โอ่ง'), 'no jar without a home');
me.hown = { lv: 1 }; me.aqSlots = 4; me.aq = []; assert(has(itUses('mackerel'), 'โอ่ง') && has(itUses('mackerel'), 'ตู้ปลา')); me.aq = [1, 2, 3, 4]; assert(!has(itUses('mackerel'), 'ตู้ปลา'), 'the tank is full');
assert.strictEqual(has(itUses('pt_office_y'), 'แลก').m.key, 'workshop'); assert.strictEqual(has(itUses('pt_chef_y'), 'อัปเกรด').m.key, 'toolshop'); assert.strictEqual(has(itUses('pt_mine_y'), 'อัปเกรด').m.key, 'workshop');
// the townsfolk and the story of the week come first
ctx.FOLKS = [{ id: 'a', name: 'แดง', likes: ['wood'], req: { item: 'wood', n: 2, pay: 50 } }, { id: 'b', name: 'ดำ', gave: 1, love: 'wood' }, { id: 'c', name: 'เขียว', gone: 1, love: 'wood', req: { item: 'wood', n: 1, pay: 5 } }];
ctx.WKV = { id: 'x', ph: 'run', me: { g: { wood: 1 } } }; ctx.step = { k: 'give', give: { wood: 3 } };
let L = itUses('wood'); assert.match(L[0].t, /เรื่องของเมือง/); assert.match(L[1].t, /แดงขอ/); assert(L[1].hot); assert.match(L[2].t, /แดงชอบ/); assert(!L.some(u => /ดำ|เขียว/.test(u.t)), 'had a gift today / is away');
ctx.WKV.me.g.wood = 3; ctx.FOLKS[0].req.done = 1; L = itUses('wood'); assert(!has(L, 'เรื่องของเมือง') && !has(L, 'ขออยู่'), 'done = gone');
// three rows, the rest after a tap; the townsfolk are asked for once
ctx.FOLKS[0].req.done = 0; ctx.WKV.me.g.wood = 0; const a = itUseHtml('wood'), b = itUseHtml('wood', 1), rows = h => h.split('<button').length - 1;
assert.strictEqual(rows(a), 3); assert(a.includes('ดูอีก')); assert(rows(b) > 3 && !b.includes('ดูอีก')); assert.strictEqual(sent.length, 1);
ctx.FOLKS = null; ctx.WKV = null; me.furniture = []; me.hown = null; me.aqSlots = 0;
for (const k of ['crop', 'fish', 'part', 'mat']) for (const i of Object.keys(D.ITEMS)) if (D.ITEMS[i].kind === k && D.ITEMS[i].base && !D.ITEMS[i].nosell) assert(itUses(i).length, `${i} has nowhere to go`);
// the closer look of the bag itself draws for everything a bag can hold
Object.assign(ctx, { heldTool: '', heldHead: 0, wd: null, itemGrade: () => 1, rarTag: () => 0, plBag: () => '', plBtn: () => '', eatText: () => '', buffTxt: () => '', atMyHome: () => false, gcOn: () => true });
vm.runInContext(rd('wardrobe.js').match(/FKPOP\.bgIt = [\s\S]*?`; };\n/)[0], ctx); me.hown = { lv: 1 };
for (const i of Object.keys(D.ITEMS)) { me.inv = { [i]: 2 }; if (D.ITEMS[i].kind !== 'gear') assert(ctx.FKPOP.bgIt({ id: i }).includes('ptBig'), i); }
console.log('itemuse ok');
