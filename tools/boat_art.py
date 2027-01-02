#!/usr/bin/env python3
"""⛵ The hooded man's boat while it is being mended (public/boatview.js): d_boat0 (wrecked), d_boat1 (hull whole), d_boat2 (roof on, no lantern yet); the finished boat = d_ferry0.
Made of d_ferry0 itself until Codex has drawn them (docs/design/sea_prompts.md, section 7): with tools/sheets/new/sv_hoodboat.png there (3 cells in a row) they are cut from it."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
B, SH = 'public/assets/bld/', 'tools/sheets/new/sv_hoodboat.png'
W, H, BX = 624, 410, (161, 0, 462, 410)   # the canvas of d_ferry0 and where the boat stands in it: the same mooring for all
INK = (43, 22, 16, 255)


def save(im, n):
    c = Image.new('RGBA', (W, H)); c.alpha_composite(im, (BX[0], H - im.height)); c.save(f'{B}d_boat{n}.webp', quality=90, method=6)


def rim(im, r=2):   # the dark line round what was cut
    a = im.getchannel('A').point(lambda v: 255 if v > 90 else 0); big = a.filter(ImageFilter.MaxFilter(r * 2 + 1)); o = Image.new('RGBA', im.size, INK); o.putalpha(big); o.alpha_composite(im); return o


def made():
    boat = Image.open(B + 'd_ferry0.webp').convert('RGBA').crop(BX); w, h = boat.size; mid = 137
    roof = boat.copy(); left = boat.crop((0, 0, 2 * mid - 228, h)).transpose(Image.FLIP_LEFT_RIGHT)   # without the lantern: its side = the other side turned over
    clear = Image.new('RGBA', (w - 228, h)); roof.paste(clear, (228, 0)); roof.alpha_composite(left, (228, 0)) if left.width + 228 <= w else roof.alpha_composite(left.crop((0, 0, w - 228, h)), (228, 0))
    hull = roof.copy(); m = Image.new('L', (w, h), 255); ImageDraw.Draw(m).polygon([(0, 0), (w, 0), (w, 186), (262, 186), (246, 168), (218, 152), (180, 142), (137, 136), (94, 142), (56, 152), (28, 168), (12, 186), (0, 186)], fill=0)
    a = np.minimum(np.array(hull)[..., 3], np.array(m)); hull.putalpha(Image.fromarray(a)); man = roof.crop((88, 126, 188, 200)); mk = Image.new('L', man.size, 0); ImageDraw.Draw(mk).polygon([(50, 6), (68, 14), (80, 38), (84, 74), (16, 74), (20, 38), (32, 14)], fill=255)
    hull.paste(man, (88, 126), Image.fromarray(np.minimum(np.array(mk), np.array(man)[..., 3]))); hull = rim(hull)
    bad = hull.copy(); d = ImageDraw.Draw(bad)
    for P in ([(48, 262), (82, 284), (98, 318), (74, 330), (52, 306), (38, 282)], [(172, 300), (206, 286), (226, 262), (232, 280), (214, 312), (186, 334)], [(104, 352), (126, 346), (130, 384), (112, 378)]):
        d.polygon(P, fill=(34, 20, 18, 255), outline=INK[:3]); d.line([P[0], P[2]], fill=(122, 72, 42, 255), width=6)
    d.line([(34, 250), (92, 236)], fill=INK, width=13); d.line([(34, 250), (92, 236)], fill=(186, 128, 76, 255), width=8); bad = bad.rotate(-7, Image.BICUBIC, expand=True).crop((0, 0, 330, 380)).resize((301, 347), Image.LANCZOS)
    a = np.array(bad); y = np.arange(a.shape[0])[:, None]; x = np.arange(a.shape[1])[None]; a[..., 3] = np.where(y > 318 + 4 * np.sin(x / 13), 0, a[..., 3]); bad = Image.fromarray(a)
    return bad, hull, roof


def main():
    if os.path.exists(SH):
        s = Image.open(SH).convert('RGBA'); cw = s.width // 3; L = [s.crop((i * cw, 0, i * cw + cw, s.height)) for i in range(3)]; L = [c.crop(c.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()) for c in L]; k = (BX[2] - BX[0]) / L[2].width; L = [c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS) for c in L]
    else: L = made()
    for i, im in enumerate(L): save(im, i)


if __name__ == '__main__': main()
