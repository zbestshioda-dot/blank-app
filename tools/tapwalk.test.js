'use strict';
// 👆 going somewhere by itself round the town lake, on foot, on a motorbike and in a car, with the page's own planner and movement code
// (bug 26 Dec: a car was led along the water's edge, where its body doesn't fit, and got stuck on the right side of the lake every time)
const fs = require('fs'), path = require('path'), D = require('../server/data'), root = path.join(__dirname, '../public/');
const src=fs.readFileSync(root+'tapwalk.js','utf8'),A=D.AREAS.find(a=>a.id==='town');
const wf=src.slice(src.indexOf('function walkTo('),src.indexOf('// 👣 a townsperson')),as=src.slice(src.indexOf('function autoStep('),src.indexOf('// talk to the nearest'));
const ml=fs.readFileSync(root+'mainloop.js','utf8'),i0=ml.indexOf('      const r2 = v =>'),i1=ml.indexOf('      m.f = Math.round(((Math.atan2',i0);const mv=ml.slice(i0,i1);
const extra=src.includes('const rideWet')?src.slice(src.indexOf('const rideWet'),src.indexOf('// who = the',src.indexOf('const rideWet'))):'';
// what stops a player, with the page's own code: closed tiles + the feet of small things (public/posts.js)
const Gm={radius:D.RADIUS,map:{w:D.W,posts:D.POSTS.view()}},PO=new Function('G','wkHides',fs.readFileSync(root+'posts.js','utf8')+';return {postOpen,postHit}')(Gm,()=>false);
const solid=(x,y)=>{x=Math.floor(x);y=Math.floor(y);const c=D.TILES[y]?.[x];return(c===undefined||D.SOLID.includes(c))&&!PO.postOpen(x,y)},R0=D.RADIUS,blockedAt=(x,y)=>solid(x-R0,y-R0)||solid(x+R0,y-R0)||solid(x-R0,y+R0)||solid(x+R0,y+R0)||PO.postHit(x,y,R0);
const veh=D.VEHICLES;let T=0;
function run(sx,sy,gx,gy,ride,A0=A){const m={x:sx,y:sy,rx:sx,ry:sy};let gone=0;const later=[];
 const E={P:new Map([[1,m]]),myId:1,areaOf:()=>A0,roomOf:()=>null,me:{ride,speed:1},G:{map:{w:576},speed:D.SPEED||3,run:{mul:1.5},shop:{vehicles:veh},props:D.PROPS,stations:D.STATIONS},running:false,blockedAt,solid,postHit:(x,y)=>PO.postHit(x,y,R0),tileAt:(x,y)=>D.TILES[y]?.[x],gateShut:()=>false,STN:()=>null,FX:{ring(){}},autoPath:null,performance:{now:()=>T},toast:t=>{gone=t},setTimeout:(f,ms)=>later.push([T+ms,f]),swimming:()=>false,nearPoolW:()=>false,poolDeep:()=>0,inPoolW:()=>false,dt:.016,mdt:.016,whoStep:()=>false,Math};
 const F=new Function('E','m',`with(E){${extra};${wf};${as};
 return {go:(x,y)=>walkTo(x,y),step:()=>{const x0=m.x,y0=m.y;let st=autoStep(m,.016);if(!st)return;let [dx,dy]=st;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}const rv=me.ride?G.shop.vehicles[me.ride]:null,sp=G.speed*(rv?rv.speed:1)*.016;if(l>.01){${mv}}
 if(autoPath){const d=Math.hypot(m.x-x0,m.y-y0);autoPath.stuck=d<sp*.3?autoPath.stuck+.016:0}}}}`)(E,m);
 F.go(gx,gy);for(let i=0;i<6000&&E.autoPath;i++){T+=16;F.step();for(let k=later.length;k--;)if(later[k][0]<=T)later.splice(k,1)[0][1]()}
 return {gone,x:+m.x.toFixed(1),y:+m.y.toFixed(1),d:+Math.hypot(m.x-gx,m.y-gy).toFixed(1)}}
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const car = Object.keys(veh).find(k => veh[k].kind === 'car'), to = ['fishclub', 'win_lake', 'sweets', 'door_bakery', 'pier_l1', 'pier_l2'].map(id => D.STATIONS.find(s => s.id === id)).filter(Boolean);
ok(to.length > 4 && car && veh.cub, 'places and rides are there');
for (const [ride, nm] of [['', 'on foot'], ['cub', 'motorbike'], [car, 'car']]) for (const [x, y] of [[41.9, 62.6], [47, 72], [15, 62]]) {
  const L = to.filter(s => !(ride === car && /^pier/.test(s.id))), R = L.map(s => [s.id, run(x, y, s.x, s.y, ride)]).filter(([, r]) => r.gone || r.d > 1.6);
  ok(!R.length, `${nm} from ${x},${y}` + R.map(([id, r]) => ` | ${id}: stopped at ${r.x},${r.y}`).join(''));
}
{ const r = run(47, 72, 37, 67.2, car); ok(!r.gone && Math.hypot(r.x - 37, r.y - 64.5) < 1.6, 'a car stops where the pier begins'); }
// all over town and the village on foot: everybody gets there, round the posts, trees and bins
for (const id of ['town', 'housing']) { const a = D.AREAS.find(x => x.id === id), L = D.STATIONS.filter(s => s.area === id && s.x > 0 && /^(door|gate|trash|seat|neigh|capsule|shop)$/.test(s.type) && !blockedAt(s.x, s.y + .6)); let n = 0, late = [];
  for (let i = 0; i + 7 < L.length; i += 1) { const p = L[i], q = L[(i * 5 + 7) % L.length]; if (Math.hypot(p.x - q.x, p.y - q.y) < 4 || Math.hypot(p.x - q.x, p.y - q.y) > 38) continue; n++; const r = run(p.x, p.y + .6, q.x, q.y + .6, '', a); if (r.gone || r.d > 1.2) late.push(`${r.gone ? 'GONE ' : ''}${p.id}→${q.id} at ${r.x},${r.y}`); }
  ok(n > 5 && !late.length, `${id}: ${n} walks ` + late.join(' | ')); }
