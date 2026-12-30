# หัวกับเสื้อของเพิ่งติดเชื้อและชุดป้องกัน: ย้อมจากแผ่น infected.png ให้ขนาดจุดและเส้นขอบเท่ากัน
# รัน: cd ngiap/public/art && python3 ../../tools/infected2.py ดู.png
from PIL import Image; import colorsys,sys
S=Image.open('infected.png').convert('RGBA'); t=lambda i:S.crop((i%3*96,i//3*96,i%3*96+96,i//3*96+96))
def mp(im,f):
    o=im.copy(); p=o.load()
    for y in range(96):
        for x in range(96):
            r,g,b,a=p[x,y]
            if a: h,l,s=colorsys.rgb_to_hls(r/255,g/255,b/255); q=f(x,y,h*360,l,s); 
            else: continue
            if q: c=colorsys.hls_to_rgb(q[0]/360,min(1,q[1]),q[2]); p[x,y]=tuple(round(v*255) for v in c)+(a,)
    return o
# เพิ่งติด: ผิวยังเป็นสีคน เสื้อขาวเปื้อนเลือดสด
h1=mp(t(3),lambda x,y,h,l,s:(20,l*1.32+.03,.34) if 45<h<140 and s<.55 and l>.14 else None)
import math
def blot(x,y): return any((x-a)**2+((y-b)*.9)**2<(r+1.5*math.sin(x*.7+y*.5+a))**2 for a,b,r in [(34,48,8),(41,60,6),(31,64,4),(58,42,4),(47,74,4)])
s1=mp(t(10),lambda x,y,h,l,s:(355,l*.62,.62) if blot(x,y) and l>.2 else (45,min(.95,l*1.62),.14) if l>.17 else None)
# ชุดป้องกัน: หมวกเหลือง กระจกหน้า ชุดขาวแถบสะท้อน
def hel(x,y,h,l,s):
    if y<49 and l>.12: return (44,l*1.02+.05,.78)
    if y>=49 and l>.1: return (195,l*.75+.05,.28)
h2=mp(t(1),hel); hp=h2.load()
for y in range(96):
    for x in range(96):
        d=((x-48)/31)**2+((y-42)/35)**2; e=((x-48)/34)**2+((y-46)/38)**2
        if y<52 and d>1: hp[x,y]=(0,0,0,0) if e>1 or y<4 else (38,30,14,255)
        elif 44<=y<52 and d<=1: hp[x,y]=(38,30,14,255) if y in(44,51) else (226,170,40,255) if y<48 else (182,128,28,255)
        elif y<44 and abs(x-48)<4: hp[x,y]=(250,214,96,255) if abs(x-48)<3 else (176,124,28,255)
        elif y>=52 and (x<22 or x>73): hp[x,y]=(0,0,0,0)

s2=mp(t(1+6),lambda x,y,h,l,s:(60,min(.93,l*1.25+.22),.12) if h<45 and s>.45 else (50,min(.9,l*.95+.1),.7) if l>.5 else (80,l*1.6+.16,.07) if l>.1 else None)
o=Image.new('RGBA',(192,192)); [o.paste(i,p) for i,p in ((h1,(0,0)),(h2,(96,0)),(s1,(0,96)),(s2,(96,96)))]
o.quantize(256,method=2).save('infected2.png',optimize=True); b=Image.new('RGB',(960,480),'#6d7a55'); q=o.resize((480,480),0); b.paste(q,(0,0),q); q=S.crop((0,0,192,192)).resize((480,480),0); b.paste(q,(480,0),q); b.save(sys.argv[1])
