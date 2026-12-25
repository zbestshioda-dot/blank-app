# How long the game lasts with the numbers of docs/GDD.md (drops, recipes, money, EXP): python3 origins/tools/length.py
import random
random.seed(5)
KPM=6
# four pieces of one set over the three maps of a zone; the rare part of a map drops from both its kinds
def zone(C,U,R,pc,pu,pr,pity,N=400):
    tot=0
    for _ in range(N):
        k=0
        for m in range(3):
            two=m==0; ca=cb=ua=ub=ra=0; since=0
            while True:
                if two: ok=ca>=C and cb>=C and ua+ub>=2*U and ra>=2*R
                else: ok=ca>=C and ua+ub>=U and ra>=R
                if ok: break
                k+=1; a=random.random()<.5; x=random.random()
                since+=1
                if x<pr or since>=pity: ra+=1; since=0
                elif x<pr+pu:
                    if a: ua+=1
                    else: ub+=1
                elif x<pr+pu+pc:
                    if a: ca+=1
                    else: cb+=1
        tot+=k
    return tot/N/KPM
need=[(8,2,0),(12,3,1),(16,4,1),(20,5,2),(25,6,2),(30,8,3)]
old=[(8,0,0),(12,0,0),(16,0,0),(20,0,0),(25,0,0),(30,0,0)]
s=0;so=0
for z,(n,o) in enumerate(zip(need,old)):
    a=zone(*n,.35,.08,.01,150); b=zone(*o,.5,0,0,10**9); s+=a; so+=b; print('เขต',z+1,'ใหม่',round(a),'นาที','เดิม',round(b),'นาที')
print('ชุดครบ 6 เขต ใหม่',round(s/60,1),'ชม. เดิม',round(so/60,1))
inc=[37,57,77,98,119,140]
g=dict(bag=26500,tools=12500,barn=1600+4000+7000,pet=10000,plus7=4*4485,plus10=4*25634,skill4=4*5800,skill24=24*5800)
print(g)
main=g['bag']*.3+g['plus7']+2*5800+3000
full=sum(v for k,v in g.items() if k not in('plus7','skill4'))
print('เงินเส้นหลัก',main,round(main/100/60,1),'ชม.','ครบทุกอย่าง',full,round(full/130/60,1),'ชม.')
print('บ้าน 204 รอบ x4 นาที',round(204*4/60,1))
t=0
for L in range(1,30):
    t+=40*L**2.1/(4+2*L)/6
    if L+1 in(5,7,10,15,20,25,30): print('ถึงเลเวล',L+1,round(t))
