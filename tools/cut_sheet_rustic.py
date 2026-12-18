"""Cut a flat-background sheet into pieces split by empty columns (tools/sheets/*.jpg) -> RGBA PNGs.
python3 tools/cut_sheet_rustic.py <sheet> <outdir>  (background colour = median of the border)"""
import sys, os
from PIL import Image
import numpy as np
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
im = np.asarray(Image.open(src).convert('RGB')).astype(int)
H, W, _ = im.shape
border = np.concatenate([im[0], im[-1], im[:, 0], im[:, -1]])
bg = np.median(border, axis=0)
d = np.sqrt(((im - bg) ** 2).sum(2))
alpha = np.clip((d - 38) * 8, 0, 255).astype(np.uint8)   # soft edge, then hard cut below
alpha[d < 46] = 0; alpha[d >= 46] = 255
cols = (alpha > 0).sum(0) > 2
segs, x = [], 0
while x < W:
    if cols[x]:
        s = x
        while x < W and cols[x]: x += 1
        segs.append((s, x))
    x += 1
merged = []   # join pieces with tiny gaps (< 12 px)
for s, e in segs:
    if merged and s - merged[-1][1] < 12: merged[-1] = (merged[-1][0], e)
    else: merged.append((s, e))
merged = [m for m in merged if m[1] - m[0] > 20]
rgba = np.dstack([im.astype(np.uint8), alpha])
for i, (s, e) in enumerate(merged):
    a = alpha[:, s:e]; rows = np.where((a > 0).sum(1) > 1)[0]
    piece = Image.fromarray(rgba[rows[0]:rows[-1] + 1, s:e], 'RGBA')
    piece.save(os.path.join(out, f'{i}.png')); print(i, piece.size, 'bg', bg.astype(int))
