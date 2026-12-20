# 🌊 pond banks (user 20 Dec): cut the grassy cliff pieces out of the ground sheet into public/assets/bank.webp.
# 10 frames of F x F, each one water tile (public/ground.js bankDraw): T0 T1 T2 lawn above · L lawn left · R lawn right ·
# B lawn below · CUL/CUR lawn only up-left / up-right · KUR/KUL lawn above and right / left.
# Only the brown cliff and the grass tufts hanging over it are kept (the game's own lawn tile is the grass), pushed against
# the lawn side of the tile so every piece starts right at the lawn's edge.   python3 tools/cut_bank.py
import numpy as np
from PIL import Image, ImageFilter
SRC = 'tools/art_src/ground_sheet.jpg'; OUT = 'public/assets/bank.webp'
F = 128; U = 80.0   # sheet pixels per game tile (the sheet's own tile is 146: banks drawn ~1.8x bolder)
im = np.asarray(Image.open(SRC).convert('RGB')).astype(int)

def cliff(x0, y0, x1, y1):   # rgba: brown cliff + the grass within a few px of it; water and open grass clear
    a = im[y0:y1, x0:x1]; r, g, b = a[..., 0], a[..., 1], a[..., 2]
    brown = (r > b + 12) & (r >= g - 5); grass = (g > b + 20) & (g >= r - 25)
    near = np.asarray(Image.fromarray((brown * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
    al = brown | (grass & near)
    return np.dstack([a, al * 255]).astype(np.uint8)

def trim(a, top=False, left=False, right=False):   # push the piece against those tile edges
    al = a[..., 3] > 0; ys = np.where(al.any(1))[0]; xs = np.where(al.any(0))[0]
    if top: a = a[ys[0]:]
    if left: a = a[:, xs[0]:]
    if right: a = a[:, :xs[-1] + 1]
    return a

def fill(a, top=False, left=False, right=False):   # no water gaps between the lawn edge and the cliff
    a = a.copy(); al = a[..., 3] > 0; m = np.zeros_like(al)
    if top: m |= np.flipud(np.cumsum(np.flipud(al), 0) > 0)
    if left: m |= np.fliplr(np.cumsum(np.fliplr(al), 1) > 0)
    if right: m |= np.cumsum(al, 1) > 0
    a[..., 3] = np.where(al | m, 255, 0); return a

def frame(): return Image.new('RGBA', (F, F), (0, 0, 0, 0))
def put(fr, a, ax, ay):   # a at the sheet scale; ax/ay 0 = against left/top, 1 = against right/bottom
    h, w = a.shape[:2]; W, H = max(1, round(w / U * F)), max(1, round(h / U * F))
    p = np.asarray(Image.fromarray(a).resize((W, H), Image.LANCZOS)).copy(); p[..., 3] = np.where(p[..., 3] > 128, 255, 0)
    fr.alpha_composite(Image.fromarray(p), (round(ax * (F - W)), round(ay * (F - H))))

def vslice(x0, x1, ya, yb, side):   # a straight stretch of a side cliff, stretched to one tile, ends lined up
    a = cliff(x0, ya, x1, yb); al = a[..., 3] > 0
    edge = [np.where(r)[0][-1] if side == 'L' and r.any() else np.where(r)[0][0] if r.any() else 0 for r in al]
    best = min((abs(edge[i] - edge[j]), i, j) for i in range(len(edge)) for j in range(i + 45, min(len(edge), i + 75)))
    a = fill(trim(a[best[1]:best[2]], left=side == 'L', right=side == 'R'), left=side == 'L', right=side == 'R')
    return np.asarray(Image.fromarray(a).resize((a.shape[1], int(U)), Image.LANCZOS))

frames = {}
t = fill(trim(cliff(950, 1782, 1030, 1845), top=True), top=True)                       # under a lawn: the long strip's brown stretch
for i, k in enumerate(('T0', 'T1', 'T2')):
    f = frame(); put(f, t[:, ::-1] if i == 1 else t, 0, 0); frames[k] = f
f = frame(); put(f, vslice(1695, 1745, 1760, 1850, 'L'), 0, 0); frames['L'] = f      # island's right side
f = frame(); put(f, vslice(1480, 1531, 1760, 1850, 'R'), 1, 0); frames['R'] = f      # island's left side
g = t[:9].copy(); r_, g_, b_ = g[..., 0].astype(int), g[..., 1].astype(int), g[..., 2].astype(int)   # lawn below: the tuft row, upside down
g[..., 3] = np.where((g_ > b_ + 20) & (g_ >= r_ - 25) & (g[..., 3] > 0), 255, 0); g = g[::-1]
f = frame(); put(f, g, 0, 1); frames['B'] = f
def corner(L, T, flip):   # lawn only on the diagonal: the side cliff (L) and the one under the lawn (T) meet in a rounded corner
    l, t = np.asarray(L), np.asarray(T)
    if flip: l, t = l[:, ::-1], t[:, ::-1]
    wl = np.where((l[..., 3] > 0).any(0))[0][-1] + 1; ht = np.where((t[..., 3] > 0).any(1))[0][-1] + 1
    o = np.zeros_like(l); yy, xx = np.mgrid[0:ht, 0:wl]
    use_l = yy / ht < xx / wl   # upper-right of the diagonal: the side cliff carries on down; lower-left: the strip carries on right
    o[:ht, :wl] = np.where(use_l[..., None], l[:ht, :wl], t[:ht, :wl])
    rr = ((xx / wl) ** 2 + (yy / ht) ** 2) > 1.0   # round off the outer corner
    o[:ht, :wl, 3] = np.where(rr, 0, o[:ht, :wl, 3])
    o = Image.fromarray(o); return o.transpose(Image.FLIP_LEFT_RIGHT) if flip else o
frames['CUL'] = corner(frames['L'], frames['T0'], False); frames['CUR'] = corner(frames['R'], frames['T0'], True)
k = fill(trim(cliff(1330, 1790, 1450, 1885), top=True, right=True), top=True, right=True)           # the strip turning down: lawn above + right
k = k[:, -int(U):]   # exactly one tile wide: meets the next strip
f = frame(); put(f, k, 1, 0); frames['KUR'] = f; frames['KUL'] = f.transpose(Image.FLIP_LEFT_RIGHT)
ORDER = ['T0', 'T1', 'T2', 'L', 'R', 'B', 'CUL', 'CUR', 'KUR', 'KUL']
out = Image.new('RGBA', (F * len(ORDER), F))
for i, k in enumerate(ORDER): out.paste(frames[k], (i * F, 0))
out.save(OUT, quality=90, method=6); print(OUT, ORDER)
