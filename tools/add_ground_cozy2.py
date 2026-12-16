"""Ground textures (user sheets 12 Dec, replaces add_ground_cozy.py / add_trees_cozy.py pictures) -> assets/atlas.webp.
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
import sys; sys.path.insert(0, os.path.dirname(__file__)); from ground_sheet import cell   # 5th sheet (16 Dec, 4x4 cartoon textures); older ones in git history
def wrap(t):   # seamless at a 96px period: edges come from the half-shifted copy, the middle stays the painting
    a = np.asarray(t).astype(float); b = np.roll(np.roll(a, 48, 0), 48, 1)
    r = np.minimum(np.arange(96), 95 - np.arange(96)) / 47.5; m = np.clip(np.minimum.outer(r, r) * 1.6, 0, 1)[..., None]
    return Image.fromarray((a * m + b * (1 - m)).astype('uint8')).convert('RGBA')
TEX = {'g_grass': (0, 0), 'g_grass3': (0, 1), 'g_grass_dots': (0, 0), 'g_grass_flowers': (0, 2),   # (row, col) on the 4x4 sheet (16 Dec)
       'g_cobble': (1, 2), 'g_terracotta': (1, 3), 'g_sidewalk': (2, 1), 'g_planks': (2, 0), 'g_water': (3, 0), 'g_dirt': (1, 0), 'g_cliff': (3, 1), 'g_sand': (2, 2),
       'g_asphalt': (2, 3)}   # road: grey gravel (darkened below)
if 'g_water' not in J['sprites']:   # new: a strip under the atlas
    H = im.height; big = Image.new('RGBA', (im.width, H + 98)); big.paste(im, (0, 0)); im = big; J['sprites']['g_water'] = [0, H + 1, 96, 96]
if 'g_dirt' not in J['sprites']: J['sprites']['g_dirt'] = [98, J['sprites']['g_water'][1], 96, 96]   # 🟫 park paths + the ranch's pig yard, next to water in the strip
if 'g_cliff' not in J['sprites']: J['sprites']['g_cliff'] = [196, J['sprites']['g_water'][1], 96, 96]   # 🪨 past the map's edge
for k, (r, c) in TEX.items():
    t = cell(r, c)
    if k == 'g_asphalt': t = Image.eval(t, lambda v: int(v * .8))   # darker than pavements so the road reads
    x, y, w, h = J['sprites'][k]; im.paste(wrap(t).resize((w, h), Image.LANCZOS), (x, y))

# plants: tools/add_plants.py (16 Dec sheet); the old trees_cozy2.jpg step is gone so this script never brings old trees back
im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=80, alpha_quality=80, method=6)   # q80 like build_atlas.py (15 Dec)
J['size'] = [im.width, im.height]; json.dump(J, open(os.path.join(A, 'atlas.json'), 'w'), separators=(',', ':'))
print('atlas', im.size)
