#!/usr/bin/env python3
"""🗺️ District emblems on the place sign (public/placesign.js): small pictures of what stands there, taken from the map's own art.
python3 tools/cut_emblems.py  ->  public/assets/emblems.webp (one row of CELL x CELL cells, in the order of LIST; bump EMB_V in placesign.js)"""
import json, os
from PIL import Image
A = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets')
CELL, W, H = 168, 160, 156
atlas, sp = Image.open(f'{A}/atlas.webp').convert('RGBA'), json.load(open(f'{A}/atlas.json'))['sprites']
rides, rs = Image.open(f'{A}/rides.webp').convert('RGBA'), json.load(open(f'{A}/rides.json'))['s']
cut = lambda im, r: im.crop((r[0], r[1], r[0] + r[2], r[1] + r[3]))
def ferris():   # the wheel stands behind its stand, a gondola on every spoke end
    o, st, wh = Image.new('RGBA', (368, 450)), cut(rides, rs['fer_stand']), cut(rides, rs['fer_wheel'])
    o.alpha_composite(wh, (18, 0)); o.alpha_composite(st, (0, 60)); return o
LIST = [('bank', cut(atlas, sp['b_bank2_f'])), ('square', cut(atlas, sp['o_fountain'])), ('market', cut(atlas, sp['b_market_f'])), ('lake', cut(atlas, sp['w_lotus'])),
        ('fun', ferris()), ('temple', Image.open(f'{A}/watgate.webp').convert('RGBA')), ('housing', cut(atlas, sp['h_cottage4_f'])), ('toxic', cut(atlas, sp['tx_gate']))]
out = Image.new('RGBA', (CELL * len(LIST), CELL))
for i, (n, im) in enumerate(LIST):
    im = im.crop(im.getbbox()); k = min(W / im.width, H / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    out.alpha_composite(im, (i * CELL + (CELL - im.width) // 2, CELL - 4 - im.height)); print(n, im.size, f'x{k:.2f}')
out.save(f'{A}/emblems.webp', quality=88, method=6); print(os.path.getsize(f'{A}/emblems.webp') // 1024, 'KB')
