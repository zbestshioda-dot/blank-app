#!/usr/bin/env python3
# 💎 the pictures of the diamond shop's packs, put together from assets/gemshop/{gem,topup}.webp, the gold chest and the pet egg:
# python3 tools/build_gempacks.py -> public/assets/gemshop/p50|p100|p300|p1000|starter.webp (320x232, see-through). A new drawn set can simply replace them.
from PIL import Image, ImageFilter
A = 'public/assets/'
def op(p, h):
    im = Image.open(A + p).convert('RGBA'); im = im.crop(im.getbbox()); return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
GEM = lambda h: op('gemshop/gem.webp', h)
def put(W, im, cx, by, rot=0, flip=False, dark=0):   # stands on by, centred on cx; darker = further back
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if rot: im = im.rotate(rot, Image.BICUBIC, expand=True); im = im.crop(im.getbbox())
    if dark: r, g, b, a = im.split(); im = Image.merge('RGBA', [x.point(lambda v: int(v * (1 - dark))) for x in (r, g, b)] + [a])
    x, y = round(cx - im.width / 2), round(by - im.height)
    sh = Image.new('RGBA', W.size); s = Image.new('RGBA', im.size, (18, 6, 40, 0)); s.putalpha(im.getchannel('A').point(lambda v: v * 110 // 255)); sh.paste(s, (x + 2, y + 6), s)
    W.alpha_composite(sh.filter(ImageFilter.GaussianBlur(4))); W.alpha_composite(im, (x, y))
def new(): return Image.new('RGBA', (320, 232))
def save(W, n): W.save(f'{A}gemshop/{n}.webp', quality=92, method=6)

W = new(); put(W, GEM(66), 84, 196, 14, dark=.12); put(W, GEM(58), 238, 200, -16, True, .12); put(W, GEM(112), 162, 214); save(W, 'p50')
W = new()
for cx, by, h, r, f, d in [(112, 150, 74, 10, 0, .2), (206, 148, 78, -12, 1, .2), (66, 206, 70, 16, 0, .08), (258, 206, 72, -14, 1, .08), (160, 218, 116, 0, 0, 0)]: put(W, GEM(h), cx, by, r, f, d)
save(W, 'p100')
W = new(); put(W, op('gemshop/topup.webp', 176), 160, 196, dark=.04)
for cx, by, h, r, f in [(58, 212, 74, 14, 0), (264, 212, 74, -14, 1), (112, 224, 66, -8, 1), (208, 224, 70, 8, 0)]: put(W, GEM(h), cx, by, r, f)
save(W, 'p300')
W = new(); put(W, op('gemshop/topup.webp', 150), 92, 158, 14, dark=.14); put(W, op('gemshop/topup.webp', 150), 232, 158, -14, True, .14); put(W, op('gemshop/topup.webp', 156), 162, 146, dark=.06)
put(W, op('nlt/act/chest.webp', 134), 160, 218)
for cx, by, h, r, f in [(46, 220, 76, 14, 0), (276, 220, 76, -14, 1), (92, 230, 56, -10, 1), (232, 230, 58, 10, 0)]: put(W, GEM(h), cx, by, r, f)
save(W, 'p1000')
W = new(); put(W, op('it/petegg.webp', 142), 216, 192, -10, True); put(W, op('it/petegg.webp', 142), 116, 192, 9)
for cx, by, h, r, f in [(60, 214, 78, 14, 0), (268, 214, 74, -14, 1), (166, 224, 98, 0, 0)]: put(W, GEM(h), cx, by, r, f)
save(W, 'starter')
