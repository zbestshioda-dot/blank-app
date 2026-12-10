"""Cozy trees / bushes (tools/sheets/trees_cozy.png, 4x3 sheet on beige) -> the tree/bush sprites in assets/atlas.webp.
Each piece: beige background flood-filled away from the cell edges, trimmed, scaled to fit the old sprite's box (bottom-centred, so the trunk stays where it stood).
    python3 tools/add_trees_cozy.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump AV in game.js)
"""
import json, os
from PIL import Image, ImageDraw
R = os.path.join(os.path.dirname(__file__), '..'); A = os.path.join(R, 'public', 'assets')
X = [(60, 412), (420, 762), (765, 1140), (1140, 1490)]; Y = [(10, 342), (342, 672), (672, 1000)]
# 0 oak 1 pine 2 cherry 3 white blossom / 4 orange 5 mango 6 palm 7 autumn / 8 bush 9 flower bush 10 hedge 11 potted tree
USE = {'tree': 0, 'tree_oak': 0, 'tree_twin': 0, 'tree2': 4, 'tree3': 5, 'tree4': 7, 'pine': 1, 'pine2': 1, 'tree_cone': 1,
       'tree_pink': 2, 'tree_pink2': 2, 'tree_white': 3, 'palm': 6, 'palm_small': 6, 'bush': 8, 'bush2': 9, 'hedge': 10, 'o_pottree': 11}
sh = Image.open(os.path.join(R, 'tools', 'sheets', 'trees_cozy.png')).convert('RGB')
def piece(k):
    j, i = divmod(k, 4); (x0, x1), (y0, y1) = X[i], Y[j]
    c = sh.crop((x0, y0, x1, y1)).convert('RGBA'); w, h = c.size
    key = (255, 0, 255, 255)
    for p in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
        if c.getpixel(p) != key: ImageDraw.floodfill(c, p, key, thresh=38)
    px = c.load()
    for yy in range(h):
        for xx in range(w):
            if px[xx, yy] == key: px[xx, yy] = (0, 0, 0, 0)
    return c.crop(c.getbbox())
J = json.load(open(os.path.join(A, 'atlas.json'))); im = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
cache = {}
for name, k in USE.items():
    p = cache.setdefault(k, piece(k)); x, y, w, h = J['sprites'][name]
    s = min(w / p.width, h / p.height); q = p.resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS)
    im.paste((0, 0, 0, 0), (x, y, x + w, y + h)); im.paste(q, (x + (w - q.width) // 2, y + h - q.height), q)
im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=92, method=6)
print('trees:', ', '.join(USE))
