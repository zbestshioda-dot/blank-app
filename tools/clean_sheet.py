#!/usr/bin/env python3
"""Clean a 6x3 sprite sheet (AI picture on a magenta #C51658 background).

  - removes the magenta background (colour distance <= --tol), with a soft band up to --tol+--soft
  - de-spill: takes the magenta tint out of edge pixels and pink-tinted dark outlines
  - hard alpha: every pixel ends fully on or fully off (--alpha cut)
  - optional: shrinks each of the 18 cells (nearest neighbour) to --cell WxH, centred
    left-right, feet on the same line in every cell (--base pixels from the bottom)
  - preview: before/after on light green, dark grass and a bright background

Always writes into a NEW folder (--out); the original file is never touched.

  python3 tools/clean_sheet.py sheet.png --out cleaned/
  python3 tools/clean_sheet.py sheet.jpg --out cleaned/ --tol 90 --soft 50 --alpha 128
  python3 tools/clean_sheet.py sheet.jpg --out cleaned/ --cell 64x64 --base 2
  python3 tools/clean_sheet.py a.jpg b.jpg --out cleaned/ --cols 6 --rows 3 --cell 48x48 --no-preview
"""
import argparse, os, sys
import numpy as np
from PIL import Image

BG = np.array([0xC5, 0x16, 0x58], float)


def remove_bg(rgb, tol, soft):
    """alpha 0 near BG, 1 far from it; soft ramp between tol and tol+soft"""
    d = np.sqrt(((rgb - BG) ** 2).sum(-1))
    return np.clip((d - tol) / max(soft, 1e-6), 0, 1)


def despill(rgb, a):
    """unmix the magenta from part-covered pixels, then pull pink tint out of the rest"""
    out = rgb.copy()
    part = (a > 0) & (a < 1)
    aa = np.maximum(a[part], .15)[:, None]
    out[part] = np.clip((rgb[part] - BG * (1 - aa)) / aa, 0, 255)
    r, g, b = out[..., 0], out[..., 1], out[..., 2]
    spill = np.minimum(r, b) - g          # magenta = red and blue both above green
    near = a < 1
    # dilate the 'near the background' zone by 2px so the outline ring is checked too
    for _ in range(2):
        n = near.copy()
        n[1:] |= near[:-1]; n[:-1] |= near[1:]; n[:, 1:] |= near[:, :-1]; n[:, :-1] |= near[:, 1:]
        near = n
    fix = near & (spill > 8)
    k = np.where(fix, (spill - 8), 0)
    out[..., 0] -= k * .6
    out[..., 2] -= k * .8
    return np.clip(out, 0, 255)


def clean(img, tol, soft, cut):
    rgb = np.array(img.convert('RGB'), float)
    a = remove_bg(rgb, tol, soft)
    rgb = despill(rgb, a)
    alpha = np.where(a * 255 >= cut, 255, 0).astype(np.uint8)
    rgb[alpha == 0] = 0
    return Image.fromarray(np.dstack([rgb.astype(np.uint8), alpha]), 'RGBA')


def fit_cells(sheet, cols, rows, cw, ch, base):
    """each cell's figure: crop to its pixels, shrink (nearest) by ONE scale shared by all cells,
    centre left-right, feet `base` px above the cell's bottom"""
    W, H = sheet.size
    sw, sh = W // cols, H // rows
    cells, boxes = [], []
    for r in range(rows):
        for c in range(cols):
            cell = sheet.crop((c * sw, r * sh, (c + 1) * sw, (r + 1) * sh))
            cells.append(cell); boxes.append(cell.getchannel('A').getbbox())
    used = [b for b in boxes if b]
    if not used:
        sys.exit('every cell is empty after cleaning: try a smaller --tol')
    mw = max(b[2] - b[0] for b in used); mh = max(b[3] - b[1] for b in used)
    k = min((cw - 2) / mw, (ch - base - 1) / mh, 1.0)   # one scale: the tallest figure fills the cell
    out = Image.new('RGBA', (cw * cols, ch * rows), (0, 0, 0, 0))
    for i, (cell, b) in enumerate(zip(cells, boxes)):
        if not b:
            continue
        fig = cell.crop(b)
        nw, nh = max(1, round(fig.width * k)), max(1, round(fig.height * k))
        fig = fig.resize((nw, nh), Image.NEAREST)
        r, c = divmod(i, cols)
        x = c * cw + (cw - nw) // 2
        y = r * ch + ch - base - nh
        out.alpha_composite(fig, (x, max(r * ch, y)))
    return out, k


def preview(before, after, path):
    """before | after, each on light green, dark grass and bright; scaled up so small cells are visible"""
    bgs = [(186, 226, 160), (58, 92, 48), (250, 248, 240)]
    s = max(1, min(4, 480 // max(after.height, 1)))
    a = after.resize((after.width * s, after.height * s), Image.NEAREST)
    b = before.convert('RGBA').resize(a.size, Image.NEAREST)
    pad = 8
    out = Image.new('RGB', (a.width * 2 + pad * 3, (a.height + pad) * 3 + pad), (30, 30, 30))
    for j, col in enumerate(bgs):
        y = pad + j * (a.height + pad)
        for i, im in enumerate((b, a)):
            tile = Image.new('RGBA', a.size, col + (255,))
            tile.alpha_composite(im)
            out.paste(tile.convert('RGB'), (pad + i * (a.width + pad), y))
    out.save(path)


def main():
    ap = argparse.ArgumentParser(description='Clean 6x3 sprite sheets on a magenta #C51658 background.')
    ap.add_argument('src', nargs='+', help='sheet image(s): png / jpg / webp')
    ap.add_argument('--out', required=True, help='NEW folder for the results (must not be the source folder)')
    ap.add_argument('--tol', type=float, default=80, help='colour distance from #C51658 counted as background (default 80)')
    ap.add_argument('--soft', type=float, default=40, help='soft band above --tol for edge pixels (default 40)')
    ap.add_argument('--alpha', type=int, default=128, help='hard alpha cut 0-255 (default 128)')
    ap.add_argument('--cols', type=int, default=6); ap.add_argument('--rows', type=int, default=3)
    ap.add_argument('--cell', help='shrink each cell to WxH (nearest neighbour), e.g. 64x64')
    ap.add_argument('--base', type=int, default=2, help='feet line: pixels above the cell bottom (default 2)')
    ap.add_argument('--no-preview', action='store_true')
    o = ap.parse_args()

    out = os.path.abspath(o.out)
    for s in o.src:
        if os.path.dirname(os.path.abspath(s)) == out:
            sys.exit(f'--out is the folder of {s}: pick a new folder so the original is never overwritten')
    os.makedirs(out, exist_ok=True)
    for s in o.src:
        im = Image.open(s)
        cl = clean(im, o.tol, o.soft, o.alpha)
        name = os.path.splitext(os.path.basename(s))[0]
        msg = ''
        if o.cell:
            cw, ch = (int(v) for v in o.cell.lower().split('x'))
            cl, k = fit_cells(cl, o.cols, o.rows, cw, ch, o.base)
            msg = f' cells {cw}x{ch} scale {k:.3f}'
        dst = os.path.join(out, name + '.png')
        if os.path.exists(dst) and os.path.samefile(dst, s):
            sys.exit('refusing to overwrite the source')
        cl.save(dst)
        if not o.no_preview:
            preview(im if not o.cell else im.resize(cl.size, Image.NEAREST), cl, os.path.join(out, name + '_preview.png'))
        print(f'ok {s} -> {dst}{msg}')


if __name__ == '__main__':
    main()
