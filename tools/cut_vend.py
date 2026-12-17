"""Cut the vending-machine minigame art (tools/sheets/vend_*.jpg) into public/assets/vend/*.webp."""
import os, sys, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); from matte import matte
OUT = 'public/assets/vend'; os.makedirs(OUT, exist_ok=True)

def runs(m, gap=8):  # [start,end) spans where m is true, joining gaps < gap
    out, s, last = [], None, -99
    for i, v in enumerate(m):
        if v:
            if s is None or i - last > gap:
                if s is not None: out.append((s, last + 1))
                s = i
            last = i
    if s is not None: out.append((s, last + 1))
    return [r for r in out if r[1] - r[0] > 20]

def pieces(name, rows=1):
    rgba = matte(np.asarray(Image.open(f'tools/sheets/{name}.jpg').convert('RGB')))
    a = rgba[..., 3] > 20; res = []
    for y0, y1 in runs(a.any(1), 30)[:rows]:
        for x0, x1 in runs(a[y0:y1].any(0), 30):
            sub = rgba[y0:y1, x0:x1]; ys = np.where((sub[..., 3] > 20).any(1))[0]
            res.append(sub[ys[0]:ys[-1] + 1])
    return res

def save(im, f, h=None, w=None):
    im = Image.fromarray(im) if not isinstance(im, Image.Image) else im
    if h: im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    if w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(f'{OUT}/{f}.webp', quality=88, method=6); return im.size

def strip(ims, f, h):  # same-height frames side by side, each padded to the widest
    ims = [Image.fromarray(i) for i in ims]
    ims = [i.resize((round(i.width * h / i.height), h), Image.LANCZOS) for i in ims]
    W = max(i.width for i in ims); s = Image.new('RGBA', (W * len(ims), h))
    for k, i in enumerate(ims): s.paste(i, (k * W + (W - i.width) // 2, 0))
    s.save(f'{OUT}/{f}.webp', quality=88, method=6); print(f, W, h, len(ims))

m = pieces('vend_machine'); assert len(m) == 3, len(m); strip(m, 'machine', 240)
d = pieces('vend_drinks', 2); assert len(d) == 12, len(d)
strip(d[:6], 'drinks', 72); strip(d[6:], 'crates', 96)
c = pieces('vend_customers'); assert len(c) == 4, len(c); strip(c, 'customers', 150)
# spots: 2x2 square cells with a dark frame; crop just inside the frame, keep opaque
sp = np.asarray(Image.open('tools/sheets/vend_spots.jpg').convert('RGB')).astype(int)
dark = sp.sum(2) < 200; ys = runs(dark.mean(1) > .2 * 0 + (dark.sum(1) > 200), 4); xs = runs(dark.sum(0) > 200, 4)
cells = []
H, W = dark.shape; rr = runs(dark[:, W // 4] | dark[:, 3 * W // 4], 40) if False else None
# find frames by scanning: rows/cols where many dark px
rowsd = np.where(dark.sum(1) > W * .25)[0]; colsd = np.where(dark.sum(0) > H * .25)[0]
def groups(v):
    g = [[v[0]]]
    for x in v[1:]:
        (g[-1].append(x) if x - g[-1][-1] < 6 else g.append([x]))
    return [(min(k), max(k)) for k in g]
R, C = groups(rowsd), groups(colsd); print('frame lines', R, C)
assert len(R) == 4 and len(C) == 4
im = Image.open('tools/sheets/vend_spots.jpg').convert('RGB'); out = []
for i in (0, 2):
    for j in (0, 2):
        out.append(im.crop((C[j][1] + 3, R[i][1] + 3, C[j + 1][0] - 2, R[i + 1][0] - 2)).resize((360, 360), Image.LANCZOS))
for k, o in enumerate(out): o.resize((300, 300), Image.LANCZOS).save(f'{OUT}/spot{k}.webp', quality=80, method=6)  # one file per spot: only the one shown loads
print('spots ok')
