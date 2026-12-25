'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), guide = require('../server/tguide');
const src = fs.readFileSync(__dirname + '/../server/index.js', 'utf8');
const nav = fs.readFileSync(__dirname + '/../public/navmaps.js', 'utf8');
const work = vm.runInNewContext(nav.slice(nav.indexOf('const CAREER_TARGET'), nav.indexOf('function selfMenu')) + '\nworkTarget', {
  STAFF: [{career:'teacher',st:'school'}], G: {careers:{}}, targetOf: id => id
});
assert.equal(work('detective'), 'staff_detective');
assert.equal(work('teacher'), 'school');
assert.equal(work('office'), 'office');
assert.equal(work('unknown'), undefined);
const a = {x:0,y:0,area:'town',ws:true,login:'a',spouse:{login:'b'}};
const b = {...a,login:'b',x:6,spouse:{login:'a'}};
const near = vm.runInNewContext(src.match(/function spouseNear.*$/m)[0] + '\nspouseNear', {
  accounts:new Map([['b',b]]),lk:p=>p.login,areaId:p=>p.area
});
assert.ok(near(a));
b.x=6.1; assert.ok(!near(a));
b.x=0; b.ws=false; assert.ok(!near(a));
const c = guide.CH.findIndex(ch=>ch.steps.some(s=>s.id==='talk'));
assert.ok(c>=0);
let daily=0;
const f={};
const {folkTalk,folkTalkDesk}=vm.runInNewContext(src.slice(src.indexOf('function folkTalkDesk'),src.indexOf('// 💘 dating'))+'\n({folkTalk,folkTalkDesk})',{
  S3:require('../server/season3'),FOLK_DEF:{n:{id:'n',desk:true}},folkNear:()=>false,areaId:p=>p.area,dist:(p,n)=>Math.abs(p.x-n.x),
  nbEv(){},nxEv(){},  tourHint() { },tgRun:(p,key)=>guide.step(p,key,99,1),folkOf:()=>f,dayKey:()=>1,folkAdd(){},quest:()=>daily++
});
const n={fid:'n',area:'town',x:1};
for(let i=0;i<2;i++){
  a.tg={c,s:{}};
  folkTalkDesk(a,n); folkTalk(a,{...n,x:8}); folkTalk(a,{...n,area:'field'});
  assert.ok(!a.tg.s.talk);
  folkTalk(a,n); assert.ok(a.tg.s.talk);
}
assert.equal(daily,1);
console.log('ok work routes, spouse range, NPC guide and daily credit');
