"""Trees, bushes and flowers from tools/sheets/plants.webp (4 x 4 on transparent, painted set 16 Dec; clean it first with
tools/defringe_yellow.py). Order: shade tree, mango, coconut palm, banana · pine, pink blossom, white blossom, cypress ·
bush, pink flower bush, white flower bush, trimmed hedge · lotus, hibiscus, fern, tall grass.
Shared boxes: palm_small = tree_cone (palm wins), hedge = hedge_flower (trimmed hedge wins).
    python3 tools/add_plants.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump AV)"""
import json, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); from sheet16 import apply, pieces, A
apply('plants.webp', {'tree': 0, 'tree_oak': 0, 'x_tree': 0, 'tx_tree': 0, 'xx_tree': 0, 'tree3': 0, 'tree_twin': 1, 'tree2': 1, 'palm': 2,
      'palm_small': 2, 'mh_palm': 2, 'tree4': 3, 'pine': 4, 'pine2': 4, 'tree_pink': 5, 'tree_pink2': 5, 'tree_white': 6,
      'bush': 8, 'tx_bush': 8, 'bush2': 9, 'hedge': 11, 'w_lotus': 12, 'w_lotus2': 12, 'x_flowers': 13,
      'x_fern': 14, 'xl_fern': 14, 'x_ferns': 14, 'tuft': 15})
J = json.load(open(os.path.join(A, 'atlas.json'))); im = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA'); p = pieces('plants.webp')[15]
x, y, w, h = J['sprites']['o_grass']; s = h / p.height; q = p.resize((max(1, round(p.width * s)), h), Image.LANCZOS)   # wide low strip: copies side by side
c = Image.new('RGBA', (w, h)); xx = 0
while xx < w: c.alpha_composite(q.crop((0, 0, min(q.width, w - xx), h)), (xx, 0)); xx += round(q.width * .7)
im.paste((0, 0, 0, 0), (x, y, x + w, y + h)); im.paste(c, (x, y)); im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=80, alpha_quality=80, method=6)
