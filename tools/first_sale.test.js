'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const NBM = require('../server/newbie');
const hud = fs.readFileSync('public/hud.js', 'utf8');
const gang = fs.readFileSync('public/gang.js', 'utf8');
const server = fs.readFileSync('server/index.js', 'utf8');
const me = { nb: { v: 2, p: [1,1] }, inv: { rare: 3, gift: 1, bass: 2, crop: 1 } };
const items = { rare: {kind:'fish',base:500}, gift:{kind:'fish',nosell:true,base:100},
  bass:{kind:'fish',base:50,name:'Bass'}, crop:{kind:'crop'} };
const ctx = { me, G:{items}, LOCKS:new Set(['rare']), wd:{mk:{bass:{farm:20}}}, window:{LT_LANG:'en'},
  B:(text,m) => text + JSON.stringify(m), money:String, esc:String, itemIco:()=>'', rarTag:()=>'', hoursTxt:()=>'' };
vm.runInNewContext([
  hud.slice(hud.indexOf('function nbActive'), hud.indexOf('function nextThaiMidnight')),
  hud.slice(hud.indexOf('function nbSalePending'), hud.indexOf('// 🥚 the newcomer')),
  "function shop(p={}) {const st='club'; switch('fishclub'){",
  gang.slice(gang.indexOf("case 'fishclub':"), gang.indexOf("case 'balloon':", gang.indexOf("case 'fishclub':"))),
  '}}'
].join('\n'),ctx);
assert.match(ctx.shop(), /"st":"club","a":"sell","item":"bass","qty":1/);
assert.match(ctx.shop(), /Sell 1 · Bass · ~20/);
ctx.LOCKS.add('bass');
assert.doesNotMatch(ctx.shop(), /nbSaleOffer/);
ctx.LOCKS.clear();
assert.match(ctx.shop({fsel:'bass'}), /"item":"bass","qty":1/);
me.nb.p[2]=1;
assert.doesNotMatch(ctx.shop(), /nbSaleOffer/);
me.nb=null;
assert.doesNotMatch(ctx.shop(), /nbSaleOffer/);

// Run actual sale branches with a synthetic inventory and a fixed price.
const first = server.indexOf("case 'fishclub.sellall':");
const end = server.indexOf('\n    }',server.indexOf("case 'fishclub.sell':",first));
const sale = { NBM, D:{ITEMS:items}, now:()=>3000, cd:()=>true, FISH_RATE:.45,
  npcBuyPrice:()=>20, quest(){}, stat(){}, toast(){}, money:String, earn:(a,n)=>n,
  market:{bass:{mult:1},crop:{mult:1}}, wdAt:0, markMe(){}, addItem:(a,id,n)=>a.inv[id]+=n };
vm.runInNewContext("function sell(a,m,k){const s={type:k.split('.')[0]};switch(k){"+server.slice(first,end+6)+'}}',sale);
const a={nb:NBM.start(1000),inv:{bass:2,crop:1}};
sale.sell(a,{item:'crop',qty:1},'farmbuy.sell');
assert.equal(a.nb.ev.fishSale,undefined);
sale.sell(a,{item:'bass',qty:1},'fishclub.sell');
assert.equal(a.inv.bass,1);
assert.equal(a.nb.ev.fishSale,3000);
a.nb=NBM.start(1500);
sale.sell(a,{},'fishclub.sellall');
assert.equal(a.inv.bass,0);
assert.equal(a.nb.ev.fishSale,3000);
console.log('ok first sale, locks, selected fish, single and bulk sale tracking');
