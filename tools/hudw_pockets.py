"""Cut out the white paper pockets the AI sheets leave trapped between a vine and the wood (hudw/*.webp).
Pockets are near-white and neutral (petals are pinker, frame paper is creamier). Run: python3 tools/hudw_pockets.py"""
import glob, numpy as np
from PIL import Image
from scipy import ndimage as nd
SKIP = ('cb', 'cb_on', 'paper', 'vine_tl', 'vine_br')
for p in sorted(glob.glob('public/assets/hudw/*.webp')):
    n = p.split('/')[-1][:-5]
    if n in SKIP: continue
    a = np.asarray(Image.open(p).convert('RGBA')).astype(np.int16)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    wh = (r > 200) & (g > 188) & (b > 145) & (r - b < 72) & (g <= r + 4) & (al > 0)
    pinkish = nd.binary_dilation((r > 230) & (b > 140) & (r - g > 20), iterations=4)   # petals: keep
    lab, k = nd.label(wh); sz = np.bincount(lab.ravel())
    nearp = set(np.unique(lab[pinkish]))
    kill = np.isin(lab, [i for i in range(1, k + 1) if 12 <= sz[i] <= 4000 and i not in nearp])
    if not kill.any(): continue
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    kill = nd.binary_dilation(kill, iterations=3) & (((r + g + b > 560) & (r - b < 45)) | ((mx - mn < 40) & (mx > 120)))   # the pale/grey anti-aliased rim too
    a[..., 3] = np.where(kill, 0, a[..., 3])
    Image.fromarray(a.astype(np.uint8)).save(p, quality=92, method=6)
    print(n, int(kill.sum()), 'px cut')
