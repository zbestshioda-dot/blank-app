'use strict';
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const src = fs.readFileSync(require.resolve('../public/daily.js'), 'utf8');
const document = { title: 'Lifetown', hidden: false, addEventListener() {} };
let roll = .1, timer, calls = 0, cancelled = false;
const ctx = { document, console: { info: s => assert.match(s, /year_1996\.dat/) },
  addEventListener() {}, Math: Object.assign(Object.create(Math), {random: () => { calls++; return roll; }}),
  Date: { now: () => 1000 }, clockOff: 50, TTS_ON: 0, myId:1, P:new Map([[1,{}]]), me:{},
  setTimeout(fn, delay) { timer = {fn,delay}; return 1; }, clearTimeout() { cancelled = true; }
};
vm.runInNewContext(src.slice(src.indexOf('// Route 99 secrets'),src.indexOf('// 👻 inside bus 99')), ctx);
const start = Date.UTC(2026,11,17,20,17);
for(const [ms,v] of [[-1,0],[3000,1],[30000,1],[60000,0],[7*3600000,0]]) assert.equal(ctx.sky317(start+ms),v);
for(const [r,title] of [[.1,'สาย 99 ใกล้ถึงแล้ว...'],[.9,'เบาะ 13 ยังว่างนะ']]) {
  roll=r; document.hidden=true; ctx.tab99(); ctx.tab99(); assert.equal(document.title,title);
  document.hidden=false; ctx.tab99(); assert.equal(document.title,'Lifetown');
}
calls=0;
ctx.queueDream99({kind:'jail',until:7050}); assert.equal(calls,0);
roll=.1; ctx.queueDream99({kind:'hosp',until:7050}); assert.equal(timer,undefined);
roll=.099;
for(const kind of ['veg','hosp']){
  ctx.me.down={kind,until:7050,t:1000};
  ctx.queueDream99(ctx.me.down); assert.equal(timer.delay,4000);
  cancelled=false; ctx.queueDream99(null); assert.ok(cancelled);
}
ctx.queueDream99(ctx.me.down);document.hidden=true;timer.fn();
assert.equal(vm.runInNewContext('dream99',ctx),null);
console.log('ok Route 99 console, tab restoration, Bangkok time, chance boundary and interrupted recovery');
const read = name => fs.readFileSync(require.resolve('../'+name+'.js'),'utf8');
const server = require('./server_src').src();
let h=19, day=4, hints=0;
const bar={D:{CLOCK:{dawn:7,dusk:19},hourAt:()=>h,dayAt:()=>day},send:(a,m)=>{assert.equal(m.t,'bar99');hints++}};
vm.runInNewContext(server.slice(server.indexOf('const barStreak99'),server.indexOf('function barAct')),bar);
const guest={},drink=(id='a')=>bar.drink99(guest,id,0);
drink();drink();drink('b');drink('b');assert.equal(hints,0);
day++;h=1;drink('b');drink('b');assert.equal(hints,1);
drink();drink();day++;drink();assert.equal(hints,1);
h=7;drink();h=20;drink();drink();assert.equal(hints,1);drink();assert.equal(hints,2);
const self={id:1,x:1,y:2,of:'',lk:{shirt:'red',pants:'gray'}};
const other={...self,id:2,x:7},ton={id:-3,npc:1,fid:'tonkla',x:1,y:1};
let said=0;
Object.assign(ctx,{P:new Map([[1,self],[2,other],[-3,ton]]),inMyDim:()=>true,performance:{now:()=>100},toast:()=>said++,DEFAULT_LOOK:{}});
ctx.twins99();assert.equal(said,0);
other.x=2;other.au='gold';ctx.twins99();assert.equal(said,0);
delete other.au;other.lk={shirt:'red',pants:'blue'};ctx.twins99();assert.equal(said,0);
other.lk=self.lk;ctx.twins99();ctx.twins99();assert.equal(said,1);
let tick=0,time=0;
const el={addEventListener(){},classList:{add(){},remove(){}}};
Object.assign(ctx,{$:()=>el,G:{},FX:{play:k=>{assert.equal(k,'tick99');tick++}},hhmm:()=> '15:00',hourNow:()=>15,performance:{now:()=>time}});
const hud=read('public/hud');
vm.runInNewContext(hud.slice(hud.indexOf('let clockHits99'),hud.indexOf('function paintCardClock')),ctx);
function hit(){time+=110;ctx.hitClock99({stopPropagation(){}})}
hit();time+=900;for(let i=0;i<12;i++)hit();assert.equal(tick,0);
hit();assert.equal(el.textContent,'03:17');hit();assert.equal(tick,1);timer.fn();assert.equal(el.textContent,'15:00');
console.log('ok bar streak, midnight, changed drink, matching outfits, proximity, clock taps and reset');
