#!/usr/bin/env python3
"""The neighbours' square (29 Dec), from the owner's pictures tools/sheets/social/{soc_things,pinto_bg,pot_town,pot_bg}.webp (magenta; prompts docs/design/social_prompts.md)
-> public/assets/social/things.webp (4 x 3 cells of 200, foot at y 196: pinto, wrapped, with a note, letters | four open tiers | card, true, made up, back) + pinto_bg.webp + pot_bg.webp
 + bld/nbpot_1..3.webp (lid on, cooking, ready; sizes in atlas.json `hd`)
Run: python3 tools/cut_social.py, then bump NG_V in public/neighview.js and AV in public/game.js"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_season import HH, BLD
A = 'public/assets/'; O = A + 'social/'; os.makedirs(O, exist_ok=True); src = lambda k: np.asarray(Image.open(f'tools/sheets/social/{k}.webp').convert('RGB'))
def cut(rgb):   # how much magenta is in a pixel = how see-through it is, anywhere in the picture (no purple is drawn in these)
    a = rgb.astype(float); f = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]; f = np.clip((f - 26) / 190, 0, 1); al = 1 - f; k = np.maximum(al, .15)[..., None]; c = np.clip((a - (1 - k) * np.array([255, 0, 255])) / k, 0, 255)
    pink = np.clip(np.minimum(c[..., 0], c[..., 2]) - c[..., 1] - 12, 0, None) * (nd.minimum_filter(al, 5) < .5); c[..., 0] -= pink; c[..., 2] -= pink   # what is left of it on the outline
    al = np.minimum(al, (al + nd.grey_erosion(al, size=3)) / 2); al[al < .06] = 0; im = np.dstack([c, al * 255]).round().astype(np.uint8)
    lab, n = nd.label(im[..., 3] > 60); sz = nd.sum(np.ones(lab.shape), lab, range(1, n + 1)); im[~nd.binary_dilation(np.isin(lab, 1 + np.nonzero(sz > sz.max() * .02)[0]), iterations=2)] = 0
    return Image.fromarray(im, 'RGBA')
box = lambda im: im.crop(im.getbbox())
fit = lambda im, z: im.resize((max(1, round(im.width * z)), max(1, round(im.height * z))), Image.LANCZOS)
a = src('soc_things'); C = 200; o = Image.new('RGBA', (C * 4, C * 3)); h, w = a.shape[0] / 3, a.shape[1] / 4
for r in range(3):
    R = [box(cut(a[round(r * h):round((r + 1) * h), round(c * w):round((c + 1) * w)])) for c in range(4)]; z = 192 / max(max(i.size) for i in R)
    for c, i in enumerate(R): i = fit(i, z); o.paste(i, (c * C + (C - i.width) // 2, r * C + C - 4 - i.height), i)
o.save(O + 'things.webp', quality=92, method=6)
for k in ('pinto_bg', 'pot_bg'): Image.fromarray(src(k)).save(O + k + '.webp', quality=86, method=6)
J = A + 'atlas.json'; j = json.load(open(J)); hd = set(j['hd']); a = src('pot_town')
for n in range(3):   # the same frame for all three, so the pot never jumps when it changes; only the steam makes the last one taller
    im = cut(a[:, 34 + 433 * n:434 + 433 * n]); q = np.asarray(im).copy(); m = q[..., 2].astype(int) > q[..., 1].astype(int) + 4; q[..., 2] = np.where(m, np.minimum(q[..., 2], (q[..., 1] * .82).astype(np.uint8)), q[..., 2]); im = Image.fromarray(q, 'RGBA')   # the magenta in the glow and the steam: warm
    y0 = im.getbbox()[1]; im = im.crop((0, y0, 400, 624)); k = f'nbpot_{n + 1}'; im.save(f'{BLD}/{k}.webp', 'WEBP', quality=92, method=6); w = 132; j['sprites'][k] = [*HH, w, round(w * im.height / im.width)]; hd.add(k); print(k, im.size, j['sprites'][k][2:])
j['hd'] = sorted(hd); json.dump(j, open(J, 'w'), separators=(',', ':'), ensure_ascii=False)
