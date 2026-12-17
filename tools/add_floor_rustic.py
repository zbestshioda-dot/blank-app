"""🏠 room floors (tools/sheets/floor_rustic.jpg, 6x4 seamless squares on #b9375a) -> fl_* textures in public/assets/atlas.webp
Run: python3 tools/add_floor_rustic.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py (then bump AV in game.js)"""
import json, os
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = os.path.join(R, 'public', 'assets')
ORDER = ['fl_wood', 'fl_oak', 'fl_walnut', 'fl_teak', 'fl_herring', 'fl_tatami', 'fl_marble', 'fl_mhmarble', 'fl_white', 'fl_beige', 'fl_diamond', 'fl_slate',
         'fl_checker', 'fl_bluecheck', 'fl_pinkcheck', 'fl_mint', 'fl_yellow', 'fl_terracotta', 'fl_stone', 'fl_concrete', 'fl_carpet_blue', 'fl_gym', 'fl_casino', 'fl_neon']
g = np.asarray(Image.open(os.path.join(R, 'tools', 'sheets', 'floor_rustic.jpg')).convert('RGB')).astype(int)
bg = np.median(g[:4].reshape(-1, 3), 0); m = np.abs(g - bg).sum(2) > 70
def runs(v):
    idx = np.where(v > .5)[0]; out = []; s = p = idx[0]
    for c in idx[1:]:
        if c != p + 1: out.append((s, p)); s = c
        p = c
    return out + [(s, p)]
cols = [r for r in runs(m.mean(0)) if r[1] - r[0] > 50]; rows = [r for r in runs(m.mean(1)) if r[1] - r[0] > 50]
assert len(cols) == 6 and len(rows) == 4, (cols, rows)
J = json.load(open(os.path.join(A, 'atlas.json')))['sprites']; im = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
for i, n in enumerate(ORDER):
    (y0, y1), (x0, x1) = rows[i // 6], cols[i % 6]; k = 3   # trim the soft rim
    t = Image.fromarray(g[y0 + k:y1 - k + 1, x0 + k:x1 - k + 1].astype(np.uint8)).convert('RGBA')
    x, y, w, h = J[n][:4]; im.paste(t.resize((w, h), Image.LANCZOS), (x, y))
im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=80, method=6); print('floors', len(ORDER))
