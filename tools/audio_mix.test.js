'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const src = require('node:fs').readFileSync(__dirname + '/../public/music.js', 'utf8');
const node = () => ({gain:{value:0}, connect(){}, disconnect(){}, start(){}, stop(){}});
const ac = {state:'running',currentTime:1, createGain:node, createBufferSource:node};
const opts = {vol:1, music:true, ambience:true};
const ctx = {NS:{on:false},window:{}, FX:{ctx:()=>ac,opts,scene:(...a)=>ctx.scene=a,play:k=>ctx.cue=k},wd:{},areaOf:()=>({id:'town'}), G:{}, me:{}, myId:1, P:new Map([[1,{x:48,y:33}]]),
  roomOf:()=>null, hgIn:()=>false, $:()=>null, hourNow:()=>8, dlgQ:null};
vm.runInNewContext(src.slice(0,src.indexOf('setInterval(bgmTick')) + '\nthis.mix=BGM;',ctx);
ctx.riverGain = () => .2;
const level = k => ctx.mix.gain[k]?.gain.value || 0;
function settle() {
  for (let i=0;i<120;i++) {
    for(const k of ['morning','atlas','evening','piano','birds','crickets','wind','river']) ctx.mix.buf[k]={sampleRate:24000};
    ctx.bgmTick();
  }
}
settle();
const song=level('morning'), water=level('river');
assert.ok(song>0 && water>0 && level('birds')>0);
ctx.dlgQ={}; settle();
assert.ok(level('morning')<song*.5 && level('river')<water*.6);
ctx.dlgQ=null; settle();
assert.ok(Math.abs(level('morning')-song)<.001);
for(const [hour,k] of [[12,'atlas'],[17,'evening'],[22,'piano']]){
  ctx.hourNow=()=>hour; settle(); assert.ok(level(k)>0);
}
assert.ok(level('crickets')>0 && !level('birds'));
ctx.roomOf=()=>({}); settle();
assert.ok(!level('crickets') && !level('river') && level('piano')>0);
ctx.roomOf=()=>null;ctx.wd.ev={id:'rain'};settle();
assert.equal(ctx.scene[0],'fountain');assert.equal(ctx.scene[1],true);assert.ok(ctx.scene[4]>0);
ctx.P.get(1).x=52;settle();assert.ok(ctx.scene[4]<0);
ctx.me.house=0;ctx.me.pet='cat';ctx.PET_VOICE={cat:'cat'};ctx.roomOf=()=>({rk:'house',house:0});settle();
assert.equal(ctx.scene[0],'roof');assert.equal(ctx.cue,'pet');
ctx.roomOf=()=>null;ctx.inMyDim=()=>true;ctx.me.friends=[{n:'Mint',on:true}];
ctx.P.set(2,{id:2,x:54,y:33,name:'Mint'});ac.currentTime+=4;
opts.liteAudio=true;settle();assert.equal(ctx.cue,'friend');
ctx.cue=null;ac.currentTime+=4;settle();assert.equal(ctx.cue,null);
opts.ambience=false;settle();assert.equal(ctx.scene[1],false);assert.equal(level('river'),0);
opts.vol=0; settle(); assert.equal(level('piano'),0);
console.log('ok music slots, dialogue, water, interiors and mute');
