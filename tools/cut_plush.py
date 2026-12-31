#!/usr/bin/env python3
"""The nine claw-machine toys as they stand at home: the bag's own pictures (tools/sheets/items_8.jpg), cut sharp. The gold one = the big glittering bear of arcade_plush.jpg.
-> public/assets/bld/pl_<toy>.webp (small) + pg_<toy>.webp (giant); atlas.json holds only their size (like cut_dec25.py).
Run: python3 tools/cut_plush.py, then bump AV in public/game.js
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import add_item_icons as I
from cut_season import HH, BLD
from plush_sharp import sharp
R = I.ROOT; J = os.path.join(R, 'public/assets/atlas.json')

def gold():
    a = np.asarray(Image.open(os.path.join(R, 'tools/sheets/arcade_plush.jpg')).convert('RGB')).astype(float)[600:, 1900:]
    mix = np.clip((np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) / 254, 0, 1); lab, n = nd.label(mix < .45); big = 1 + np.argmax(nd.sum(np.ones(lab.shape), lab, range(1, n + 1)))
    fg = nd.binary_erosion(nd.binary_fill_holes(lab == big), iterations=2); hole = mix > .8; fg &= ~hole
    im = Image.fromarray(np.dstack([a, nd.gaussian_filter(fg.astype(float), .7) * 255]).astype(np.uint8), 'RGBA'); return im.crop(im.getbbox())

def main():
    n = [i for i, s in enumerate(I.SHEETS) if 'py_duck' in s][0]; sh = Image.open(os.path.join(R, f'tools/sheets/items_{n + 1}.jpg')).convert('RGB'); w, h = sh.width // 4, sh.height // 2
    P = {k[3:]: I.cut(sh.crop((i % 4 * w, i // 4 * h, (i % 4 + 1) * w, (i // 4 + 1) * h))) for i, k in enumerate(I.SHEETS[n].split())}; P['gold'] = gold()
    j = json.load(open(J)); hd = set(j['hd'])
    for k, im in P.items():
        for pre, size in (('pl_', 132), ('pg_', 384)):
            z = min(1, size / max(im.size)); q = im.resize((round(im.width * z), round(im.height * z)), Image.LANCZOS); q = sharp(k, q) if pre == 'pg_' else q; q.save(os.path.join(BLD, f'{pre}{k}.webp'), 'WEBP', quality=90, method=6)
            j['sprites'][pre + k] = [*HH, round(q.width / 2.5), round(q.height / 2.5)]; hd.add(pre + k)
        print(k, im.size)
    j['hd'] = sorted(hd); json.dump(j, open(J, 'w'), separators=(',', ':'), ensure_ascii=False)

if __name__ == '__main__': main()
