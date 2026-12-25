#!/usr/bin/env python3
"""Cut the cozy Thai HUD kit (tools/art_src/nlt_kit/{a,b,c}.png, ChatGPT, 14 Dec) into public/assets/nlt/*.webp.
Parts the user scribbled red (stat bars, money plate, hotbar, car button) are skipped; c.png replaces the money plate.
python3 -I tools/add_nlt_kit.py   (then bump ?v= in the 'NLT kit' block of public/css/)"""
import os
from PIL import Image, ImageDraw
S = os.path.join(os.path.dirname(__file__), 'art_src', 'nlt_kit')
O = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'nlt'); os.makedirs(O, exist_ok=True)
CUT = {  # name: (sheet, box, max side px)
 'ring':    ('a', (700, 0, 970, 270), 160),
 'nameplate': ('a', (962, 80, 1500, 240), 320),
 'ticker':  ('a', (30, 495, 1010, 638), 640),
 'minimap': ('a', (1045, 505, 1495, 940), 256),
 'slot':    ('a', (100, 852, 262, 1022), 112),
 'slot_on': ('a', (262, 845, 512, 1022), 150),
 'window':  ('b', (10, 5, 850, 960), 384),
 'title':   ('b', (865, 20, 1530, 280), 400),
 'close':   ('b', (855, 325, 1082, 560), 96),
 'btn_gold':  ('b', (1080, 295, 1525, 450), 300),
 'btn_green': ('b', (1080, 455, 1525, 610), 300),
 'action':  ('b', (850, 605, 1190, 1005), 200),
 'plate':   ('c', None, 400),
 'fr_sq':   ('d', (70, 0, 605, 550), 160),
 'fr_sq_dn': ('d', (665, 0, 1205, 555), 160),
 'fr_sq_on': ('d', (25, 585, 620, 1160), 176),
 'fr_round': ('d', (650, 585, 1205, 1160), 160),
}
# 9-slice copies: the centre ornament on the top/bottom edge is painted over with a plain column (it would stretch)
PLAIN = {'window': [(0.27, 0.73, 0.25)], 'ticker': [(0.39, 0.69, 0.36)], 'title': [(0.29, 0.71, 0.26)]}   # (from, to, plain column) as parts of the width
def deorn(im, spans):
    im = im.copy()
    for a, b, c in spans:
        col = im.crop((int(c * im.width), 0, int(c * im.width) + 1, im.height))
        for x in range(int(a * im.width), int(b * im.width)): im.paste(col, (x, 0))
    return im
for nm, (sh, box, mx) in CUT.items():
    im = Image.open(os.path.join(S, sh + '.png')).convert('RGBA')
    if box: im = im.crop(box)
    a = im.getchannel('A').point(lambda v: 0 if v < 48 else v)   # drop the faint fringe
    im.putalpha(a); im = im.crop(a.getbbox())
    k = mx / max(im.size)
    if k < 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(os.path.join(O, nm + '.webp'), quality=90, method=6); print(nm, im.size)
    if nm == 'title': im.crop((int(im.width * .29), 0, int(im.width * .71), int(im.height * .34))).save(os.path.join(O, 'flower.webp'), quality=90, method=6)
    if nm in PLAIN: deorn(im, PLAIN[nm]).save(os.path.join(O, nm + '9.webp'), quality=90, method=6)

# 🕳️ frames with the cream middle cut out (fr_*_hole): the icon tile shows through underneath and fits the hole
for nm in ('fr_sq', 'fr_sq_dn', 'fr_sq_on', 'fr_round'):
    im = Image.open(os.path.join(O, nm + '.webp')).convert('RGBA'); w, h = im.size
    rgb = im.convert('RGB'); ImageDraw.floodfill(rgb, (w // 2, h // 2), (255, 0, 255), thresh=60)
    a = im.getchannel('A'); px = rgb.load(); ap = a.load()
    xs, ys = [], []
    for y in range(h):
        for x in range(w):
            if px[x, y] == (255, 0, 255): ap[x, y] = 0; xs.append(x); ys.append(y)
    im.putalpha(a); im.save(os.path.join(O, nm + '_hole.webp'), quality=90, method=6)
    print(nm, 'hole %.1f%% %.1f%% %.1f%% %.1f%%' % (min(xs) / w * 100, min(ys) / h * 100, (max(xs) + 1 - min(xs)) / w * 100, (max(ys) + 1 - min(ys)) / h * 100))
