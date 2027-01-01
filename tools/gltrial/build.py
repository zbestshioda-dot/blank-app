# the stills → pages of pictures (2048x2048) + a list of what stands where
import json,base64,io,sys,collections
from PIL import Image
import os;D=os.environ['GLT']+'/';OUT=sys.argv[1]
SKIP=('drawPlayer','drawLotto','nameAndBubble0','drawEmo','fillText','strokeText','meGlow','drawTraffic','drawCar','drawVeh','hhChar','drawCharTo','meShadow')
pics={};items=[];seen=set();ground={};dpr=2;
K=86/108   # the stills are 108 px a tile; kept at 86 (a phone draws about that)
def im(u): return Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')
import hashlib
cats=collections.Counter()
for f in('cA','c1','cC'):
    J=json.load(open(D+f+'.json'));cam=J['cam'];T=J['TS']*2;cx,cy=cam['x']*2/T,cam['y']*2/T;H={}
    n=len(J['L'])//2 if f!='zz' else 0
    # the first of the two recorded frames
    L=J['L'];half=next((i for i in range(1,len(L)) if L[i]['s'][:2]==L[0]['s'][:2] and L[i]['x']==L[0]['x'] and L[i]['y']==L[0]['y'] and L[i]['q']==L[0]['q'] and i>50),len(L));L=L[:half]
    for o,e in enumerate(L):
        s=' '.join(e['s']);
        if any(k in s for k in SKIP) or e['w']<2 or e['h']<2: continue
        x,y,w,h=e['x']/T+cx,e['y']/T+cy,e['w']/T,e['h']/T
        if e['q'] not in H:
            i=im(J['pics'][e['q']]['u']);H[e['q']]=(hashlib.md5(i.tobytes()).hexdigest()[:10],i)
        h0,i=H[e['q']]
        g=e['s'][0]=='draw' and abs(w-8)<.05 and abs(h-8)<.05
        if g:
            k=(round(x),round(y)); ground.setdefault(k,i); continue
        if w>14 or h>14: cats['big '+s[:40]]+=1; continue
        k=(round(x*4),round(y*4),round(w*8),e['o']);
        if k in seen: continue
        seen.add(k);layer=2 if e['o']=='lighter' else 1 if ('sign' in s.lower() or 'pxDraw' in s) else 0
        tw,th=max(1,round(w*86)),max(1,round(h*86));r=min(1,tw/i.width) ;ii=i if r>=1 else i.resize((max(1,round(i.width*r)),max(1,round(i.height*r))),Image.LANCZOS)
        if layer==2 and max(ii.size)>96: z=96/max(ii.size);ii=ii.resize((max(1,round(ii.width*z)),max(1,round(ii.height*z))))
        kk=h0+str(ii.size);pics.setdefault(kk,ii);items.append([kk,x,y,w,h,layer,round(e['a'],2),'shadow' in s.lower()])
print('ground',len(ground),'items',len(items),'pics',len(pics),cats)
P=json.load(open(D+'people.json'));people=[]
for p in P:
    if any(not c for c in p['row']): continue
    row=[]
    for c in p['row']:
        i=im(c);k='p'+hashlib.md5(i.tobytes()).hexdigest()[:10];pics.setdefault(k,i);row.append(k)
    people.append(row)
print('people',len(people))
S=2048;pages=[];rect={}
def pack(todo):
    todo=sorted(todo,key=lambda k:-pics[k].height);pg=None;x=y=rh=0
    for k in todo:
        i=pics[k];w,h=i.width+2,i.height+2
        if pg is None or x+w>S:
            x=0;y+=rh;rh=0
        if pg is None or y+h>S: pg=Image.new('RGBA',(S,S));pages.append(pg);x=y=rh=0
        pg.paste(i,(x+1,y+1));rect[k]=[len(pages)-1,x+1,y+1,i.width,i.height];x+=w;rh=max(rh,h)
pack([k for k in pics if k[0]!='p']);pack([k for k in pics if k[0]=='p'])
import os;os.makedirs(OUT,exist_ok=True);tot=0
for n,p in enumerate(pages): p.save(f'{OUT}/page{n}.webp',quality=86,method=4);tot+=os.path.getsize(f'{OUT}/page{n}.webp')
G=[];cells=sorted(ground)
for n in range(0,len(cells),16):
    pg=Image.new('RGB',(S,S))
    for m,k in enumerate(cells[n:n+16]): pg.paste(ground[k].convert('RGB').resize((512,512),Image.LANCZOS),(m%4*512,m//4*512));G.append([k[0],k[1],n//16,m%4*512,m//4*512])
    pg.save(f'{OUT}/ground{n//16}.webp',quality=82,method=4);tot+=os.path.getsize(f'{OUT}/ground{n//16}.webp')
json.dump({'pages':len(pages),'grounds':(len(cells)+15)//16,'ground':G,'items':[rect[k]+[round(x,3),round(y,3),round(w,3),round(h,3),-1 if z and l==0 else l,a] for k,x,y,w,h,l,a,z in items],'people':[[rect[k] for k in r] for r in people]},open(OUT+'/scene.json','w'),separators=(',',':'))
print('pages',len(pages),'MB',round(tot/1e6,2),'x',min(c[0] for c in cells),max(c[0] for c in cells),'y',min(c[1] for c in cells),max(c[1] for c in cells))
