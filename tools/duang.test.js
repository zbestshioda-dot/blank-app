'use strict';
// 🔮 node tools/duang.test.js: ผูกดวง in the fortune tent: one page kept for the whole visit, only the birth weekday comes back, nobody else's message counts
const fs = require('fs'), path = require('path'), vm = require('vm'), A = require('assert'), rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let box = null, made = 0, hear, fresh = 0, pokes = 0; const on = new Set(), inner = {}, frame = { contentWindow: { addEventListener: (k, f) => { inner[k] = f; } } }, btn = { focus() {} };
const el = () => { made++; return { classList: { add: c => on.add(c), remove: c => on.delete(c) }, querySelector: q => q === 'iframe' ? frame : btn }; };
const ctx = vm.createContext({ $: () => box, FX: { play() {} }, FK_V: 1, FN: {}, B: (t, m) => `<button>${t}|${m.fn}</button>`, panel: { kind: 'fortune' }, location: { origin: 'https://town' }, localStorage: {}, poke: () => pokes++, refreshPanel: () => fresh++, focus() {},
  addEventListener: (k, f) => { if (k === 'message') hear = f; }, document: { createElement: el, body: { appendChild: e => { box = e; } } } }); ctx.window = ctx;
vm.runInContext(rd('public/duang.js') + ';this.card=duangCard', ctx);
A(/ผูกดวง ฟรี\|duang/.test(ctx.card()) && !/in Thai/.test(ctx.card())); ctx.LT_LANG = 'en'; A(/in Thai/.test(ctx.card()));
ctx.FN.duang(); frame.onload(); A(on.has('on')); A(/src="\/rerkdee\/\?game=1"/.test(box.innerHTML)); inner.scroll(); A.equal(pokes, 1, 'reading is not being away');
const say = (duang, origin = 'https://town') => hear({ origin, data: { duang } });
say({ wd: 3 }, 'https://evil'); A.equal(ctx.panel.bd, undefined); for (const wd of [-1, 7, 'x', undefined]) say({ wd }); A.equal(ctx.panel.bd, undefined); hear({ origin: 'https://town', data: null });
say({ wd: 3 }); A.equal(ctx.panel.bd, 3); A.equal(ctx.localStorage.lt_bd, 3);
say('close'); A(!on.has('on')); A.equal(fresh, 1); ctx.FN.duang(); A(on.has('on')); A.equal(made, 1, 'the same page again: nothing to type twice'); btn.onclick(); A(!on.has('on'));
const page = rd('rerkdee/app.js'), sent = [...page.matchAll(/postMessage\((.*?), location\.origin\)/g)].map(m => m[1]);   // what leaves the fortune page
A.deepEqual(sent.sort(), ["{ duang: 'close' }", '{ duang: { wd: [0, 1, 2, 3, 4, 5, 6, 3][birthDay(t)] } }']); A(/const guest = parent !== self && /.test(page));
A.equal(rd('public/paneltown.js').split('duangCard()').length - 1, 2, 'before and after the card of the day');
console.log('ok   ผูกดวง in the tent: opens, keeps, closes, tells only the weekday');
