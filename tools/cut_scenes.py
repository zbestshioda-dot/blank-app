#!/usr/bin/env python3
"""The 12 backdrops behind the characters (public/scenes.js): tools/sheets/scenes_{a,b}.png (2 x 3 scenes, magenta bars; prompts docs/design/scene_prompts.md)
-> public/assets/scene/0.webp … 11.webp, 320x138, the same colours for all (tools/palette_scene.png).   python3 tools/cut_scenes.py   then bump SC_V in public/scenes.js"""
import os
import numpy as np
from PIL import Image
from scipy.ndimage import median_filter
from pixel_set import learn, load_pal, reduce, save_pal
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../public/assets/scene'); PAL = os.path.join(HERE, 'palette_scene.png'); W, H = 320, 138

def runs(bar):   # the stretches between the bars
    e = np.flatnonzero(np.diff(np.r_[1, bar.astype(int), 1])); return [(a, b) for a, b in zip(e[::2], e[1::2]) if b - a > 100]
def cells(f):
    a = np.asarray(Image.open(f).convert('RGB')).astype(int); m = (a[..., 0] > 200) & (a[..., 1] < 70) & (a[..., 2] > 200)
    for y0, y1 in runs(m.mean(1) > .9):
        for x0, x1 in runs(m[y0:y1].mean(0) > .9): yield Image.fromarray(a[y0 + 3:y1 - 3, x0 + 3:x1 - 3].astype(np.uint8))
def shape(im):   # cut to 320:138 without moving the ground line (70% down): a little off the sides, or off top and bottom in proportion
    w, h = im.size; k = min(w / W, h / H); cw, ch = W * k, H * k; x = (w - cw) / 2; y = (h - ch) * .7; return im.crop((round(x), round(y), round(x + cw), round(y + ch)))
def carpet(im):   # the stage: no gravel on the red carpet
    a = np.asarray(im).copy(); y = int(a.shape[0] * .73); a[y:] = median_filter(a[y:], size=(5, 31, 1)); return Image.fromarray(a)

L = [shape(im) for s in 'ab' for im in cells(f'{HERE}/sheets/scenes_{s}.png')]; assert len(L) == 12, len(L)
L[11] = carpet(L[11])
if not os.path.exists(PAL): save_pal(learn(L, 224), PAL)
P = load_pal(PAL); os.makedirs(OUT, exist_ok=True); n = 0
for i, im in enumerate(L):
    o = f'{OUT}/{i}.webp'; reduce(im, (W, H), P, up=1).convert('RGB').save(o, lossless=True, method=6); n += os.path.getsize(o)
print(12, 'scenes', n // 1024, 'KB')
