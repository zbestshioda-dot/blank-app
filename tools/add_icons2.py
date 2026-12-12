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
SRC, OUT = ROOT / 'tools/sheets/icons2.png', ROOT / 'tools/art_src/hud_orig/hud'   # then python3 tools/desat_hud.py
NAMES = [['gift', 'work', 'home', 'voice'], ['tales', 'news', 'bus', 'krathong'], ['fold', 'unfold', 'x', 'where']]


HOLES = {'work': 140, 'voice': 'waves'}   # only these have paper caught inside (handle loop, between the waves); bus windows etc. are grey on purpose
RING = {'krathong': 62, 'voice': 44}   # extra: grey fringe a bit further from the paper colour (only where the icon has no cream/grey parts)


def cut(cell, size=96, ring=0, holes=0):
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
    if holes:   # paper showing through a closed gap (briefcase handle, between the speaker's sound waves): cut it out again
        papery = keep & (np.sqrt(((a - bg) ** 2).sum(-1)) < (holes if holes != 'waves' else 0)) & (sat < 0.25)
        if holes == 'waves':   # the speaker: the gaps between its sound waves are brownish shadowed paper, only on the right of the horn
            papery = keep & (np.arange(w)[None, :] > w * 0.722)   # thin waves do not survive a smooth edge: the clean horn alone says "sound"
        lh, nh = ndimage.label(papery)
        if nh: sz = ndimage.sum(papery, lh, range(1, nh + 1)); keep &= ~np.isin(lh, [i + 1 for i, v in enumerate(sz) if v >= 60])
    # 1) peel the grey halo from the outside, layer by layer: grey-ish, low local contrast, not the dark outline (it stops there)
    lumf = lum.astype(float)
    sd = np.sqrt(np.maximum(ndimage.uniform_filter(lumf ** 2, 5) - ndimage.uniform_filter(lumf, 5) ** 2, 0))
    grey = ((sd < 18) & (lum > 90) & (lum < 205) & (sat < 0.3)) | ((sat < 0.17) & (np.abs(lum - bg.mean()) < 38)) | ((np.sqrt(((a - bg) ** 2).sum(-1)) < ring) & (lum > 90))   # 2nd part: grey specks between thin lines (speaker waves)
    for _ in range(300):
        rim = keep & ~ndimage.binary_erosion(keep, np.ones((3, 3)))
        eat = rim & grey
        if not eat.any(): break
        keep &= ~eat
    # 2) the pale warm glow (campfire, candle) round the icon is dropped
    warm = (a[..., 0] > a[..., 2] + 30) & (lum > 140) & (sd < 18) & (sat < 0.66) & (lum < 205)   # the flame itself (saturated / very bright) stays solid
    glow = np.zeros_like(keep)
    for _ in range(300):
        rim = keep & ~glow & ~ndimage.binary_erosion(keep & ~glow, np.ones((3, 3)))
        g = rim & warm
        if not g.any(): break
        glow |= g
    dist = np.sqrt(((a - bg) ** 2).sum(-1))
    af = np.clip((dist - 20) / 120, 0, 1)
    soft = np.zeros_like(af)   # pixel-art icons stay crisp: the haze goes (a see-through glow reads as grey fog on the dark HUD)
    a = np.where(glow[..., None], np.array([255, 214, 120]), a)   # the glow is one warm colour; how strong = its alpha
    hard = keep & ~glow
    lab3, n3 = ndimage.label(hard)
    if n3 > 1:
        sz = ndimage.sum(hard, lab3, range(1, n3 + 1)); hard = np.isin(lab3, [i + 1 for i, v in enumerate(sz) if v >= sz.max() * 0.01])
    box = Image.fromarray(((hard | (soft > 40)) * 255).astype(np.uint8)).getbbox()
    def fit(img, m):
        img = img.crop(box); k = size / max(img.size)
        return img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), m)
    # smooth edge: round off the jagged mask, pull it 2 px inside (drops the half-grey rim), then a soft 1-px anti-aliased fade
    m = ndimage.gaussian_filter(hard.astype(float), 2.0) > 0.5
    m = ndimage.binary_erosion(m, iterations=2)
    full = (np.clip(ndimage.gaussian_filter(m.astype(float), 1.2) * 1.6 - 0.3, 0, 1) * 255).astype(np.uint8)
    icon = fit(Image.fromarray(np.dstack([a.astype(np.uint8), full]), 'RGBA').convert('RGBa'), Image.LANCZOS).convert('RGBA')   # premultiplied: no grey seeps in from the removed paper
    out = Image.new('RGBA', (size, size)); out.paste(icon, ((size - icon.width) // 2, (size - icon.height) // 2), icon)
    return out


def main():
    im = Image.open(SRC); W, H = im.size
    for r, row in enumerate(NAMES):
        for c, nm in enumerate(row):
            cell = im.crop((c * W // 4, r * H // 3, (c + 1) * W // 4, (r + 1) * H // 3))
            cut(cell, ring=RING.get(nm, 0), holes=HOLES.get(nm, 0)).save(OUT / f'{nm}.webp', lossless=True)
            print('ok', nm)


if __name__ == '__main__':
    main()
