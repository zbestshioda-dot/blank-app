import fs from 'node:fs';
const P='/root/.claude/skills/pixelcore/assets/engine/';
const {createUiBuffer}=await import(P+'ui/uimock.js');const {makeIcon,drawIcon}=await import(P+'ui/ui.js');
const OUT='/tmp/claude-0/s/008547869741/scratchpad/hud/';
const INK=0x2f1b10,WOOD=[0x4a2c18,0x6b4222,0x8a5a30,0xa87441,0xc6935a,0xe2b981],PAPER=[0xcfae78,0xe6cd9c,0xf6e7c4,0xfdf5dd],GOLD=[0x7a4a12,0xb0741c,0xdca032,0xf3c553,0xffe594],GREEN=[0x3f6b2a,0x6a9c3c,0x9ccb55],DIM=[0x8d7d68,0xa99a82,0xc4b69c,0xd3c7ae];
const L=[-.45,-.89],h2=(a,b,s=7)=>{let n=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+s*1274126177)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296};
const cl=(v,a,b)=>v<a?a:v>b?b:v;
// shape: signed distance inside (+) and the outward direction
const rr=(x,y,w,h,r)=>(px,py)=>{const cx=x+w/2,cy=y+h/2,qx=Math.abs(px-cx)-w/2+r,qy=Math.abs(py-cy)-h/2+r,sx=px<cx?-1:1,sy=py<cy?-1:1;
 if(qx>0&&qy>0){const l=Math.hypot(qx,qy);return[r-l,sx*qx/l,sy*qy/l,0]}return qx>qy?[r-qx,sx,0,1]:[r-qy,0,sy,0]};
const ci=(cx,cy,r)=>(px,py)=>{const l=Math.hypot(px-cx,py-cy)||1;return[r-l,(px-cx)/l,(py-cy)/l,2]};
// form + material + light: a round wood rim round a paper face, the light from the upper left, whole ramp steps
function slab(ui,shape,box,o={}){const{rim=6,wood=WOOD,face=PAPER,dome=0,sh=3}=o,[x0,y0,w,h]=box;
 for(let y=y0-1;y<=y0+h+sh;y++)for(let x=x0-1;x<=x0+w;x++){const[d,nx,ny,ax]=shape(x+.5,y+.5);
  if(d<0){const[s]=shape(x+.5,y+.5-sh);if(s>=0)ui.px(x,y,INK);continue}
  if(d<1){ui.px(x,y,INK);continue}
  if(d<rim){const t=(d-1)/(rim-1),lit=(nx*L[0]+ny*L[1])*Math.cos(Math.PI*t);const u=ax===1?y:ax===0?x:Math.round(Math.atan2(ny,nx)*(w/2)),g=h2(Math.floor(u/6),Math.floor(d),3)>.8?-1:0;
   ui.px(x,y,wood[cl(Math.round(wood.length/2-.4+lit*(wood.length/2-.6))+g,0,wood.length-1)]);continue}
  if(d<rim+1){ui.px(x,y,INK);continue}
  const e=d-rim-1,up=nx*L[0]+ny*L[1];let i=2;
  if(e<2&&up>.3)i=e<1?0:1;else if(e<1&&up<-.3)i=3;
  if(dome&&e>=2){const[,,,]=[];const v=(nx*L[0]+ny*L[1])*cl(1-e/(w/2-rim),0,1);i=v>.42?3:v<-.45?1:2}
  else if(!dome&&e>3&&h2(x>>1,y,11)>.988)i=1;
  ui.px(x,y,face[i])}}
const stud=(ui,x,y)=>{ui.rect(x,y,4,4,INK);ui.rect(x+1,y,2,3,GOLD[2]);ui.rect(x,y+1,3,2,GOLD[2]);ui.px(x+1,y+1,GOLD[4])};
const rope=(ui,x,y,n)=>{for(let i=0;i<n;i++){ui.rect(x-1,y+i,5,1,INK);ui.rect(x,y+i,3,1,0xc79a5c);ui.px(x+(i%3),y+i,0x8d5f30);ui.px(x+((i+1)%3),y+i,0xe9c78b)}};
function tube(ui,x,y,w,f,r){const h=9;ui.rect(x+1,y,w-2,h,INK);ui.rect(x,y+1,w,h-2,INK);ui.rect(x+1,y+1,w-2,h-2,0x7a5a3a);ui.rect(x+1,y+1,w-2,2,0x583c24);
 const n=Math.round((w-2)*f);ui.rect(x+1,y+1,n,h-2,r[1]);ui.rect(x+1,y+h-3,n,2,r[0]);ui.rect(x+2,y+2,n-2,1,r[2]);ui.rect(x+n-1,y+2,1,h-4,r[2]);for(let q=1;q<4;q++)ui.rect(x+1+Math.round((w-2)*q/4),y+h-3,1,2,INK,.45)}
