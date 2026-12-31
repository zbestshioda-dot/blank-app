#!/usr/bin/env python3
"""The giant claw-machine toys (pg_<toy>.webp), drawn with pixels as fine as the furniture beside them (1 Jan, bug report: "the giants are not sharp").
The toy's own picture has about 40 pixels from head to foot: blown up to three tiles each of them was 4 screen pixels wide. Here that small picture is read back
and doubled twice along its own edges; eyes, noses and mouths stay as drawn. Same toy, same size, same place in atlas.json. Called by cut_plush.py for each giant."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
def native(a,px,py,ox,oy):
    xs=np.r_[0,np.arange(ox%px,a.shape[1],px),a.shape[1]]; ys=np.r_[0,np.arange(oy%py,a.shape[0],py),a.shape[0]]
    xs=np.unique(np.round(xs).astype(int)); ys=np.unique(np.round(ys).astype(int)); f=lambda v:[(p,q) for p,q in zip(v[:-1],v[1:]) if q-p>=3]
    X,Y=f(xs),f(ys); o=np.zeros((len(Y),len(X),4),np.uint8)
    for j,(y0,y1) in enumerate(Y):
        for i,(x0,x1) in enumerate(X):
            c=a[y0+1:y1-1 if y1-y0>3 else y1,x0+1:x1-1 if x1-x0>3 else x1].reshape(-1,4); m=np.median(c,axis=0); o[j,i]=(*m[:3],255) if m[3]>128 else 0
    return o
def quant(o,n=14):
    m=o[...,3]>0; p=Image.fromarray(o[...,:3][m].reshape(1,-1,3)).quantize(n,Image.MEDIANCUT,kmeans=4).convert('RGB'); r=o.copy(); r[...,:3][m]=np.asarray(p)[0]; return r
def lab(o):
    f=o.astype(float)/255; return np.dstack([f[...,0]*.6+f[...,1]*1.18+f[...,2]*.22, (f[...,0]-f[...,1])*.9, (f[...,1]-f[...,2])*.5, f[...,3]*4])
TH=.16
def keep(o):   # small marks (eyes, mouths, nostrils, whiskers): stay as drawn
    L=lab(o); m=o[...,3]>0; dark=(L[...,0]<.75)&m; edge=nd.binary_dilation(~np.pad(m,1),iterations=1)[1:-1,1:-1]; l,n=nd.label(dark,np.ones((3,3))); k=np.zeros(m.shape,bool)
    for c in range(1,n+1):
        q=l==c
        if q.sum()<=14 and not (q&edge).any(): k|=q
    return k
def epx(o,K):
    L=np.pad(lab(o),((1,1),(1,1),(0,0)),mode='edge'); Q=np.pad(o,((1,1),(1,1),(0,0)),mode='edge'); eq=lambda x,y:np.abs(x-y).sum(2)<TH
    U,R_,Lf,Dn=[L[a,b] for a,b in ((slice(0,-2),slice(1,-1)),(slice(1,-1),slice(2,None)),(slice(1,-1),slice(0,-2)),(slice(2,None),slice(1,-1)))]; C=L[1:-1,1:-1]
    u,r,l,d=Q[:-2,1:-1],Q[1:-1,2:],Q[1:-1,:-2],Q[2:,1:-1]; out=np.repeat(np.repeat(o,2,0),2,1)
    kk=nd.binary_dilation(K,np.ones((3,3))) if K is not None else np.zeros(o.shape[:2],bool)
    for dy,dx,X,Y,ox,oy,src in ((0,0,Lf,U,R_,Dn,l),(0,1,U,R_,Lf,Dn,u),(1,0,Dn,Lf,U,R_,d),(1,1,R_,Dn,Lf,U,r)):
        cond=eq(X,Y)&~eq(X,C)&~(eq(ox,X)|eq(oy,X))&~kk; t=out[dy::2,dx::2]; t[cond]=src[cond]
    return out
G={'dino':(9.36,9.34,8.75,9),'duck':(9.58,9.58,9.25,9),'cub':(10.92,10.92,10.75,10.75),'bunny':(7.98,7.98,7.75,7.5),'cat':(9.56,9.58,9.25,9),'bear':(8.5,8.5,8.25,8.25),'panda':(8.92,8.9,8.25,8.5),'star':(10.62,10.64,10.5,10.25)}
def sharp(k, im):
    if k not in G: return im   # (the gold one is painted finely already)
    a = np.asarray(im.convert('RGBA')); o = quant(native(a, G[k][0], G[k][1], G[k][2] + 1, G[k][3] + 1), 48 if k == 'bunny' else 24)
    K = keep(o); z = epx(epx(o, K), np.repeat(np.repeat(K, 2, 0), 2, 1)); q = Image.fromarray(z)
    return q.resize((q.width * 4, q.height * 4), Image.NEAREST).resize(im.size, Image.BOX)
