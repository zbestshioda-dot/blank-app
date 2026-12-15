"""🏘️ New town buildings, trees and props (user sheets 15 Dec, 2x2 cells on magenta #FF00FF) -> assets/atlas.webp.
  tools/sheets/ink_bld_a|b|c.jpg, ink_tree.jpg, ink_prop.jpg
Each cell: magenta keyed away (with its pink fringe), small specks dropped, trimmed, then fitted bottom-centred into the OLD
sprite's box, so every footprint, door and collision stays exactly where it was.
    python3 tools/add_ink_sprites.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump AV in game.js)
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage
R = os.path.join(os.path.dirname(__file__), '..'); A = os.path.join(R, 'public', 'assets')
J = json.load(open(os.path.join(A, 'atlas.json'))); im = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
# sheet: [cell 0 (top-left), 1 (top-right), 2 (bottom-left), 3 (bottom-right)] -> sprite names that get that picture
MAP = {'bld_a': [['b_market2'], ['b_cafe2'], ['b_flower2'], ['b_boutique']],
       'bld_b': [['b_bank2'], ['b_school2'], ['b_hospital2'], ['b_police2']],
       'bld_c': [[], ['b_library'], ['b_cinema'], ['b_fire2']],          # the inn picture has no building yet (prop cell 0, the lamp, is too wide for the thin lamp box)
       'tree': [['tree', 'tree2', 'tree_oak'], ['pine', 'pine2'], ['tree_pink', 'tree_pink2'], ['bush']],
       'prop': [[], ['bench'], ['fountain'], ['cartstall']]}
def cut(sheet, i):
    W, H = sheet.size; c, r = i % 2, i // 2
    a = np.asarray(sheet.crop((c * W // 2, r * H // 2, (c + 1) * W // 2, (r + 1) * H // 2)).convert('RGB')).astype(int)
    rr, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = (rr > 150) & (b > 150) & (g < 0.62 * np.minimum(rr, b)) & (np.abs(rr - b) < 90)
    fg = ~bg; lab, n = ndimage.label(fg); sz = ndimage.sum(fg, lab, range(1, n + 1))
    keep = np.isin(lab, 1 + np.nonzero(sz >= sz.max() * 0.01)[0])
    edge = keep & ~ndimage.binary_erosion(keep)   # the 1px rim: pull the magenta spill out of it
    al = np.where(keep, 255, 0).astype('uint8'); out = a.copy()
    spill = edge & (np.minimum(rr, b) - g > 40); out[spill] = (out[spill] * [.55, .75, .55]).astype(int); 
    ys, xs = np.nonzero(keep); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return Image.fromarray(np.dstack([out, al]).astype('uint8')[y0:y1, x0:x1], 'RGBA')
for sh, cells in MAP.items():
    S = Image.open(os.path.join(R, 'tools', 'sheets', f'ink_{sh}.jpg'))
    for i, names in enumerate(cells):
        if not names: continue
        p = cut(S, i)
        for k in names:
            x, y, w, h = J['sprites'][k]; f = min(w / p.width, h / p.height)
            q = p.resize((max(1, round(p.width * f)), max(1, round(p.height * f))), Image.LANCZOS)
            im.paste((0, 0, 0, 0), (x, y, x + w, y + h)); im.paste(q, (x + (w - q.width) // 2, y + h - q.height), q)
            print(k, (w, h), '<-', p.size)
im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=80, method=6)
