"""Ground textures only (no plants) from tools/sheets/ground_cozy.jpg (cells: tools/ground_sheet.py) -> assets/atlas.webp.
One painted cell -> a 96px (2x2 tile) texture, made to wrap without a seam (edges blended with a half-shifted copy).
    python3 tools/add_ground.py && python3 tools/cut_edges.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py
    then bump AV in game.js and run node tools/bake_curves.js"""
import json, os, sys
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(__file__), '..'); A = os.path.join(R, 'public', 'assets')
sys.path.insert(0, os.path.dirname(__file__)); from ground_sheet import cell
J = json.load(open(os.path.join(A, 'atlas.json'))); im = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
def wrap(t):
    a = np.asarray(t).astype(float); b = np.roll(np.roll(a, 48, 0), 48, 1)
    r = np.minimum(np.arange(96), 95 - np.arange(96)) / 47.5; m = np.clip(np.minimum.outer(r, r) * 1.6, 0, 1)[..., None]
    return Image.fromarray((a * m + b * (1 - m)).astype('uint8')).convert('RGBA')
# name: (band, column, row) on the sheet
TEX = {'g_grass': (0, 0, 0), 'g_grass3': (0, 6, 0), 'g_grass_dots': (0, 1, 0), 'g_grass_flowers': (0, 5, 0),
       'g_cobble': (2, 0, 0), 'g_terracotta': (2, 2, 0), 'g_sidewalk': (2, 3, 0), 'g_planks': (3, 0, 0), 'g_water': (5, 0, 0),
       'g_dirt': (1, 1, 0), 'g_cliff': (4, 1, 0), 'g_sand': (1, 4, 0), 'g_asphalt': (2, 9, 0)}
for k, (b, c, r) in TEX.items():
    t = cell(b, c, r)
    if k == 'g_asphalt': t = Image.eval(t, lambda v: int(v * .78))   # darker than pavements so the road reads
    x, y, w, h = J['sprites'][k]; im.paste(wrap(t).resize((w, h), Image.LANCZOS), (x, y))
im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=80, alpha_quality=80, method=6)
print('ground', len(TEX), 'textures ->', im.size)
