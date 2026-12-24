"""🥚 ลุงทุ่ง's nest (public/breedview.js): tools/sheets/breed_nest.jpg (2 rows x 4, magenta) -> public/assets/breed/*.webp
    python3 tools/cut_breed.py     (then bump BR_V in public/breedview.js)
nest + nest_f (its front rim alone: drawn over the feet of the pet that sits in it), inc (the incubator, lit), egg1..4 (whole, cracked, bursting, two halves: all four on one canvas, so nothing jumps)"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); O = os.path.join(R, 'public/assets/breed'); os.makedirs(O, exist_ok=True)
im = Image.open(os.path.join(R, 'tools/sheets/breed_nest.jpg')).convert('RGB'); a = np.asarray(im).astype(int); H, W = a.shape[:2]
r, g, b = a[..., 0], a[..., 1], a[..., 2]
bg = (r > 90) & (b > 90) & (g < .62 * np.minimum(r, b)) & (abs(r - b) < 70); lab, n = ndi.label(bg); edge = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]]); bg = np.isin(lab, edge[edge > 0])
m = ~ndi.binary_dilation(bg, iterations=2); al = np.clip(ndi.gaussian_filter(m.astype(float), 1.1) * 1.25 - .12, 0, 1) * m
c = a.astype(float); near = ndi.binary_dilation(bg, iterations=5) & m; sp = np.clip(np.minimum(c[..., 0], c[..., 2]) - c[..., 1], 0, None) * near; c[..., 0] -= sp * .55; c[..., 2] -= sp   # the pink light on the outline goes
full = Image.fromarray(np.dstack([np.clip(c, 0, 255), al * 255]).astype(np.uint8))
cell = lambda i: full.crop((i % 4 * W // 4, i // 4 * H // 2, (i % 4 + 1) * W // 4, (i // 4 + 1) * H // 2))
def box(p): return p.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()
def save(p, k, w): p = p.resize((w, round(p.height * w / p.width)), Image.LANCZOS); p.save(os.path.join(O, k + '.webp'), 'WEBP', quality=88, method=6); print(k, p.size, os.path.getsize(os.path.join(O, k + '.webp')))
nest = cell(0); nest = nest.crop(box(nest)); save(nest, 'nest', 300)
f = np.asarray(nest).copy(); h, w = f.shape[:2]; y, x = np.mgrid[:h, :w]; u = np.clip(1 - ((x - w / 2) / (w * .425)) ** 2, 0, 1); f[..., 3][y < h * .36 + h * .262 * np.sqrt(u)] = 0; save(Image.fromarray(f), 'nest_f', 300)
inc = cell(3); save(inc.crop(box(inc)), 'inc', 260)
E = [cell(i) for i in (4, 5, 6, 7)]; B = [box(e) for e in E]; side = max(max(q[2] - q[0], q[3] - q[1]) for q in B); base = max(q[3] for q in B)
for i, (e, q) in enumerate(zip(E, B)):
    cx = (q[0] + q[2]) // 2; t = Image.new('RGBA', (side, side)); t.alpha_composite(e.crop((q[0], q[1], q[2], q[3])), (side // 2 - (cx - q[0]), side - (q[3] - q[1]))); save(t, f'egg{i + 1}', 220)
