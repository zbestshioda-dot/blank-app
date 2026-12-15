"""Hand-painted ground + trees, 2nd set (user sheets 12 Dec, replaces add_ground_cozy.py / add_trees_cozy.py pictures) -> assets/atlas.webp.
  tools/sheets/ground_cozy.jpg : 6 bands (grass, dirt, stone, wood, cliffs, water) of 10 x 2 cells on cream
  tools/sheets/trees_cozy2.jpg : 16 plants on cream (oak, pine, yellow, birch, orange, windswept, sapling, bush, flower bush,
                                 berry bush, hedge, fern, grass tuft, stump, log, sprouts)
Ground: one painted cell -> a 96px (2x2 tile) texture, made to wrap without a seam (edges blended with a half-shifted copy).
Plants: cream flood-filled away, trimmed, fitted bottom-centred into the old sprite's box.
    python3 tools/add_ground_cozy2.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump AV in game.js)
"""
import json, os
import numpy as np
from PIL import Image, ImageDraw
R = os.path.join(os.path.dirname(__file__), '..'); A = os.path.join(R, 'public', 'assets')
J = json.load(open(os.path.join(A, 'atlas.json'))); im = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')

# ---- ground -------------------------------------------------------------------------------------------
import sys; sys.path.insert(0, os.path.dirname(__file__)); from ground_sheet import cell   # 4th sheet (15 Dec, warm pastel painted); older ones in git history
def wrap(t):   # seamless at a 96px period: edges come from the half-shifted copy, the middle stays the painting
    a = np.asarray(t).astype(float); b = np.roll(np.roll(a, 48, 0), 48, 1)
    r = np.minimum(np.arange(96), 95 - np.arange(96)) / 47.5; m = np.clip(np.minimum.outer(r, r) * 1.6, 0, 1)[..., None]
    return Image.fromarray((a * m + b * (1 - m)).astype('uint8')).convert('RGBA')
TEX = {'g_grass': (0, 0, 0), 'g_grass3': (0, 5, 0), 'g_grass_dots': (0, 1, 0), 'g_grass_flowers': (0, 2, 1),
       'g_cobble': (2, 0, 0), 'g_terracotta': (2, 3, 0), 'g_sidewalk': (2, 2, 0), 'g_planks': (3, 0, 0), 'g_water': (5, 0, 0), 'g_dirt': (1, 2, 1), 'g_cliff': (4, 1, 0), 'g_sand': (1, 7, 0),
       'g_asphalt': (2, 1, 1)}   # road: the sheet has no asphalt, so soft grey flagstones (darkened below)
if 'g_water' not in J['sprites']:   # new: a strip under the atlas
    H = im.height; big = Image.new('RGBA', (im.width, H + 98)); big.paste(im, (0, 0)); im = big; J['sprites']['g_water'] = [0, H + 1, 96, 96]
if 'g_dirt' not in J['sprites']: J['sprites']['g_dirt'] = [98, J['sprites']['g_water'][1], 96, 96]   # 🟫 park paths + the ranch's pig yard, next to water in the strip
if 'g_cliff' not in J['sprites']: J['sprites']['g_cliff'] = [196, J['sprites']['g_water'][1], 96, 96]   # 🪨 past the map's edge
for k, (b, c, r) in TEX.items():
    t = cell(b, c, r)
    if k == 'g_asphalt': t = Image.eval(t, lambda v: int(v * .74))   # darker than pavements so the road reads
    x, y, w, h = J['sprites'][k]; im.paste(wrap(t).resize((w, h), Image.LANCZOS), (x, y))

# ---- plants -------------------------------------------------------------------------------------------
T = Image.open(os.path.join(R, 'tools', 'sheets', 'trees_cozy2.jpg')).convert('RGB')
a = np.asarray(T).astype(int); bg = a[4, 4]; fg = np.abs(a - bg).sum(2) > 45
def boxes():   # plants = blobs of non-cream pixels, read row by row
    from scipy import ndimage
    lab, n = ndimage.label(ndimage.binary_dilation(fg, iterations=6)); out = []
    for s in ndimage.find_objects(lab):
        if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 6000: out.append((s[1].start, s[0].start, s[1].stop, s[0].stop))
    rows = []
    for bx in sorted(out, key=lambda b: (b[1] + b[3]) / 2):
        if rows and abs((rows[-1][0][1] + rows[-1][0][3]) / 2 - (bx[1] + bx[3]) / 2) < 140: rows[-1].append(bx)
        else: rows.append([bx])
    return [b for r in rows for b in sorted(r)]
B = boxes(); print(len(B), 'plants found')
def piece(i):
    x0, y0, x1, y1 = B[i]; c = T.crop((x0 - 4, y0 - 4, x1 + 4, y1 + 4)).convert('RGBA'); w, h = c.size; key = (255, 0, 255, 255)
    for p in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
        if c.getpixel(p) != key: ImageDraw.floodfill(c, p, key, thresh=40)
    d = np.asarray(c).copy(); d[(d[..., :3] == (255, 0, 255)).all(2)] = 0
    import sys; sys.path.insert(0, os.path.dirname(__file__)); from defringe import clean
    d = clean(d, bg)   # cream holes, light rim, specks
    c = Image.fromarray(d)
    return c.crop(c.getbbox())
# 0 oak 1 pine 2 yellow 3 birch 4 orange 5 windswept 6 sapling 7 bush 8 flower bush 9 berry bush 10 hedge 11 fern 12 grass 13 stump 14 log 15 sprouts
USE = {'tree': 0, 'tree_oak': 0, 'x_tree': 0, 'tree_twin': 3, 'tree2': 4, 'tree3': 5, 'tree4': 2, 'pine': 1, 'pine2': 1,   # tree_cone shares palm_small's box, hedge_flower shares hedge's: left alone
       'bush': 7, 'bush2': 8, 'hedge': 10, 'x_fern': 11, 'xl_fern': 11, 'o_grass': 12, 'stump': 13}
cache = {}
for name, k in USE.items():
    if name not in J['sprites']: continue
    p = cache.setdefault(k, piece(k)); x, y, w, h = J['sprites'][name]
    s = min(w / p.width, h / p.height); q = p.resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS)
    im.paste((0, 0, 0, 0), (x, y, x + w, y + h)); im.paste(q, (x + (w - q.width) // 2, y + h - q.height), q)
im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=80, alpha_quality=80, method=6)   # q80 like build_atlas.py (15 Dec)
J['size'] = [im.width, im.height]; json.dump(J, open(os.path.join(A, 'atlas.json'), 'w'), separators=(',', ':'))
print('atlas', im.size)
