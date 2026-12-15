"""Edge pieces made from the pastel ground sheet (tools/sheets/ground_cozy.jpg, 15 Dec) -> public/assets/edges.webp (+ rects in EDGE_PCS, ground.js).
The sheet has no framed cells, so each piece is the sheet's lawn / cliff painting cut by a soft ragged mask:
  fringe : lawn ending in a ragged edge with a thin darker rim (drawn on a path / sand tile, along the side that touches a lawn)
  bank   : lawn then a strip of earthy cliff (drawn on a water tile, along the side that touches a lawn)
  corner : the rounded lawn corner, hole at the bottom-right (drawn in the corner of a path tile whose diagonal neighbour is lawn)
All three are drawn "top side"; the game turns them for the other sides.   python3 tools/cut_edges.py"""
import os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); from ground_sheet import cell
R = os.path.join(os.path.dirname(__file__), '..'); W = 150
def tex(band, c, r, w, h): return np.asarray(cell(band, c, r, 160).resize((w, h), Image.LANCZOS)).astype(float)
def wave(n, amp, seed):   # a ragged line: soft waves + small grass tufts
    g = np.random.default_rng(seed); x = np.arange(n)
    y = sum(g.uniform(.5, 1) * np.sin(x * g.uniform(.04, .08) * k + g.uniform(0, 6)) / k for k in (1, 2, 4))
    t = np.zeros(n); i = g.choice(n, n // 8, replace=False); t[i] = g.uniform(2, 5, len(i))
    return y * amp + np.convolve(t, [.3, .7, 1, .7, .3], 'same')
def alpha(d): return np.clip(d / 1.2 + .5, 0, 1)   # d > 0 = inside
def rim(rgb, d, w=3, dark=.74): k = np.clip(1 - d / w, 0, 1) * (d > -1); return rgb * (1 - k[..., None] * (1 - dark))
def rgba(rgb, a): return np.dstack([np.clip(rgb, 0, 255), a * 255]).astype(np.uint8)
def fade_top(d, n): a = d[..., 3].astype(float); a[:n] *= np.linspace(0, 1, n)[:, None]; d[..., 3] = a.astype(np.uint8); return d
H = 88; yy = np.arange(H)[:, None]; d = 62 + wave(W, 5, 1)[None, :] - yy
f = fade_top(rgba(rim(tex(0, 0, 0, W, H), d), alpha(d)), 3)
H = 84; yy = np.arange(H)[:, None]; top = 42 + wave(W, 3, 2)[None, :]; dl = top - yy; db = 76 + wave(W, 4, 3)[None, :] - yy
rgb = np.where((dl > 0)[..., None], rim(tex(0, 0, 0, W, H), dl, 2, .8), tex(4, 1, 0, W, H) * np.clip(.8 + (yy - top) / 120, .8, 1)[..., None])
b = fade_top(rgba(rim(rgb, db, 3, .68), alpha(db)), 22)
CW, CH = 120, 122; yy, xx = np.mgrid[0:CH, 0:CW].astype(float)
ang = np.arctan2(CH - yy, CW - xx); rr = 86 + np.interp(ang, np.linspace(0, np.pi / 2, 200), wave(200, 4, 4))
d = np.hypot(CW - xx, CH - yy) - rr; k = rgba(rim(tex(0, 0, 0, CW, CH), d), alpha(d))
out = Image.new("RGBA", (W, 400)); y = 0; rects = {}
for name, p in [('fringe', f), ('bank', b), ('corner', k)]:
    im = Image.fromarray(p); out.paste(im, (0, y)); rects[name] = [0, y, im.width, im.height]; y += im.height + 2
out = out.crop((0, 0, W, y)); out.save(os.path.join(R, 'public/assets/edges.webp'), 'WEBP', quality=88, method=6)
print('edges.webp', out.size, rects)
