"""Edge pieces from the painted edge sheet (tools/sheets/ground_edges.jpg, 1774x887, 8 x 4 tiles, 16 Dec) -> public/assets/edges.webp
(+ rects in EDGE_PCS, ground.js). Left half = grass/dirt edges, right half = grass/water edges.
  fringe : tile (0,0) grass on top, dirt keyed out  (drawn on a path / sand tile, along the side that touches a lawn)
  bank   : tile (0,4) grass + stones on top, water keyed out  (drawn on a water tile, along the side that touches a lawn)
  corner : tile (1,0) lawn round a hole at the bottom-right, dirt keyed out  (corner of a path tile whose diagonal neighbour is lawn)
All three are "top side"; the game turns them for the other sides.   python3 tools/cut_edges.py"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage
R = os.path.join(os.path.dirname(__file__), '..')
S = Image.open(os.path.join(R, 'tools/sheets/ground_edges.jpg')).convert('RGB'); C = S.width / 8
def tile(r, c, inset=3): x, y = round(c * C) + inset, round(r * C) + inset; s = round(C) - 2 * inset; return np.asarray(S.crop((x, y, x + s, y + s))).astype(int)
def keep(a, kind):   # True = lawn (or stones); dirt / water keyed out, then only the part joined to the top-left kept
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gone = (r - g > 35) if kind == 'dirt' else ((b - r > 22) & (g - r > 20))
    m = ndimage.binary_opening(~gone, iterations=1); m = ndimage.binary_fill_holes(m)
    lab, n = ndimage.label(m); m = lab == lab[2, 2]
    return ndimage.gaussian_filter(m.astype(float), .7)
def piece(r, c, kind, crop_bottom):
    a = tile(r, c); al = keep(a, kind); h = a.shape[0]
    rows = np.where(al.max(1) > .5)[0]; y1 = min(h, rows.max() + 3) if crop_bottom else h
    a, al = a[:y1], al[:y1]
    return Image.fromarray(np.dstack([a, al * 255]).astype(np.uint8))
def fade_top(im, n):
    d = np.asarray(im).copy(); d[:n, :, 3] = (d[:n, :, 3] * np.linspace(0, 1, n)[:, None]).astype(np.uint8); return Image.fromarray(d)
W = 150
f = piece(0, 0, 'dirt', True); f = fade_top(f.resize((W, round(W * f.height / f.width)), Image.LANCZOS), 3)
b = piece(0, 4, 'water', True); b = fade_top(b.resize((W, round(W * b.height / b.width)), Image.LANCZOS), 3)
k = piece(1, 0, 'dirt', False).resize((120, 120), Image.LANCZOS)
out = Image.new("RGBA", (W, 600)); y = 0; rects = {}
for name, im in [('fringe', f), ('bank', b), ('corner', k)]:
    out.paste(im, (0, y)); rects[name] = [0, y, im.width, im.height]; y += im.height + 2
out = out.crop((0, 0, W, y)); out.save(os.path.join(R, 'public/assets/edges.webp'), 'WEBP', quality=85, method=6)
print('edges.webp', out.size, rects)
