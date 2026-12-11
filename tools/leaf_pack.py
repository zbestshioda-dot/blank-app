"""Cut the 16 leaf frames (2 rows x 8) from the leaf sheet into public/assets/login/leaves.webp (64 px cells)."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, 'tools'); from matte import matte
S = Image.open(sys.argv[1]).convert('RGB'); k = S.width / 1750
CX = [160, 365, 570, 775, 975, 1190, 1385, 1590]; ROWS = [(412, 605), (812, 1022)]
cuts = []
for y0, y1 in ROWS:
    for cx in CX:
        a = matte(np.asarray(S.crop(tuple(int(v * k) for v in (cx - 102, y0, cx + 102, y1)))))
        lab, n = ndimage.label(a[..., 3] > 20)
        if n:  # keep the leaf only (drop dashed wind arrows)
            big = np.argmax(np.bincount(lab.ravel())[1:]) + 1
            keep = ndimage.binary_dilation(lab == big, iterations=3); a[..., 3] = np.where(keep, a[..., 3], 0)
        ys, xs = np.where(a[..., 3] > 8); cuts.append(Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]))
C = 64; sc = (C - 4) / max(max(c.size) for c in cuts)
out = Image.new('RGBA', (C * 8, C * 2))
for i, c in enumerate(cuts):
    c = c.resize((max(1, round(c.width * sc)), max(1, round(c.height * sc))), Image.LANCZOS)
    out.alpha_composite(c, ((i % 8) * C + (C - c.width) // 2, (i // 8) * C + (C - c.height) // 2))
out.save('public/assets/login/leaves.webp', 'WEBP', lossless=True, method=6)
