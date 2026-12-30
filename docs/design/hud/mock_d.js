const S='/tmp/claude-0/s/008547869741/scratchpad/hud/';
const A='assets/nlt/act/',N='assets/nlt/',H='assets/hud/';
const im=(s,w,st='')=>`<img src="${s}.webp" style="width:${w}px;height:${w}px;object-fit:contain;${st}">`;
const bar=(ic,v,c)=>`<div class="br">${im(H+ic,17)}<span><i style="width:${v}%;background:${c}"></i></span><em>${v}</em></div>`;
const btn=(cls,ic,l,st)=>`<div class="bt ${cls}" style="${st}">${ic}${l?`<small>${l}</small>`:''}</div>`;
const ring=(l,t,w,c)=>`<div class="ab" style="left:${l}px;top:${t}px;width:${w}px;height:${w}px;border-radius:50%;background:conic-gradient(${c} 0 42%,#d9c39a 42%)"></div>`;const E='#e0a92e',F='#dd7f35',HP='#cf4238';
const base=`.mk{position:fixed;inset:0;z-index:2147483000;font-family:var(--ui),sans-serif;line-height:1.15}.mk *{box-sizing:border-box}.mk img{display:block;image-rendering:auto}
.mk .ab{position:absolute}.mk .br{display:flex;align-items:center;gap:5px;height:18px}.mk .br span{flex:1;height:9px;overflow:hidden}.mk .br i{display:block;height:100%;box-shadow:inset 0 2px 0 rgba(255,255,255,.35),inset 0 -2px 0 rgba(0,0,0,.18)}.mk .br em{font:700 12px var(--px);width:24px;text-align:right}
.mk .bt{position:absolute;display:grid;place-items:center}.mk .bt small{position:absolute;left:50%;bottom:-9px;transform:translateX(-50%);white-space:nowrap;font-size:12px;font-weight:600;padding:1px 8px}
.mk .m{position:absolute;overflow:hidden}.mk .m canvas{width:100%;height:100%;display:block}.mk .n{position:absolute;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#d23b2f;color:#fff;font:700 12px/20px var(--px);text-align:center;right:-5px;top:-5px;box-shadow:0 0 0 2px #fff6e2}
.mk .por{position:absolute;overflow:hidden}.mk .por img{width:100%;height:100%;object-fit:cover}
.mk .mo{white-space:nowrap;display:flex;align-items:center;gap:4px;font:700 15px var(--px)}`;
const M={
D:p=>`<style>${base}
.D{color:#4a2c18}.D .lb{position:absolute;transform:translateX(-50%);text-align:center;white-space:nowrap;color:#fff0cf;font-size:12px;font-weight:600;line-height:17px}.D .v{position:absolute;left:249px;width:31px;text-align:right;font:700 13px/13px var(--px)}</style>
<img src="${p.png}" style="position:absolute;left:0;top:0;width:412px;height:839px">
<div class="por" style="left:21px;top:49px;width:58px;height:58px;border-radius:50%"><img src="${p.src}"></div><div class="lb" style="left:50px;top:111px;font:700 13px/18px var(--px)">Lv.1</div>
<b class="ab" style="left:116px;top:45px;font:700 15px/17px var(--px)">1,050</b><b class="ab" style="left:223px;top:45px;font:700 15px/17px var(--px)">2</b>
<span class="v" style="top:63px">82</span><span class="v" style="top:81px">64</span><span class="v" style="top:99px">100</span>
<div class="ab" style="left:98px;top:142px;font-size:14px;font-weight:600;line-height:18px">เลือกทางต่อไป</div><b class="ab" style="left:250px;top:143px;width:32px;text-align:right;font:700 13px/16px var(--px);color:#7a4a22">0/5</b>
<div class="m" style="left:315px;top:43px;width:78px;height:78px;border-radius:50%"></div>
<b class="ab" style="left:328px;top:146px;font:700 16px/16px var(--px)">10:48</b><div class="ab" style="left:304px;top:162px;width:100px;text-align:center;font-size:12px;line-height:16px;white-space:nowrap"><u style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#4f9a3c"></u> 15 มิ.ย. · 8 คน</div>
<b class="n" style="left:42px;right:auto;top:178px">5</b>
<div class="lb" style="left:298px;top:732px">พัก</div><div class="lb" style="left:368px;top:716px">อิโมจิ</div><div class="lb" style="left:276px;top:808px">กระเป๋า</div><div class="lb" style="left:358px;top:813px">ใช้งาน</div>`,

// ---------------------------------------------------------------- A paper
A:p=>`<style>${base}
.A{color:#4a2f1a}.A .pp{background:#fdf3dc;box-shadow:0 0 0 2px #fffaf0 inset,0 0 0 3px #7a4a26,0 3px 0 3px #4f2d15}.A .br span{background:#e3cfa6;border-radius:5px;box-shadow:inset 0 0 0 1px #b8935c}.A .br i{border-radius:5px}
.A .bt{background:#fdf3dc;border-radius:50%;box-shadow:0 0 0 2px #fffaf0 inset,0 0 0 3px #7a4a26,0 4px 0 3px #4f2d15}.A .bt small{background:#7a4a26;color:#fff3da;border-radius:8px}</style>
<div class="ab pp" style="left:50px;top:36px;width:236px;height:82px;border-radius:12px;padding:7px 11px 0 38px">
<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px"><b style="font-size:14px" >${p.n}</b><span class="mo">${im(H+'coin',16)}1,050 &nbsp;${im(H+'gem',15)}2</span></div>
${bar('energy',82,E).replace('height:18px','')}<div style="display:flex;gap:8px"><div style="flex:1">${bar('rice',64,F)}</div><div style="flex:1">${bar('heart',100,HP)}</div></div></div>
<div class="ab" style="left:10px;top:36px;width:74px;height:74px;border-radius:50%;box-shadow:0 4px 0 3px #4f2d15,0 0 0 3px #7a4a26"></div>${ring(10,36,74,"#5f9e3f")}<div class="por" style="left:15px;top:41px;width:64px;height:64px;border-radius:50%;background:#cfe6ea;box-shadow:0 0 0 2px #fffaf0"><img src="${p.src}"></div>
<div class="ab" style="left:26px;top:102px;background:#7a4a26;color:#ffe9b8;font:700 13px var(--px);padding:2px 9px;border-radius:8px;box-shadow:0 0 0 2px #fffaf0">Lv.1</div>
<div class="ab pp" style="left:92px;top:127px;width:194px;height:32px;border-radius:10px;display:flex;align-items:center;gap:7px;padding:0 9px;font-size:14px;font-weight:600">${im(A+'sign',22)}เลือกทางต่อไป<span style="margin-left:auto;font:700 13px var(--px);color:#8a5a2e">0/5</span></div>
<div class="m" style="left:308px;top:36px;width:92px;height:92px;border-radius:50%;box-shadow:0 0 0 3px #fffaf0,0 0 0 6px #7a4a26,0 4px 0 6px #4f2d15"></div>
<div class="ab pp" style="left:306px;top:127px;width:96px;border-radius:10px;padding:4px 6px 5px;text-align:center"><b style="font:700 17px var(--px);display:flex;justify-content:center;align-items:center;gap:4px">${im(H+"sun",16)}10:48</b><div style="white-space:nowrap;font-size:12px;display:flex;justify-content:center;align-items:center;gap:4px"><u style="width:8px;height:8px;border-radius:50%;background:#4f9a3c"></u>15 มิ.ย. · 8 คน</div></div>
${btn('',im(N+'ic_eye_c',34),'','left:359px;top:250px;width:36px;height:36px')}${btn('',im(A+'mailbox',32)+'<b class="n">5</b>','','left:12px;top:182px;width:46px;height:46px')}${btn('',im(A+'talk',30),'','left:12px;top:242px;width:46px;height:46px')}
${btn('',im(N+'ic_phone_d',30),'','left:354px;top:190px;width:46px;height:46px')}${btn('',im(N+'ic_gem_d',30),'','left:296px;top:190px;width:46px;height:46px')}
${btn('',im(A+'bed',32),'พัก','left:272px;top:690px;width:50px;height:50px')}${btn('',im(N+'ic_emoji_c',40),'อิโมจิ','left:342px;top:672px;width:50px;height:50px')}${btn('',im(N+'ic_bag_c',46),'กระเป๋า','left:250px;top:762px;width:54px;height:54px')}
${btn('',im(A+'tap',58),'ใช้งาน','left:319px;top:742px;width:80px;height:80px;background:#f3c04f')}`,
// ---------------------------------------------------------------- B wood
B:p=>`<style>${base}
.B{color:#ffeccb}.B .wd{background:linear-gradient(#8a5630,#74441f);box-shadow:inset 0 2px 0 #b07a47,inset 0 -3px 0 #5b3216,0 0 0 2px #e6b04a,0 0 0 4px #3b200e}.B .br span{background:#3b200e;border-radius:3px;box-shadow:0 0 0 1px #2a1508}.B .br i{border-radius:3px}
.B .bt{border-radius:14px;background:linear-gradient(#8a5630,#74441f);box-shadow:inset 0 2px 0 #b07a47,inset 0 -3px 0 #5b3216,0 0 0 2px #e6b04a,0 0 0 4px #3b200e}.B .bt small{background:#3b200e;color:#ffe2a6;border-radius:6px}</style>
<div class="ab wd" style="left:10px;top:36px;width:282px;height:88px;border-radius:12px;padding:8px 12px 0 86px">
<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:2px"><span class="mo" style="color:#ffd977">${im(H+'coin',17)}1,050</span><span class="mo" style="color:#c9f1ff">${im(H+'gem',16)}2</span></div>${bar('energy',82,'#f0bb3c')}${bar('rice',64,'#ee8f42')}${bar('heart',100,'#e0514a')}</div><div class="ab" style="left:14px;top:118px;width:274px;height:4px;background:#3b200e"><i style="display:block;height:4px;width:42%;background:#9bd35a"></i></div>
<div class="por" style="left:18px;top:42px;width:66px;height:60px;border-radius:9px;background:#cfe6ea;box-shadow:0 0 0 2px #3b200e"><img src="${p.src}"></div><div class="ab" style="left:18px;top:104px;width:66px;text-align:center;font-size:12px;font-weight:600">Lv.1 ${p.n}</div>
<div class="ab wd" style="left:10px;top:134px;width:282px;height:32px;border-radius:10px;display:flex;align-items:center;gap:8px;padding:0 10px;font-size:14px;font-weight:600">${im(A+'sign',22)}เลือกทางต่อไป<span style="margin-left:auto;font:700 13px var(--px);color:#ffd977">0/5</span></div>
<div class="ab wd" style="left:308px;top:36px;width:94px;height:130px;border-radius:12px"></div><div class="m" style="left:314px;top:42px;width:82px;height:82px;border-radius:8px;box-shadow:0 0 0 2px #3b200e"></div>
<div class="ab" style="left:308px;top:126px;width:94px;text-align:center"><b style="font:700 16px var(--px);color:#ffe2a6;display:flex;justify-content:center;align-items:center;gap:4px">${im(H+"sun",16)}10:48</b><div style="white-space:nowrap;font-size:12px;display:flex;justify-content:center;align-items:center;gap:4px"><u style="width:8px;height:8px;border-radius:50%;background:#8fd05c"></u>15 มิ.ย. · 8 คน</div></div>
${btn('',im(N+'ic_eye_c',34),'','left:360px;top:242px;width:36px;height:36px')}${btn('',im(A+'mailbox',32)+'<b class="n">5</b>','','left:12px;top:182px;width:44px;height:44px')}${btn('',im(A+'talk',30),'','left:68px;top:182px;width:44px;height:44px')}
${btn('',im(N+'ic_phone_d',30),'','left:356px;top:182px;width:44px;height:44px')}${btn('',im(N+'ic_gem_d',30),'','left:300px;top:182px;width:44px;height:44px')}
${btn('',im(A+'bed',32),'พัก','left:260px;top:688px;width:50px;height:50px')}${btn('',im(N+'ic_emoji_c',40),'อิโมจิ','left:334px;top:672px;width:50px;height:50px')}${btn('',im(N+'ic_bag_c',46),'กระเป๋า','left:246px;top:764px;width:54px;height:54px')}
${btn('',im(A+'tap',58),'ใช้งาน','left:318px;top:742px;width:80px;height:80px;border-radius:20px;background:linear-gradient(#f3c95c,#dd9a30);box-shadow:inset 0 2px 0 #ffe9a0,inset 0 -4px 0 #b06f1c,0 0 0 2px #fff0c0,0 0 0 4px #3b200e')}`,
// ---------------------------------------------------------------- C open
C:p=>`<style>${base}
.C{--o:#2b1a10;color:#fff6e0;text-shadow:0 2px 0 var(--o),0 -1px 0 var(--o),1.5px 0 0 var(--o),-1.5px 0 0 var(--o),1.5px 1.5px 0 var(--o),-1.5px 1.5px 0 var(--o)}.C img{filter:drop-shadow(0 2px 0 rgba(43,26,16,.55))}.C .br span{height:11px;background:#5b4636;border-radius:6px;box-shadow:0 0 0 2px var(--o)}.C .br i{border-radius:6px}.C .n{text-shadow:none}
.C .bt small{font-size:13px;bottom:-8px}</style>
<div class="ab" style="left:8px;top:34px;width:72px;height:72px;border-radius:50%;box-shadow:0 0 0 2px var(--o)"></div>${ring(8,34,72,"#9bd35a")}<div class="por" style="left:13px;top:39px;width:62px;height:62px;border-radius:50%;background:#cfe6ea;box-shadow:0 0 0 2px var(--o)"><img src="${p.src}" style="filter:none"></div><div class="ab" style="left:12px;top:97px;width:64px;text-align:center;font:700 14px var(--px)">Lv.1</div>
<div class="ab" style="left:92px;top:32px;width:160px"><div class="mo" style="font-size:18px;margin-bottom:4px">${im(H+'coin',20)}1,050 &nbsp;${im(H+'gem',18)}2</div>${bar('energy',82,'#f3c13f')}${bar('rice',64,'#f2954a')}${bar('heart',100,'#e4534b')}</div>
<div class="ab" style="left:14px;top:126px;white-space:nowrap;display:flex;align-items:center;gap:6px;font-size:15px;font-weight:600">${im(A+'sign',26)}เลือกทางต่อไป <span style="font:700 14px var(--px);color:#ffdf80">0/5</span></div>
<div class="m" style="left:316px;top:38px;width:84px;height:84px;border-radius:50%;box-shadow:0 0 0 3px #fff6e0,0 0 0 5px var(--o)"></div>
<div class="ab" style="left:306px;top:130px;width:104px;text-align:center"><b style="font:700 18px var(--px);display:flex;justify-content:center;align-items:center;gap:4px">${im(H+"sun",18)}10:48</b><div style="white-space:nowrap;font-size:13px;display:flex;justify-content:center;align-items:center;gap:5px"><u style="width:9px;height:9px;border-radius:50%;background:#8fd05c;box-shadow:0 0 0 2px var(--o)"></u>15 มิ.ย. · 8 คน</div></div>
${btn('',im(N+'ic_eye_c',46),'','left:361px;top:292px;width:38px;height:38px')}${btn('',im(A+'mailbox',42)+'<b class="n">5</b>','','left:12px;top:166px;width:44px;height:44px')}${btn('',im(A+'talk',42),'','left:12px;top:222px;width:44px;height:44px')}
${btn('',im(N+'ic_phone_d',42),'','left:358px;top:182px;width:44px;height:44px')}${btn('',im(N+'ic_gem_d',42),'','left:358px;top:238px;width:44px;height:44px')}
${btn('',im(A+'bed',48),'พัก','left:268px;top:690px;width:50px;height:50px')}${btn('',im(N+'ic_emoji_c',58),'อิโมจิ','left:342px;top:674px;width:50px;height:50px')}${btn('',im(N+'ic_bag_c',68),'กระเป๋า','left:246px;top:762px;width:56px;height:56px')}
${btn('',im(A+'tap',62),'ใช้งาน','left:319px;top:742px;width:80px;height:80px;border-radius:50%;background:rgba(43,26,16,.45);box-shadow:0 0 0 3px #fff6e0,0 0 0 5px var(--o)')}`};
module.exports=async p=>{await p.waitForTimeout(2000);await p.evaluate(()=>{try{__lt.closePanel()}catch{}});await p.waitForTimeout(1200);
 for(const k of 'D'){const v=await p.evaluate(()=>({src:document.querySelector('#mePortrait').src,n:'tester1'}));v.png='data:image/png;base64,'+require('fs').readFileSync(S+'D_3x.png').toString('base64');
  await p.evaluate(([k,h])=>{document.querySelectorAll('.mk').forEach(e=>e.remove());if(!document.getElementById('mkS')){const s=document.createElement('style');s.id='mkS';s.textContent='body *{visibility:hidden!important}.gcv,.mk,.mk *{visibility:visible!important}';document.head.append(s);[...document.querySelectorAll('canvas')].filter(c=>c.getBoundingClientRect().width>innerWidth*.9).forEach(c=>c.classList.add('gcv'));}
   const d=document.createElement('div');d.className='mk '+k;d.innerHTML=h;document.documentElement.append(d);const c=document.createElement('canvas'),m=document.querySelector('#mini');c.width=m.width;c.height=m.height;c.getContext('2d').drawImage(m,0,0);if(k!=='D')c.style.borderRadius=0;d.querySelector('.m').append(c);},[k,M[k](v)]);
  await p.waitForTimeout(500);console.log(k,'overlap',JSON.stringify(await p.evaluate(()=>{const b=[...document.querySelectorAll('.mk .bt')].map(e=>e.getBoundingClientRect()),o=[];b.forEach((x,i)=>b.forEach((y,j)=>{if(i<j&&x.left<y.right&&y.left<x.right&&x.top<y.bottom&&y.top<x.bottom)o.push([i,j])}));return o})));await p.screenshot({path:S+k+'.png'});}
};