const btn=(ui,cx,cy,r,st='idle',gold=0)=>{const dy=st==='press'?3:0;slab(ui,ci(cx,cy+dy,r),[cx-r,cy-r+dy,2*r,2*r],{rim:gold?8:r<20?4:5,wood:st==='off'?DIM:gold?GOLD:WOOD,face:st==='off'?DIM:gold?[GOLD[2],0xf0bd4c,0xf9d674,0xffeeb0]:PAPER,dome:1,sh:st==='press'?1:4})};
const tag=(ui,cx,y,w)=>{const x=Math.round(cx-w/2);slab(ui,rr(x,y,w,17,4),[x,y,w,17],{rim:1,face:[WOOD[0],WOOD[0],WOOD[1],WOOD[2]],sh:1})};
const I=(a,c)=>makeIcon(a,{'#':INK,...c});
const bolt=I('.....####/....#oo#./...#oo#../..#oo#.../.#ooo###/#oyyyoo#/####oo#./..#oo#../.#oo#.../.#o#..../.##.....',{o:0xf0b32c,y:0xffe27a});
const bowl=I('...####..../..#wwww##../.#wwwwwww#./#wwwwwwwww#/###########/#rrrrrrrro#/#rrrrrrroo#/.#rrrrroo#./..#######../...#ooo#...',{w:0xfffaf0,r:0xe0703a,o:0xa8451f});
const heart=I('..###.###../.#ppr#rrr#./#pprrrrrrd#/#prrrrrrrd#/#rrrrrrrrd#/.#rrrrrrd#./..#rrrrd#../...#rrd#.../....#d#..../.....#.....',{p:0xffa49a,r:0xe0483f,d:0x9f2a2c});
const coin=I('...######.../..#yyyyoo#../.#yyoooooo#./#yyo####ooo#/#yoo#yyoood#/#yoo#oooood#/#yoo#oooood#/#yoo####ood#/#ooooooooodd/.#oooooodd#./..#ddddddd../...######...',{y:0xffe88f,o:0xf0b437,d:0xb0741c});
const gem=I('..#######../.#wwccccb#./#wwccccbbb#/###########/#wcc#cc#bb#/.#wc#cc#b#./..#c#cc##../...#ccb#.../....#b#..../.....#.....',{w:0xeafcff,c:0x6fd0ee,b:0x2f86b8});
const leaf=I('....###..../..##ggg#.##/.#gggGg##gG#/#gGGGg#ggG#./##gg###gG#../..###www##.../...#wwyww#../....#www#.../.....###....',{g:0x8fc04c,G:0x55862f,w:0xfff4ea,y:0xf3b53c});
const sun=I('.....#...../.#...o...#./..#.###.#../...#yyy#.../..#yyooo#../#o#yoooo#o#/..#ooood#../...#odd#.../..#.###.#../.#...o...#./.....#.....',{y:0xffe88f,o:0xf5b838,d:0xd18a22});
const W=412,H=839,ui=createUiBuffer(W,H);
// status board, its goal sign on ropes
slab(ui,rr(44,36,248,86,9),[44,36,248,86],{rim:7});stud(ui,286,38);stud(ui,286,116);
rope(ui,112,120,16);rope(ui,268,120,16);slab(ui,rr(60,134,232,34,7),[60,134,232,34],{rim:4});
drawIcon(ui,coin,98,47);drawIcon(ui,gem,206,48);drawIcon(ui,bolt,100,64);drawIcon(ui,bowl,98,82);drawIcon(ui,heart,98,100);
tube(ui,114,65,132,.82,[0xb87a1a,0xeeb33a,0xffe487]);tube(ui,114,83,132,.64,[0xa8451f,0xe67c3c,0xffb676]);tube(ui,114,101,132,1,[0x9f2a2c,0xdc4a42,0xff9c90]);
// portrait medallion: rim, exp channel, hole
{const cx=50,cy=78,r=42;slab(ui,ci(cx,cy,r),[cx-r,cy-r,2*r,2*r],{rim:6,sh:3});for(let y=cy-r;y<cy+r;y++)for(let x=cx-r;x<cx+r;x++){const l=Math.hypot(x+.5-cx,y+.5-cy);if(l<=35&&l>30){const a=(Math.atan2(x+.5-cx,-(y+.5-cy))/6.2832+1)%1,on=a<.42;ui.px(x,y,on?GREEN[l>33?2:l>31.5?1:0]:l>33?0x583c24:0x7a5a3a)}else if(l<=30)ui.px(x,y,l>29?INK:0xbfe0e8)}}
slab(ui,rr(23,110,54,20,6),[23,110,54,20],{rim:1,face:[WOOD[0],WOOD[1],WOOD[1],WOOD[2]],sh:2});drawIcon(ui,leaf,262,31);
// map ring, clock sign on ropes
rope(ui,328,122,20);rope(ui,377,122,20);slab(ui,ci(354,82,48),[306,34,96,96],{rim:8,sh:3});
slab(ui,rr(302,140,104,44,8),[302,140,104,44],{rim:4});drawIcon(ui,sun,313,148);
btn(ui,34,206,24);btn(ui,34,264,24);btn(ui,320,212,23);btn(ui,378,212,23);btn(ui,378,266,18);
btn(ui,298,714,26);btn(ui,368,698,26);btn(ui,276,788,28);btn(ui,358,780,41,'idle',1);
tag(ui,298,732,36);tag(ui,368,716,46);tag(ui,276,808,54);tag(ui,358,813,56);
fs.writeFileSync(OUT+'D.rgba',ui.data);
const s=createUiBuffer(330,110);['idle','press','off'].forEach((st,i)=>{btn(s,52+i*110,50,41,st,1);});fs.writeFileSync(OUT+'st.rgba',s.data);
