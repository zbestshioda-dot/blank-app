#!/usr/bin/env python3
"""Icon sheet 2 (prompt: tools/sheets/icon_prompt_2.md): 12 icons, 4 cols x 3 rows, on a grey paper background.

tools/sheets/icons2.png -> public/assets/hud/<name>.webp (transparent, 96 px box, bottom-centred)
Background = flood fill from the cell edges over pixels close to the cell's own grey (the grey inside an icon,
like the newspaper, is walled in by its outline so it stays). Soft glows (campfire, candle) are greyish-yellow: dropped too.
Run: python3 tools/add_icons2.py
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'tools/sheets/icons2.png', ROOT / 'public/assets/hud'
NAMES = [['gift', 'work', 'home', 'voice'], ['tales', 'news', 'bus', 'krathong'], ['fold', 'unfold', 'x', 'where']]


def cut(cell, size=96):
    a = np.asarray(cell.convert('RGB')).astype(int)
    h, w, _ = a.shape
    edge = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bg = np.median(edge, axis=0)
    dist = np.sqrt(((a - bg) ** 2).sum(-1))
    mx, mn = a.max(-1), a.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1)
    lum = a.mean(-1)
    glow = (sat < 0.45) & (lum > bg.mean() - 10) & (a[..., 0] >= a[..., 2])   # pale yellow haze over the grey
    bgish = (dist < 38) | ((sat < 0.16) & (np.abs(lum - bg.mean()) < 45)) | glow
    lab, _ = ndimage.label(bgish)
    outer = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    keep = ~np.isin(lab, list(outer))
    keep = ndimage.binary_opening(keep, iterations=2)
    lab2, n = ndimage.label(keep)
    if not n: raise SystemExit('empty cell')
    sizes = ndimage.sum(keep, lab2, range(1, n + 1))
    keep = np.isin(lab2, [i + 1 for i, s in enumerate(sizes) if s >= max(400, sizes.max() * 0.02)])
    keep = ndimage.binary_fill_holes(keep)
    rgba = np.dstack([a, keep * 255]).astype(np.uint8)
    icon = Image.fromarray(rgba, 'RGBA'); icon = icon.crop(icon.getbbox())
    k = size / max(icon.size)
    icon = icon.resize((max(1, round(icon.width * k)), max(1, round(icon.height * k))), Image.LANCZOS)
    al = np.asarray(icon)[..., 3]; px = np.asarray(icon).copy(); px[..., 3] = np.where(al > 110, 255, 0); icon = Image.fromarray(px, 'RGBA')
    out = Image.new('RGBA', (size, size)); out.paste(icon, ((size - icon.width) // 2, (size - icon.height) // 2), icon)
    return out


def main():
    im = Image.open(SRC); W, H = im.size
    for r, row in enumerate(NAMES):
        for c, nm in enumerate(row):
            cell = im.crop((c * W // 4, r * H // 3, (c + 1) * W // 4, (r + 1) * H // 3))
            cut(cell).save(OUT / f'{nm}.webp', lossless=True)
            print('ok', nm)


if __name__ == '__main__':
    main()
