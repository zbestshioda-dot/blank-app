# clean AI pictures into real pixel art (style lock: .claude/skills/pixel-art/SKILL.md)
#   python3 tools/pixclean.py in.jpg out.png [--size 32] [--grid 4x2] [--colors 24 | --palette tools/palette.png]
#                             [--px 1] [--outline 3b2416] [--no-despeckle]
#   --grid: cut a sheet into cols x rows cells first, out.png -> out_0.png, out_1.png …
#   lib: from pixclean import clean; clean(Image.open(p), 32, palette='tools/palette.png')
import argparse, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

PALETTE = os.path.join(os.path.dirname(__file__), 'palette.png')
OUTLINE = (59, 36, 22)   # dark brown

def grid(im, cols, rows):
    w, h = im.width // cols, im.height // rows
    return [im.crop((c * w, r * h, (c + 1) * w, (r + 1) * h)) for r in range(rows) for c in range(cols)]

def unbg(im, tol=40):
    "transparent bg, flood-filled from the edges only (beige inside the item stays)"
    a = np.asarray(im.convert('RGB')).astype(int)
    bg = np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]), axis=0)
    lab, _ = ndi.label(np.abs(a - bg).sum(2) < tol)
    out = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    return Image.fromarray(np.dstack([a, np.where(np.isin(lab, out[out > 0]), 0, 255)]).astype(np.uint8), 'RGBA')

def fit(im, size, pad=1):
    "trim to the object, scale to fit, center in a square"
    im = im.crop(im.getbbox())
    k = (size - 2 * pad) / max(im.size)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.BOX)
    sq = Image.new('RGBA', (size, size))
    sq.paste(im, ((size - im.width) // 2, (size - im.height) // 2))
    return sq

def pixelate(im, px):
    "lock texel size: 1 art pixel = px game pixels everywhere"
    if px <= 1: return im
    s = im.resize((max(1, im.width // px), max(1, im.height // px)), Image.BOX)
    return s.resize(im.size, Image.NEAREST)

def hard_alpha(im, cut=128):
    a = np.asarray(im).copy()
    a[..., 3] = np.where(a[..., 3] >= cut, 255, 0)
    return Image.fromarray(a, 'RGBA')

def quantize(im, colors=24, palette=None):
    "few colours, or snap to the master palette; no dithering; alpha untouched"
    al = im.getchannel('A'); rgb = im.convert('RGB')
    if palette:
        q = rgb.quantize(palette=Image.open(palette).convert('RGB').quantize(256), dither=Image.Dither.NONE)
    else:
        q = rgb.quantize(colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    q = q.convert('RGBA'); q.putalpha(al)
    return q

def despeckle(im, passes=1):
    "orphan pixels (no same colour in the 8 around) take the most common neighbour colour"
    a = np.asarray(im).copy()
    for _ in range(passes):
        k = (a[..., 0].astype(np.int64) << 24) | (a[..., 1].astype(np.int64) << 16) | (a[..., 2].astype(np.int64) << 8) | a[..., 3]
        p = np.pad(k, 1, constant_values=-1); H, W = k.shape
        nb = np.stack([p[1 + dy:1 + dy + H, 1 + dx:1 + dx + W] for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dy or dx])
        orphan = (a[..., 3] > 0) & ~(nb == k).any(0)
        for y, x in zip(*np.nonzero(orphan)):
            v = nb[:, y, x]; v = v[(v >= 0) & ((v & 255) > 0)]
            if len(v):
                u, c = np.unique(v, return_counts=True); m = int(u[c.argmax()])
                a[y, x] = [(m >> 24) & 255, (m >> 16) & 255, (m >> 8) & 255, m & 255]
    return Image.fromarray(a, 'RGBA')

def outline(im, color=OUTLINE, px=1):
    "1 art pixel of dark outline on the clear pixels touching the object"
    a = np.asarray(im).copy(); solid = a[..., 3] > 0
    if px > 1: solid = solid[::px, ::px]
    ring = ndi.binary_dilation(solid, np.ones((3, 3), bool)) & ~solid
    if px > 1: ring = np.kron(ring, np.ones((px, px), bool))[:a.shape[0], :a.shape[1]]
    a[ring] = [*color, 255]
    return Image.fromarray(a, 'RGBA')

def clean(im, size=32, colors=24, palette=None, px=1, line=OUTLINE, speck=True):
    im = pixelate(hard_alpha(fit(unbg(im), size)), px)
    im = quantize(im, colors, palette)
    if speck:   # on the art grid, so one "pixel" = one px block
        im = despeckle(im.resize((size // px, size // px), Image.NEAREST)).resize((size, size), Image.NEAREST)
    return outline(im, line, px) if line else im

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('out')
    ap.add_argument('--size', type=int, default=32); ap.add_argument('--grid')
    ap.add_argument('--colors', type=int, default=24); ap.add_argument('--palette')
    ap.add_argument('--px', type=int, default=1); ap.add_argument('--outline', default='3b2416')
    ap.add_argument('--no-despeckle', action='store_true')
    o = ap.parse_args()
    line = None if o.outline == 'none' else tuple(int(o.outline[i:i + 2], 16) for i in (0, 2, 4))
    src = Image.open(o.src); cells = grid(src, *map(int, o.grid.split('x'))) if o.grid else [src]
    base, ext = os.path.splitext(o.out)
    for i, c in enumerate(cells):
        f = o.out if len(cells) == 1 else f'{base}_{i}{ext}'
        clean(c, o.size, o.colors, o.palette, o.px, line, not o.no_despeckle).save(f); print('ok', f)
