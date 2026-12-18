"""Trees + bushes for the wood HUD theme (user sheets 13 Dec) -> the old sprites' boxes in assets/atlas.webp (same atlas size: no extra load).
  tools/sheets/trees_hud_1.jpg : 4x3 trees   tools/sheets/trees_hud_2.jpg : 4x3 bushes / hedges / ferns  (prompt: tools/sheets/trees_prompt_hud.md)
Each cell: cream + the painted oval shadow are cut away (the game draws its own shadow), cleaned (defringe), fitted bottom-centred.
    python3 tools/add_trees_hud.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump AV in game.js)
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
R = os.path.join(os.path.dirname(__file__), '..'); A = os.path.join(R, 'public', 'assets')
sys.path.insert(0, os.path.dirname(__file__)); from defringe import clean
J = json.load(open(os.path.join(A, 'atlas.json'))); im = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
USE = {1: {(0, 0): ['tree', 'tree_oak', 'x_tree'], (0, 1): ['pine', 'pine2'], (0, 2): ['tree4'], (0, 3): ['tree_twin'],
           (1, 0): ['tree2'], (1, 1): ['tree3'], (1, 2): ['tree_pink'], (1, 3): ['tree_pink2'],
           (2, 0): ['tree_white'], (2, 1): ['tree_cone'], (2, 2): ['palm'], (2, 3): ['palm_small']},
       2: {(0, 0): ['bush'], (0, 1): ['bush2'], (0, 2): ['hedge'], (0, 3): ['hedge_flower'],
           (1, 0): ['o_topiary'], (1, 1): ['o_hedgering'], (1, 2): ['o_hedgecube'], (1, 3): ['o_pottree'],
           (2, 0): ['x_fern'], (2, 1): ['xl_fern'], (2, 2): ['x_ferns'], (2, 3): ['o_grass']}}
SOFT = {(1, 0, 3), (1, 2, 0), (2, 0, 1), (2, 0, 3)}   # light leaves / white petals: gentler cut, no cream-hole removal
RING = {(2, 1, 1)}   # the hedge ring: its middle is open ground too
def cut(a, bg, sh, soft=False, ring=False):
    # background = colours on the line cream -> shadow (the shadow and its soft edge), reached from the cell's border
    d = (a - bg).astype(float); v = (sh - bg).astype(float); t = np.clip((d @ v) / (v @ v), 0, 1.15)
    near = np.linalg.norm(d - t[..., None] * v, axis=2) < (12 if soft else 22)
    lab, n = ndimage.label(near); border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    if ring and n: sz = ndimage.sum(near, lab, range(1, n + 1)); border |= set((np.nonzero(sz > 2000)[0] + 1).tolist())
    out = np.isin(lab, list(border))
    if soft == 'fill': out = ~ndimage.binary_fill_holes(ndimage.binary_closing(~out, iterations=4))   # white petals touch the cream: close the crown
    rgba = np.dstack([a, np.where(out, 0, 255)]).astype(np.uint8)
    op = rgba[..., 3] > 0; lab, n = ndimage.label(ndimage.binary_dilation(op, iterations=3))
    if n: sz = ndimage.sum(op, lab, range(1, n + 1)); rgba[~np.isin(lab, [int(np.argmax(sz)) + 1]) & op] = 0   # the plant only
    rgba = clean(rgba, bg, rim=1, hole=0) if soft else clean(rgba, bg); c = Image.fromarray(rgba); return c.crop(c.getbbox())
ONLY = [int(x) for x in sys.argv[1:]]   # e.g. `python3 tools/add_trees_hud.py 1`: only sheet 1
for k, use in USE.items():
    if ONLY and k not in ONLY: continue
    S = Image.open(os.path.join(R, 'tools', 'sheets', f'trees_hud_{k}.jpg')).convert('RGB'); W, H = S.size; cw, ch = W / 4, H / 3
    a = np.asarray(S).astype(int); bg = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), 0)
    for (r, c), names in use.items():
        cell = a[int(r * ch):int((r + 1) * ch), int(c * cw):int((c + 1) * cw)]
        bot = cell[int(cell.shape[0] * .6):]; m = np.abs(bot - bg).sum(2); cand = bot[(m > 120) & (m < 230) & (np.abs(bot[..., 0] - bot[..., 2] - 55) < 25)]
        sh = np.median(cand, 0) if len(cand) > 50 else bg - [57, 65, 65]
        p = cut(cell, bg, sh, 'fill' if (k, r, c) == (1, 2, 0) else (k, r, c) in SOFT, (k, r, c) in RING)
        p.save(os.path.join(os.environ['TREE_DUMP'], f'tr_{k}_{r}{c}.png')) if os.environ.get('TREE_DUMP') else None
        for name in names:
            if name not in J['sprites']: print('no sprite', name); continue
            x, y, w, h = J['sprites'][name]
            s = min(w / p.width, h / p.height); q = p.resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS)
            im.paste((0, 0, 0, 0), (x, y, x + w, y + h)); im.paste(q, (x + (w - q.width) // 2, y + h - q.height), q)
im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=80, alpha_quality=80, method=6)   # q80 like the other atlas tools (15 Dec)
print('atlas', im.size)
