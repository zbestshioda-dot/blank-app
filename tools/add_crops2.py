"""Crop growth sprites (tools/sheets/crop_<id>.jpg: 1 row x 4 frames on beige: seed, sprout, half-grown, ripe)
-> public/assets/crops.webp (+ held tools -> ftools.webp), 8 rows (CROPS order) x 4 cols, CW x CH per cell, plant bottom-centred.
One scale factor per crop so the plant visibly grows.   python3 tools/add_crops2.py [preview.png]
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.join(os.path.dirname(__file__), '..')
CROPS = ['rice', 'corn', 'chili', 'durian', 'tomato', 'sunflower', 'pumpkin', 'watermelon']
CW, CH = 96, 112

def frames(path, nf=4):
    a = np.asarray(Image.open(path).convert('RGB')).astype(int)
    bgc = np.median(np.concatenate([a[:10].reshape(-1, 3), a[-10:].reshape(-1, 3), a[:, :10].reshape(-1, 3)]), 0)
    fg = np.sqrt(((a - bgc) ** 2).sum(-1)) > 38
    fg = ndimage.binary_opening(fg, iterations=1)
    lab, n = ndimage.label(fg); sizes = ndimage.sum(fg, lab, range(1, n + 1))
    fg = np.isin(lab, 1 + np.nonzero(sizes >= 1500)[0])            # drop crumbs / specks
    fg = ndimage.binary_fill_holes(fg) & (np.sqrt(((a - bgc) ** 2).sum(-1)) > 22) | fg
    cols = np.nonzero(fg.any(0))[0]; runs = np.split(cols, np.nonzero(np.diff(cols) > 30)[0] + 1)
    runs = sorted(runs, key=len, reverse=True)[:nf]; runs.sort(key=lambda r: r[0])
    assert len(runs) == nf, (path, len(runs))
    out = []
    for r in runs:
        m = fg[:, r[0]:r[-1] + 1]; rows = np.nonzero(m.any(1))[0]; y0, y1 = rows[0], rows[-1] + 1
        rgba = np.dstack([a[y0:y1, r[0]:r[-1] + 1], (m[y0:y1] * 255)]).astype(np.uint8)
        out.append(Image.fromarray(rgba, 'RGBA'))
    return out

sheet = Image.new('RGBA', (CW * 4, CH * len(CROPS)))
for row, c in enumerate(CROPS):
    fr = frames(os.path.join(ROOT, 'tools', 'sheets', f'crop_{c}.jpg'))
    k = min((CW - 4) / max(f.width for f in fr), (CH - 2) / max(f.height for f in fr))
    for col, f in enumerate(fr):
        g = f.resize((max(1, round(f.width * k)), max(1, round(f.height * k))), Image.NEAREST)
        sheet.paste(g, (col * CW + (CW - g.width) // 2, row * CH + CH - g.height), g)
sheet.save(os.path.join(ROOT, 'public', 'assets', 'crops.webp'), lossless=True)
if len(sys.argv) > 1:
    bg = Image.new('RGBA', sheet.size, (90, 140, 70, 255)); bg.alpha_composite(sheet); bg.save(sys.argv[1])
# 🧰 held farm tools (tools/sheets/farm_tools.jpg: hoe, watering can, seed bag, axe, pickaxe) -> ftools.webp, 5 x 64px
tl = frames(os.path.join(ROOT, 'tools', 'sheets', 'farm_tools.jpg'), 5); T = 64; ts = Image.new('RGBA', (T * 5, T))
k = (T - 2) / max(max(f.width, f.height) for f in tl)
for i, f in enumerate(tl):
    g = f.resize((round(f.width * k), round(f.height * k)), Image.NEAREST); ts.paste(g, (i * T + (T - g.width) // 2, (T - g.height) // 2), g)
ts.save(os.path.join(ROOT, 'public', 'assets', 'ftools.webp'), lossless=True)
print('crops.webp', sheet.size, 'ftools.webp', ts.size)
