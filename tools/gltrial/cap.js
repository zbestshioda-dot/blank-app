// one still of the real square: every picture the game draws on its map canvas, with its place in tiles
const fs=require('fs'),OUT=(process.env.GLT+'/')+process.env.TAG+'.json';module.exports=async p=>{
await p.locator('.festCard button').first().click({timeout:9000}).catch(()=>{});await p.evaluate(()=>{try{window.__lt.closePanel()}catch{}});await p.waitForTimeout(7000);
const r=await p.evaluate(async()=>{
const P=CanvasRenderingContext2D.prototype,d=P.drawImage,cv=document.querySelector('#cv'),L=[],ids=new Map(),pics=[];let on=0;
P.drawImage=function(i,...a){if(on&&this.canvas===cv){const st=new Error().stack.split('\n').slice(2,9).map(x=>(x.match(/at (?:Object\.)?([\w$.]+)/)||[])[1]).filter(Boolean);
 let sx=0,sy=0,sw=i.naturalWidth||i.width,sh=i.naturalHeight||i.height,dx,dy,dw=sw,dh=sh;if(a.length===8)[sx,sy,sw,sh,dx,dy,dw,dh]=a;else if(a.length===4)[dx,dy,dw,dh]=a;else[dx,dy]=a;
 const m=this.getTransform(),pk=window.__lt.pk();let id=ids.get(i);if(id===undefined)ids.set(i,id=ids.size);const k=id+'|'+[sx,sy,sw,sh].map(v=>Math.round(v)).join();let q=pics.findIndex(z=>z.k===k);
 if(q<0){q=pics.length;const c=document.createElement('canvas'),z=Math.min(1,900/Math.max(sw,sh));c.width=Math.max(1,Math.round(sw*z));c.height=Math.max(1,Math.round(sh*z));pics.push({k,u:(d.call(c.getContext('2d'),i,sx,sy,sw,sh,0,0,c.width,c.height),c.toDataURL('image/png'))});}
 const S=m.a;L.push({q,x:(m.e+dx*m.a+dy*m.c),y:(m.f+dy*m.d+dx*m.b),w:dw*m.a,h:dh*m.d,a:this.globalAlpha,o:this.globalCompositeOperation,s:st.slice(0,5)})}return d.call(this,i,...a)};
await new Promise(r=>requestAnimationFrame(()=>{on=1;requestAnimationFrame(()=>{requestAnimationFrame(()=>{on=0;r()})})}));
P.drawImage=d;const pk=window.__lt.pk();return{L,pics,cam:pk.cam,TS:pk.TS,dpr:cv.width/innerWidth,W:cv.width,H:cv.height}});
fs.writeFileSync(OUT,JSON.stringify(r));const c={};for(const e of r.L){const k=e.s.slice(0,3).join('<')+' '+e.o;c[k]=(c[k]||0)+1}console.log('TS',r.TS,'dpr',r.dpr,r.W,r.H,'draws',r.L.length,'pics',r.pics.length,JSON.stringify(r.cam));console.log(Object.entries(c).sort((a,b)=>b[1]-a[1]).map(x=>x.join(': ')).join('\n'));
};
