#!/usr/bin/env python3
"""⛵ The hooded man's boat while it is being mended (public/boatview.js): d_boat0 (wrecked), d_boat1 (hull whole), d_boat2 (roof on, an empty hook); the finished boat = d_ferry0.
Cut from Codex's sheet tools/sheets/new/sv_hoodboat.png (2 Jan, 3 cells, clear ground) to the size and mooring of d_ferry0, and once more with snow for winter. Also takes the purple left of an old pink ground off the d_ferry pictures."""
import glob
import numpy as np
from PIL import Image, ImageFilter
from sea_art import snow
B, SW, SH = 'public/assets/bld/', 'public/assets/season/w/', 'tools/sheets/new/sv_hoodboat.png'
W, H, MID = 624, 410, 300   # the canvas of d_ferry0 and its stem post: every stage is moored in the same place
CUT = [(60, 520, 278), (540, 1000, 768), (1010, 1500, 1246)]   # each boat's columns on the sheet, and its stem post
KX, KY = .69, 409 / 618   # its hull as wide and as high as the finished one's


def stage(s, x0, x1, mid):
    c = s.crop((x0, 0, x1, s.height)); b = c.getbbox(); c = c.crop(b); c = c.resize((round(c.width * KX), round(c.height * KY)), Image.LANCZOS)
    a = np.array(c); a[..., 3] = np.where(a[..., 3] > 110, 255, 0); o = Image.new('RGBA', (W, H)); o.alpha_composite(Image.fromarray(a), (round(MID - (mid - x0 - b[0]) * KX), H - c.height)); return o


def winter(im):   # snow on top, with the same dark line round it as the rest
    a = np.array(snow(im, 20)); inn = np.array(Image.fromarray(np.where(a[..., 3] > 128, 255, 0).astype('uint8')).filter(ImageFilter.MinFilter(5))) > 0; a[(a[..., 3] > 128) & ~inn & (a[..., 2] > 200), :3] = (43, 22, 16); return Image.fromarray(a)


def main():
    s = Image.open(SH).convert('RGBA'); a = np.array(s); a[a[..., 3] < 60] = 0; s = Image.fromarray(a)
    for i, c in enumerate(CUT):
        im = stage(s, *c); im.save(f'{B}d_boat{i}.webp', quality=90, method=6); winter(im).save(f'{SW}d_boat{i}.webp', quality=90, method=6)
    for p in glob.glob(B + 'd_ferry?.webp') + glob.glob(SW + 'd_ferry?.webp'):
        a = np.array(Image.open(p).convert('RGBA')); r, g, b = (a[..., k].astype(int) for k in range(3)); bad = (a[..., 3] > 0) & (r - g > 22) & (b - g > 22)
        if bad.sum() > 200: a[bad, :3] = (43, 22, 16); Image.fromarray(a).save(p, quality=92, method=6); print(p, bad.sum())


if __name__ == '__main__': main()
