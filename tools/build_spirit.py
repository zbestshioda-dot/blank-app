# 👻 cut the chibi spirit sheet (3x3: front, back, side) into public/assets/spirit.webp, 3x3 frames of 64px, grey bg removed
from PIL import Image
import numpy as np
from scipy import ndimage
src = Image.open('tools/art_src/spirit_chibi.png').convert('RGB'); a = np.asarray(src).astype(int)
mx, mn, mean = a.max(2), a.min(2), a.mean(2)
bg = (mx - mn < 22) & (mean > 90) & (mean < 175)
lab, _ = ndimage.label(bg); edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
bg = np.isin(lab, list(edge))
rgba = np.dstack([a, np.where(bg, 0, 255)]).astype(np.uint8)
im = Image.fromarray(rgba, 'RGBA'); W, H = im.size; F = 64
out = Image.new('RGBA', (F * 3, F * 3))
for r in range(3):
    for c in range(3):
        cell = im.crop((c * W // 3, r * H // 3, (c + 1) * W // 3, (r + 1) * H // 3)); bb = cell.getbbox()
        cell = cell.crop(bb); s = (F - 4) / max(cell.size); cell = cell.resize((max(1, round(cell.size[0] * s)), max(1, round(cell.size[1] * s))), Image.LANCZOS)
        out.paste(cell, (c * F + (F - cell.size[0]) // 2, r * F + F - 2 - cell.size[1]), cell)
out.save('public/assets/spirit.webp', 'WEBP', lossless=True); print(out.size)
