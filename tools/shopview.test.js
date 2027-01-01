'use strict';
// 🛍️ node tools/shopview.test.js: the shop windows (public/shopview.js): every shop shows its goods, every piece has a name, a picture and a price,
// and nothing dear (10,000 LC up), paid with 💎 or locked can be bought by one tap on the shelf
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const D = require('../server/data'), GR = require('../server/gear'), rd = f => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const pick = (f, re) => { const m = rd(f).match(re); assert(m, `${f}: ${re} is gone`); return m[0]; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const me = { money: 50000, bank: 0, gems: 400, tix: 100, gender: 'm', career: 'chef', furniture: [], vehicles: [], licenses: [], pets: [], outfits: [], rods: ['bamboo'], rodEq: 'bamboo', fishLv: 1, inv: {}, look: {}, wardrobe: {}, health: 90, jobs: [], hown: null };
const G = { items: D.ITEMS, crops: D.CROPS, buffs: {}, gear: { types: GR.TYPES }, careers: D.CAREERS, licenses: D.LICENSES, balloons: D.BALLOONS, outfitDefs: D.OUTFITS, hours: D.HOURS, diseases: D.DISEASES, fishRarity: D.FISH_RARITY, arcade: D.ARCADE, pets: D.PETS, looks: D.LOOKS,
  rods: D.RODS, rodOrder: D.ROD_ORDER, fishing: D.FISHING, cstore: D.CSTORE, tshop: D.TSHOP, pshop: D.PSHOP, sweets: D.SWEETS, shop: { vehicles: D.VEHICLES, furniture: D.FURNITURE, plantIndoor: D.PLANT_INDOOR, hfloors: D.HOME_FLOORS, hwalls: D.HOME_WALLS }, pay: { on: 1 } };
const atlas = JSON.parse(rd('assets/atlas.json')).sprites, chars = JSON.parse(rd('assets/pchar/index.json'));
const ctx = vm.createContext({ G, me, esc, D, atlas: { sprites: atlas, tile: 48 }, CH_ATLAS: { ...chars, rows: chars.at }, console, window: {}, FN: {}, FX: { opts: {} }, TTS_ON: 0, STAFF_AT: {}, TACHIE: new Map(), clockOff: 0, fsWant: '', MSV: null, wd: null, panel: null, performance, B: () => '',
  STN: id => D.STATIONS.find(s => s.id === id), money: n => n.toLocaleString('en-US') + ' LC', clamp: (v, a, b) => Math.max(a, Math.min(b, v)), shade: c => c, unmood: s => s, hoursTxt: () => '', job: c => me.career === c, jgBox: () => '', staffHint: () => '', gearHtml: () => '', foxBox: () => '', maskBox: () => '', buffTxt: () => '',
  foodE: e => e?.energy || 0, eatText: e => e?.hunger ? '+' + e.hunger : '', tr: s => s, picOf: () => '', ofGems: o => o.gems, ofSale: () => false, OF_AURA: {} });
const DROP = require('../server/outfitdrop'); G.outfitDefs = JSON.parse(JSON.stringify(D.OUTFITS)); G.drop = DROP.LIST; ctx.setInterval = () => 0; ctx.CAL_M = Array(12).fill('ม.');
vm.runInContext([rd('dropview.js'), pick('pchar.js', /const islandSheets = .*;/), pick('maskfx.js', /const MASK_OF = '[^']*', MASK_TX = '[^']*'/) + ';', pick('profile.js', /const RAR = \[[^\]]*\];/), pick('pchar.js', /const OUTFIT_SHEET = \{[\s\S]*?\};/), ...['ofName', 'FGRADE', 'ofGrade', 'furnGrade', 'auraOf'].map(n => pick('pchar.js', new RegExp(`const ${n} = .*;`))), ...['SEA_EM', 'seaWait', 'seaHrs', 'seaLeft'].map(n => pick('season.js', new RegExp(`const ${n} = .*;`))), pick('season.js', /const seaOf = [^\n]*;/), pick('season.js', /const SEA_TO = [^;]*;/), pick('interiors.js', /const fbase = .*;/), pick('interiors.js', /const FURN_SPRITE = \{[\s\S]*?\};/), pick('interiors.js', /const furnSpr = .*;/),
  rd('shopview.js'), rd('shoppics.js'), 'this.X={SV_SHOP,SV_MK,SV_LOOK,SV_BIG,svBtn,svCard,svPanel,svPopHtml,svGood,svKind,furnSpr}'].join('\n'), ctx);
