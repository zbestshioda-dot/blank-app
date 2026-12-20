# 🌉 wooden pier pieces (user 20 Dec) from tools/art_src/pier_sheet.png -> public/assets/pier.webp (+ .json: name -> x,y,w,h)
# Grey sheet background and its soft dark halo keyed out. Boxes are in the sheet's 2000-wide preview, scaled by K.
#   python3 tools/cut_pier.py
import json
import numpy as np
from PIL import Image, ImageFilter
SRC = 'tools/art_src/pier_sheet.png'; OUT = 'public/assets/pier'
im = Image.open(SRC).convert('RGB'); K = im.width / 2000
A = np.asarray(im).astype(int)
BOX = {   # preview boxes (x0, y0, x1, y1)
    'head': (900, 112, 1145, 335),     # land end: deck with two posts
    'deck': (72, 422, 288, 662),       # plain deck, side beams
    'post': (898, 422, 1145, 662),     # deck with posts both sides
    'end': (60, 745, 300, 968),        # far end on legs
    'hdeck': (1198, 448, 1438, 632),   # side-on deck (planks across): bridges that run left-right
    'pile': (155, 1062, 205, 1228),    # a bare pile
    'ripple': (1098, 1345, 1240, 1428),  # water rings round a pile
}
KEEP = {'pile': 40, 'ripple': 128}   # their own width (px) instead of the pier's
def piece(b):
    x0, y0, x1, y1 = [round(v * K) for v in b]; a = A[y0:y1, x0:x1]
    mx, mn = a.max(2), a.min(2); sat = mx - mn
    wood = (sat > 22) | (mx < 40)   # brown wood, dark outlines; grey background / its grey halo out
    wood = np.asarray(Image.fromarray((wood * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))) > 127
    ys, xs = np.where(wood.any(1))[0], np.where(wood.any(0))[0]
    rgba = np.dstack([a, wood * 255]).astype(np.uint8)[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
    return Image.fromarray(rgba)
P = {k: piece(b) for k, b in BOX.items()}
W = 128   # every piece scaled to 128 px across (the pier's width: 2 tiles)
for k in P:
    p = P[k]; w = KEEP.get(k, W); P[k] = p.resize((w, round(p.height * w / p.width)), Image.LANCZOS)
    a = np.asarray(P[k]).copy(); a[..., 3] = np.where(a[..., 3] > 128, 255, 0); P[k] = Image.fromarray(a)
x = 0; meta = {}; H = max(p.height for p in P.values())
out = Image.new('RGBA', (W * len(P) + 2 * len(P), H))
for k, p in P.items(): out.paste(p, (x, 0)); meta[k] = [x, 0, p.width, p.height]; x += p.width + 2
out.save(OUT + '.webp', quality=90, method=6); json.dump(meta, open(OUT + '.json', 'w'))
print(meta)
