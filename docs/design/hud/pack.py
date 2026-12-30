from PIL import Image,ImageEnhance
o='/tmp/claude-0/s/008547869741/scratchpad/hud/'
def ic(d,k):
    i=Image.open(o+d+'/'+k+'.webp').convert('RGBA');return i.resize((i.width//3,i.height//3),0)
for n,z in(('D',(412,839)),('st',(330,110))):
    im=Image.frombytes('RGBA',z,open(o+n+'.rgba','rb').read())
    def put(i,cx,cy): im.alpha_composite(i,(round(cx-i.width/2),round(cy-i.height/2)))
    if n=='D':
        for d,k,x,y in(('i28','mailbox',34,205),('i28','talk',34,264),('i28','ic_gem_d',320,212),('i28','ic_phone_d',378,212),('i28','bed',298,710),('i28','ic_emoji_c',368,693),('i32','ic_bag_c',276,784),('i20','ic_eye_c',378,266),('i50','tap',358,775),('i24','sign',80,151)): put(ic(d,k),x,y)
    else:
        for i,d in enumerate((0,3,0)):
            t=ic('i50','tap')
            if i==2: t=Image.merge('RGBA',(*ImageEnhance.Color(t.convert('RGB')).enhance(.15).split(),t.getchannel('A')))
            put(t,52+i*110,46+d)
    im.resize((z[0]*3,z[1]*3),0).save(o+n+'_3x.png')
