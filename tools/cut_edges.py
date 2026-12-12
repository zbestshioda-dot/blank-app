"""Natural edge pieces from the painted ground sheet (tools/sheets/ground_cozy.jpg) -> public/assets/edges.webp (+ rects in EDGE_PCS, game.js).
  fringe : lawn ending in a ragged grass + dirt rim (drawn on a path / sand tile, along the side that touches a lawn)
  bank   : grassy bank with a little earth cliff (drawn on a water tile, along the side that touches a lawn)
  corner : the rounded lawn corner (drawn in the corner of a path tile whose diagonal neighbour is lawn)
All three are drawn "top side"; the game turns them for the other sides.   python3 tools/cut_edges.py"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__)); from defringe import clean
R = os.path.join(os.path.dirname(__file__), '..')
G = Image.open(os.path.join(R, 'tools/sheets/ground_cozy.jpg')).convert('RGB')
CX = [74 + round(i * 161.2) for i in range(10)]; BY = [78, 450, 822, 1195, 1567, 1940]; W, H = 150, 152
bg = np.asarray(G).astype(int)[8, 8]
def cut(c, r, band, box):
    x0, y0 = CX[c] + 2, BY[band] + (165 if r else 0) + 2; c = G.crop((x0, y0, x0 + W, y0 + H)).crop(box)
    return np.asarray(c.convert('RGBA')).copy()
def fade_top(d, rows):   # the top rows melt into the lawn tile above
    a = d[..., 3].astype(float); a[:rows] *= np.linspace(0, 1, rows)[:, None]; d[..., 3] = a.astype(np.uint8); return d
def cream_out(d):
    c = Image.fromarray(d); w, h = c.size; key = (255, 0, 255, 255)
    for p in [(w // 2, h - 1), (0, h - 1), (w - 1, h - 1), (w // 4, h - 1), (3 * w // 4, h - 1)]:
        if c.getpixel(p)[:3] != key[:3]: ImageDraw.floodfill(c, p, key, thresh=46)
    d = np.asarray(c).copy(); d[(d[..., :3] == (255, 0, 255)).all(2)] = 0; return clean(d, bg, hole=30)
# fringe: middle of the frame's top edge, from solid lawn down through the rim
f = cream_out(cut(8, 0, 0, (0, 20, W, 108)))
def match_lawn(d):   # the lawn part takes the lawn tile's colour and contrast, so no light band where the two meet (12 Dec)
    J = __import__('json').load(open(os.path.join(R, 'public/assets/atlas.json'))); x, y, w, h = J['sprites']['g_grass'][:4]
    t = np.asarray(Image.open(os.path.join(R, 'public/assets/atlas.webp')).convert('RGB')).astype(float)[y:y + h, x:x + w].reshape(-1, 3)
    rgb = d[..., :3].astype(float); green = np.clip((rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2]) + 5) / 25, 0, 1) * (d[..., 3] > 0)
    sel = green > .5; fm, fs = rgb[sel].mean(0), rgb[sel].std(0); tm, tsd = t.mean(0), t.std(0)
    new = (rgb - fm) * (tsd / fs) + tm; d[..., :3] = np.clip(rgb + (new - rgb) * green[..., None], 0, 255).astype(np.uint8); return d
f = match_lawn(f); f = fade_top(f, 3)   # (a long fade let the path show through above the grass: 12 Dec)
# bank: top of the pond's grassy edge, water keyed out (blue-ish pixels)
b = cut(8, 0, 5, (0, 0, W, 84)); rgb = b[..., :3].astype(int)
wat = (rgb[..., 2] > rgb[..., 0] + 8) & (rgb[..., 2] > rgb[..., 1] - 25) & (rgb.sum(2) > 120)
from scipy import ndimage
lab, n = ndimage.label(wat); bot = set(lab[-1][lab[-1] > 0]) | set(lab[-2][lab[-2] > 0])   # only water joined to the bottom edge
b[np.isin(lab, list(bot))] = 0; b = clean(b, bg, hole=0); b = fade_top(b, 22)
# corner: the frame's top-left corner, the lawn wrapping round the hole
k = match_lawn(cream_out(cut(7, 0, 0, (30, 30, W, H))))
out = Image.new("RGBA", (W, 400))
y = 0; rects = {}
for name, d in [('fringe', f), ('bank', b), ('corner', k)]:
    im = Image.fromarray(d); out.paste(im, (0, y)); rects[name] = [0, y, im.width, im.height]; y += im.height + 2
out = out.crop((0, 0, W, y)); out.save(os.path.join(R, 'public/assets/edges.webp'), 'WEBP', quality=92, method=6)
print('edges.webp', out.size, rects)
