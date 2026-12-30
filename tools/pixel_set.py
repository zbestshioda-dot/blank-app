#!/usr/bin/env python3
"""One hand for a set of pictures: the same pixel size on the screen and the same colours for every piece (skill pixel-art, "a set").
AI pictures only look like pixel art: soft edges, no real grid, another pixel size in every sheet. reduce() gives them a real grid.
  lib: from pixel_set import learn, reduce, load_pal, save_pal
       pal = learn([rgba, rgba …], 112)         the colours the pieces share
       im  = reduce(rgba, (w, h), pal, up=3)    w x h = the size ON THE SCREEN in css px, so 1 art pixel = 1 css px; saved up times bigger (sharp on phones; save lossless)
  python3 tools/pixel_set.py fit OUTDIR 48x48 PALETTE a.png b.png …   cut-out pictures (clear ground: tools/matte.py) -> OUTDIR/a.webp …; each fits inside the size, on its own shape;
                                     PALETTE missing = learnt from these pictures and saved (then it is the set's palette: never learnt again)
  python3 tools/pixel_set.py check a.webp …     is it on a real grid? how many colours? half-clear pixels?"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy.cluster.vq import kmeans2

def lab(rgb):   # sRGB 0-255 -> OKLab: distances like the eye sees them
    c = np.asarray(rgb, float) / 255; c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    m = np.cbrt(c @ np.array([[.4122214708, .2119034982, .0883024619], [.5363325363, .6806995451, .2817188376], [.0514459929, .1073969566, .6299787005]]))
    return m @ np.array([[.2104542553, 1.9779984951, .0259040371], [.793617785, -2.428592205, .7827717662], [-.0040720468, .4505937099, -.808675766]])

def learn(ims, n=112, seed=7):   # every piece weighs the same, however big its sheet is
    rng = np.random.default_rng(seed); s = []
    for im in ims:
        a = np.asarray(im.convert('RGBA')).reshape(-1, 4); a = a[a[:, 3] > 200][:, :3]; s.append(a[rng.integers(0, len(a), 6000)])
    s = np.concatenate(s); L = lab(s); _, k = kmeans2(L, n, iter=40, minit='++', seed=seed)
    return np.array([np.median(s[k == i], 0) for i in range(n) if (k == i).any()]).astype(np.uint8)

def save_pal(pal, path): Image.fromarray(pal[None]).save(path)
def load_pal(path): return np.unique(np.asarray(Image.open(path).convert('RGB')).reshape(-1, 3), axis=0)

def reduce(im, size, pal, up=3):   # the mean of each block, a little sharpened (outlines stay dark), then the nearest colour of the set; edges are clear or solid, nothing between
    w, h = size; r = im.convert('RGBA').convert('RGBa').resize((w, h), Image.BOX).convert('RGBA')
    q = np.asarray(r.filter(ImageFilter.UnsharpMask(.8, 30, 0)))[..., :3]; clear = np.asarray(r)[..., 3] < 128
    c = ((lab(q)[:, :, None] - lab(pal)) ** 2).sum(-1); k = c.argmin(2); one = np.eye(len(pal), dtype=np.float32)
    for _ in range(3):   # two colours about as near: the pixel takes its neighbours' one, so flat wood has no stray dots
        p = np.pad(k, 1, mode='edge'); k = (c - .0004 * sum(one[x] for x in (p[1:-1, :-2], p[1:-1, 2:], p[:-2, 1:-1], p[2:, 1:-1]))).argmin(2)
    o = np.dstack([pal[k], np.full((h, w), 255, np.uint8)]); o[clear] = 0
    return Image.fromarray(o).resize((w * up, h * up), Image.NEAREST)

def grid_of(a):   # biggest block size every block of which is one flat colour
    for n in range(12, 1, -1):
        h, w = a.shape[:2]
        if h % n or w % n: continue
        b = a.reshape(h // n, n, w // n, n, 4).swapaxes(1, 2)
        if (b == b[:, :, :1, :1]).all(): return n
    return 1

def fit(out, size, pal, files):
    W, H = map(int, size.split('x')); ims = [Image.open(f).convert('RGBA') for f in files]; ims = [im.crop(im.getchannel('A').point(lambda v: 255 * (v > 24)).getbbox()) for im in ims]
    if not os.path.exists(pal): save_pal(learn(ims), pal); print('new palette', pal)
    P = load_pal(pal); os.makedirs(out, exist_ok=True)
    for f, im in zip(files, ims):
        k = min(W / im.width, H / im.height); o = os.path.join(out, os.path.splitext(os.path.basename(f))[0] + '.webp')
        reduce(im, (max(1, round(im.width * k)), max(1, round(im.height * k))), P).save(o, lossless=True, method=6); check(o)

def check(f):
    a = np.asarray(Image.open(f).convert('RGBA')); v = a[a[..., 3] > 0]; soft = ((a[..., 3] > 0) & (a[..., 3] < 255)).mean(); n = grid_of(a); ok = n > 1 and not soft
    print(f'{"ok " if ok else "BAD"} {f}: {a.shape[1]}x{a.shape[0]}, grid {n}, {len(np.unique(v[:, :3], axis=0))} colours, half-clear {soft:.1%}'); return ok

if __name__ == '__main__':
    c, *a = sys.argv[1:] or ['']
    if c == 'fit' and len(a) > 3: fit(a[0], a[1], a[2], a[3:])
    elif c == 'check' and a: sys.exit(not all([check(f) for f in a]))
    else: sys.exit(__doc__)
