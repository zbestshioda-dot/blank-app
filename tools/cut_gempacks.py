"""💎 the diamond shop's packs: tools/sheets/gempacks.jpg (3 x 2 on flat magenta) -> public/assets/gemshop/p50|p100|p300|p1000|starter|first.webp   (python3 tools/cut_gempacks.py, then bump the ?v= of dsPic in public/topup.js)
All six stand on the same line of one see-through canvas; the four packs grow from the first to the last, as big as they are in the shop."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = os.path.join(R, 'public/assets/gemshop')
a = np.asarray(Image.open(os.path.join(R, 'tools/sheets/gempacks.jpg')).convert('RGB')).astype(np.float32); H, W = a.shape[:2]
pink = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]                      # how magenta: 250 on the paper, under 70 on every object (the eggs' pink spots)
al = np.clip((185 - pink) / 110, 0, 1); al = np.minimum(al, ndimage.grey_erosion(al, size=3) * .5 + al * .5)   # the edge pulled in half a pixel: no pink rim
col = np.clip((a - (1 - al[..., None]) * (255, 0, 255)) / np.maximum(al, .05)[..., None], 0, 255)
near = ndimage.binary_dilation(al < .98, iterations=6); ex = np.where(near, np.maximum(0, np.minimum(col[..., 0], col[..., 2]) - col[..., 1] - 6), 0); col[..., 0] -= ex; col[..., 2] -= ex   # JPEG lets the magenta run a few pixels into the line
hsv = np.asarray(Image.fromarray(col.astype(np.uint8)).convert('HSV')).astype(np.float32); blue = np.clip(1 - np.abs(hsv[..., 0] - 142) / 26, 0, 1) * np.clip((hsv[..., 1] - 30) / 40, 0, 1); blue = np.minimum(1, blue * 2)[..., None]   # only the diamonds: as deep a blue as the game's own 💎
g = col.mean(-1, keepdims=True); col = col * (1 - blue) + np.clip((g + (col - g) * 1.55 - 150) * 1.12 + 146, 0, 255) * blue
im = np.dstack([col, al * 255])

def size(p, w, h):   # shrink with the colour weighted by alpha
    k = p[..., 3:] / 255; q = np.dstack([p[..., :3] * k, p[..., 3:]]); q = np.dstack([np.asarray(Image.fromarray(q[..., i].astype(np.float32), 'F').resize((w, h), Image.LANCZOS)) for i in range(4)]); q = np.clip(q, 0, 255)
    return np.dstack([np.clip(q[..., :3] / np.maximum(q[..., 3:] / 255, .02), 0, 255), q[..., 3]])

CW, CH = 440, 320
for i, (n, h) in enumerate([('p50', 196), ('p100', 258), ('p300', 272), ('p1000', 314), ('starter', 314), ('first', 314)]):   # name, how tall it stands
    y, x = i // 3 * H // 2, i % 3 * W // 3; c = im[y:y + H // 2, x:x + W // 3]; m = c[..., 3] > 60; ys, xs = np.where(m); c = c[max(0, ys.min() - 2):ys.max() + 3, max(0, xs.min() - 2):xs.max() + 3]
    w = round(c.shape[1] * h / c.shape[0]); q = size(c, w, h); assert w <= CW, (n, w); o = np.zeros((CH, CW, 4)); o[CH - h - 2:CH - 2, (CW - w) // 2:(CW - w) // 2 + w] = q
    o = o.round().astype(np.uint8); o[o[..., 3] < 6] = 0; f = os.path.join(OUT, n + '.webp'); Image.fromarray(o).save(f, 'WEBP', quality=90, alpha_quality=100, method=6); print(n, w, 'x', h, os.path.getsize(f))