// one window's look must not fall on another's (26 Dec: the job poster's .sfP squeezed the ranking, the job board and the lifebook posts)
const dir = path.join(__dirname, '../public/css'), cls = f => new Set((fs.readFileSync(path.join(dir, f), 'utf8').match(/\.sf[A-Z]\w*/g) || [])), mine = cls('staffview.css');
const both = fs.readdirSync(dir).filter(f => /\.css$/.test(f) && f !== 'staffview.css').flatMap(f => [...cls(f)].filter(c => mine.has(c)).map(c => ` ${c} (${f})`));
ok(mine.size && !both.length, 'the job poster shares no class name with another window' + both.join(''));
ok(/ssE\('\.ssOp'\)\.classList\.remove\('done'\)/.test(fs.readFileSync(path.join(__dirname, '../public/storyscene.js'), 'utf8')), 'a new story scene: its choices can be tapped again');
// a goal tapped again from 1.3-2 tiles away: "you are there" came before the walk was planned and nobody moved (28 Dec, a newcomer in front of ลุงจุก)
{ const nav = fs.readFileSync(root + 'navmaps.js', 'utf8'), cut = nav.slice(nav.indexOf('function setGuide('), nav.indexOf('// the next point to walk to')) + nav.slice(nav.indexOf('function drawGuide('), nav.indexOf('\n}', nav.indexOf('function drawGuide(')) + 2);
  const at = d => { const none = () => {}, E = { guide: null, autoNav: false, autoPath: null, P: new Map([[1, { x: 10, y: 10 + d }]]), myId: 1, STN: () => ({ r: 1.3 }), targetOf: () => ({ x: 10, y: 10, label: '' }), nextHop: (m, g) => ({ ...g, final: true }), STAFF_AT: {}, window: {}, FX: { play: none }, toast: none, paintNav: none, placeLog: none, wayArrow: none, navTell: none };
    const F = new Function('E', `with(E){${cut};return { setGuide, drawGuide }}`)(E); F.setGuide('k', true, true); F.drawGuide(0, 0, 0); const walks = !!(E.guide && E.autoNav); E.autoPath = {}; F.drawGuide(0, 0, 0); return [walks, !E.guide]; };
  ok(at(1.5)[0] && at(1.9)[0], 'a goal tapped from 1.5 and 1.9 tiles away: the walk is planned'); ok(at(1.9)[1], 'and the arrow goes once the way is known'); ok(!at(1)[0], 'standing there already: no walk'); }
process.exit(bad ? 1 : 0);