const dropAt = t => { ctx.clockOff = t - Date.now(); vm.runInContext('dropSync()', ctx); };
const { SV_SHOP, SV_LOOK, SV_BIG, svBtn, svPanel, svPopHtml, svGood, furnSpr } = ctx.X, un = s => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&'), msgs = h => [...h.matchAll(/data-m="([^"]*)"/g)].map(m => JSON.parse(un(m[1])));
dropAt(DROP.LIST[0].at - 1e3);   // before the first Friday round, whatever day the test runs: its tab shows the same pieces as their own shelves
const file = f => fs.existsSync(path.join(__dirname, '../public', f)); let all = 0; const line = [];
const everything = kind => { const st = D.STATIONS.find(s => s.type === kind)?.id || kind, p = { kind, st }, S = SV_SHOP[kind](p); return { p, S, L: (S.cats?.[0][0] === 'all' ? S.cats.slice(0, 1) : S.cats || [['']]).flatMap(c => S.list(c[0])) }; };
for (const rich of [0, 1]) for (const kind of Object.keys(SV_SHOP)) {
  if (rich) Object.assign(me, { money: 9e9, gems: 9e6, tix: 9e6, hown: { lv: 3 }, licenses: ['driving'] });
  const { p, S, L } = everything(kind); assert(SV_LOOK[kind], `${kind}: no colours`); assert(L.length > 2, `${kind}: only ${L.length} goods`); assert.strictEqual(new Set(L.map(g => g.k)).size, L.length, `${kind}: a piece stands on two shelves`);
  for (const g of L) {
    assert(g.nm && g.nm !== 'undefined', `${kind} ${g.k}: no name`); assert(g.pic, `${kind} ${g.k}: no picture`);
    for (const [, f] of g.pic.matchAll(/src="([^"?]+)/g)) assert(file(f), `${kind} ${g.k}: no picture file ${f}`);
    const [k, id] = [g.k[0], g.k.slice(2)]; if (k === 'f') assert(atlas[furnSpr(id)], `${g.k}: ${furnSpr(id)} is not in the atlas`); if (k === 'v') assert(atlas[`w_${id}_s`], `${g.k}: no side picture`);
    const free = g.own || g.free, price = g.gem || g.tix || g.lc; assert(free || price > 0, `${kind} ${g.k}: no price`);
    const m = msgs(svBtn(g)), buys = m.filter(x => x.t === 'act' && !g.own); if (buys.length) assert(!g.gem && !g.lock && !g.soon && (g.tix || g.lc < SV_BIG), `${kind} ${g.k}: ${g.gem ? '💎' + g.gem : g.lc} goes in one tap`);
    if (!rich && g.lock) assert(!buys.length, `${kind} ${g.k}: locked, yet the shelf sells it`);
    const pop = svPopHtml(p, svGood(p, g.k)); assert(!/undefined|NaN|\[object/.test(pop), `${kind} ${g.k}: ${pop.match(/.{40}(undefined|NaN|\[object).{20}/)?.[0]}`); if (rich && !free && !g.soon) assert(msgs(pop).some(x => x.t === 'act' && x.st === p.st), `${kind} ${g.k}: the closer look has no buy button`);
  }
  const html = svPanel(p); assert(!/undefined|NaN|\[object/.test(html), `${kind}: ${html.match(/.{60}(undefined|NaN|\[object).{20}/)?.[0]}`); if (!rich) { all += L.length; line.push(kind + ' ' + L.length); }
}
// 🍂 outfits of one season: on the shelf all year, sold only while it lasts
for (const [month, look] of [[1, 'h'], [5, 'r'], [9, 'a'], [0, 'w']]) {
  me.date = { month, day: 3 }; const { p, S } = everything('fashion'), sea = Object.entries(D.OUTFITS).filter(([, o]) => o.sea); assert(sea.length >= 4, 'no season outfits');
  for (const [id, o] of sea) { const g = S.list(o.cat).find(x => x.k === 'o:' + id), pop = svPopHtml(p, g), buys = msgs(pop).some(x => x.t === 'act' && x.st === p.st);
    assert.strictEqual(buys, o.sea === look, `${id} in ${look}: buys ${buys}`); assert(/ขายเฉพาะ/.test(pop) && !/undefined|NaN/.test(pop), `${id} in ${look}: no word on its season`); }
}
delete me.date;
// 👗 the outfits of a Friday: nothing before, then a shelf of their own with 12, all in their usual places too
{ const R = DROP.LIST, shelf = () => { const { p, S } = everything('fashion'); return [S.cats.map(c => c[0]), S.list('new').length, S.cats.flatMap(c => c[0] === 'new' ? [] : S.list(c[0])).filter(g => /^o:island/.test(g.k)).length, svPanel(p)]; };
  for (const [t, tab, news, all, word] of [[R[0].at - 1e3, 'casual', 0, 0, 'กำลังมา'], [R[1].at + 1e3, 'new', 12, 24, 'รอบหน้า'], [R[9].at + 8 * 864e5, 'casual', 0, 120, '']]) { dropAt(t); const [c, n, a, h] = shelf(); if (tab === 'new') assert.strictEqual(n, news); assert.strictEqual(c[0], tab); assert.strictEqual(a, all); assert(h.includes(word) && !/undefined|NaN/.test(h)); } dropAt(R[0].at - 1e3); }
console.log(`ok   ${all} goods in ${line.length} shops: ${line.join(', ')}`);
