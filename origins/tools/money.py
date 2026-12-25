# Money in and out from level 1 to 30 with the numbers of docs/GDD.md: python3 origins/tools/money.py [hours a day] [melon price] [cap per kind a day]
import sys
H=float(sys.argv[1]) if len(sys.argv)>1 else 1; MELON=float(sys.argv[2]) if len(sys.argv)>2 else 35; CAP=int(sys.argv[3]) if len(sys.argv)>3 else 30
MAPL=[1,2,4,5,7,9,10,12,14,15,17,19,20,22,24,25,27,29]
mins=lambda L:40*L**2.1/(4+2*L)/6
mp=lambda L:sum(1 for x in MAPL if x<=L)
def fight(L): m=mp(L); return 6*round(5+.55*(m-1)), 6*.61*(3+m)          # coins, parts if all were sold (a minute)
def sell(n,price): return min(n,CAP)*price+max(0,n-CAP)*price*.4
def farm(L):                                                               # a day: two visits; plots grow with the rooms
    if L<4: return 0
    plots=min(24,6+3*max(0,(L-3)//3)); v=0
    crop=[(10,40,MELON),(6,15,14),(5,8,8),(4,4,4)]; n=2; left=plots
    kinds=[c for c in crop if L>=c[0]]
    for k,(l,seed,pr) in enumerate(kinds):                                 # fills the cap of the best kind first
        per=6; use=min(left,-(-CAP//(per*n))) if k<len(kinds)-1 else left; left-=use
        v+=sell(use*per*n,pr)-use*n*(seed+10)
    a=0
    if L>=5: a+=(2 if L<9 else 4 if L<14 else 6)*58
    if L>=10: a+=(2 if L<14 else 4 if L<20 else 6)*115
    if L>=15: a+=(2 if L<20 else 4 if L<26 else 6)*145
    return v+a
BUY={1:[('ดาบร้าน',150)],5:[('กระบุง',500),('คอกไก่+',400)],7:[('ตีบวก +3',4*409)],8:[('อัปท่า',2*800)],9:[('คอกไก่ 6',1200)],10:[('เป้หวาย',2000),('ย้ายขั้น',4*600)],11:[('จอบ+บัว ทองแดง',2500)],
 12:[('อัปท่า',2*1500)],14:[('ตีบวก +5',4*994),('เล้าหมู+',1000)],15:[('แต่งงาน',6000),('ย้ายขั้น',4*900)],16:[('บ้านสัตว์ 3',2000),('คู่หูตัวที่ 2',1500)],18:[('เป้หนัง',6000)],19:[('อัปท่า',2*3500)],
 20:[('ย้ายขั้น',4*1200),('เล้าหมู 6',3000),('คอกวัว+',2000)],21:[('ตีบวก +7',4*3082)],22:[('จอบ+บัว ทอง',10000)],24:[('ชุดร้านให้ลองอาวุธ',9000)],25:[('ย้ายขั้น',4*1500)],26:[('ย่ามลายทอง',18000),('คอกวัว 6',5000)],28:[('ตีบวก +8',4*3550)],29:[('บ้านสัตว์ 8',8000)]}
if __name__=='__main__':
    cash=0;inn=dict(ตี=0,ชิ้นส่วน=0,รากไทร=0,ป้ายล่า=0,ฟาร์ม=0,แมพแรก=0);out=0;t=0
    for L in range(1,30):
        for n,c in BUY.get(L,[]): out+=c; cash-=c
        m=mins(L); new=sum(100*(i+1) for i,x in enumerate(MAPL) if x==L); inn['แมพแรก']+=new; cash+=new   # first time through a map: 100 x its number
        c,p=fight(L); d=m/60/H; t+=m
        inn['ตี']+=m*.35*c; inn['ชิ้นส่วน']+=m*.35*p*.4; inn['รากไทร']+=(m*.2*(c+p*.4)*1.3 if L>=10 else 0); inn['ป้ายล่า']+=m*.1*c; inn['ฟาร์ม']+=d*farm(L)
        got=m*.35*(c+p*.4)+(m*.2*(c+p*.4)*1.3 if L>=10 else 0)+m*.1*c+d*farm(L)
        pot=m*.55/60*(100 if L<10 else 250); out+=pot; cash+=got-pot
        if L in(1,5,8,10,12,15,18,20,22,24,26,28,29): print(f'Lv{L:2} {t/60:5.1f} ชม. ต่อตัว {c//6:2} เบี้ย · ตีล้วน {c+p:4.0f}/นาที · ฟาร์ม/วัน {farm(L):6.0f} · เงินเหลือหลังซื้อของตามแผน {cash:8.0f}')
    s=sum(inn.values()); print('เข้า',round(s),{k:f'{v/s:.0%}' for k,v in inn.items()},'ออก',round(out),'เหลือ',round(cash),f'{cash/s:.0%}')
