#!/usr/bin/env python3
"""🏡 login page pieces made from the art already in public/assets/login (22 Dec):
  frame3.webp  tools/sheets/login_frame2.webp (wood + bougainvillea) with kraft paper instead of the salmon one
  field2.webp  the wooden text field without its icon slot (PIN + PIN again share one row on the sign-up tab)
  gifts.webp   what a new player really gets, 3 icons in a row: log cabin, coin, tools (56 px each, shown at 24-28)
  street_l_soft.webp, street_p_soft.webp   the dusk street out of focus and a bit darker, small: the loading screen's background (no blur filter while the phone is busy loading)
Run: python3 tools/login_art.py"""
import os
from collections import deque
from PIL import Image, ImageEnhance, ImageFilter, ImageOps
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets')
L = os.path.join(A, 'login')
near = lambda p, q, t: all(abs(p[i] - q[i]) <= t for i in range(3))

def frame():
    im = Image.open(os.path.join(A, '..', '..', 'tools', 'sheets', 'login_frame2.webp')).convert('RGBA'); px = im.load(); W, H = im.size
    PAPER, RIM, CREAM, EDGE = (229, 181, 152), (207, 148, 115), (230, 201, 148), (203, 167, 109)   # (kraft, dull gold: user-set 24 Dec, was cream)
    def flood(start, tp, tr, box=(0, 0, W, H)):   # the sheet itself, then its darker rim (the wood has a dark outline, so it stops there)
        got = set(start); q = deque(got)
        while q:
            x, y = q.popleft()
            for a, b in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if box[0] <= a < box[2] and box[1] <= b < box[3] and (a, b) not in got and px[a, b][3] > 200 and (near(px[a, b], PAPER, tp) or near(px[a, b], RIM, tr)): got.add((a, b)); q.append((a, b))
        return got
    seen = flood([(400, 500)], 20, 24)
    for bx in ((112, 132, 152, 166), (652, 132, 692, 166), (112, 950, 152, 986), (652, 950, 692, 986)):   # the little corners behind the braces
        seen |= flood([(x, y) for x in range(bx[0], bx[2]) for y in range(bx[1], bx[3]) if near(px[x, y], PAPER, 9)], 10, 9, bx)
    for x, y in seen:
        t = max(0, min(1, (px[x, y][2] - RIM[2]) / (PAPER[2] - RIM[2] - 6)))
        px[x, y] = tuple(round(EDGE[i] + (CREAM[i] - EDGE[i]) * t) for i in range(3)) + (255,)
    im.save(f'{L}/frame3.webp', quality=88, alpha_quality=95, method=6); print('frame3', len(seen), os.path.getsize(f'{L}/frame3.webp') // 1024, 'KB')

def field():
    im = Image.open(f'{L}/field.webp').convert('RGBA'); w, h = im.size; r = im.crop((w - 60, 0, w, h))
    o = Image.new('RGBA', (120, h)); o.paste(ImageOps.mirror(r), (0, 0)); o.paste(r, (60, 0))
    o.save(f'{L}/field2.webp', quality=92, method=6); print('field2', o.size, os.path.getsize(f'{L}/field2.webp'), 'B')

def gifts():
    o = Image.new('RGBA', (168, 56))
    for i, p in enumerate(['bld/hu_1.webp', 'nb/coin.webp', 'bld/x_toolbox.webp']):
        im = Image.open(f'{A}/{p}').convert('RGBA'); im = im.crop(im.getbbox()); k = 52 / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        o.alpha_composite(im, (i * 56 + (56 - im.width) // 2, 54 - im.height))
    o.save(f'{L}/gifts.webp', quality=90, method=6); print('gifts', os.path.getsize(f'{L}/gifts.webp'), 'B')

def soft():
    for n, blur, w in (('street_l', 4.5, 640), ('street_p', 6.5, 400)):
        im = Image.open(f'{L}/{n}.webp').convert('RGB').filter(ImageFilter.GaussianBlur(blur))
        ImageEnhance.Brightness(im).enhance(.85).resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{L}/{n}_soft.webp', quality=94, method=6); print(n + '_soft', os.path.getsize(f'{L}/{n}_soft.webp') // 1024, 'KB')
if __name__ == '__main__': frame(); field(); gifts(); soft()
