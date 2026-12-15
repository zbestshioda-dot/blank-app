"""🖋️ Ink-comic dusk ground (user pictures 15 Dec) -> assets/atlas.webp, replacing the cozy ground textures.
  tools/sheets/ink_<grass|dirt|cobble|planks|water|sand>.jpg : one seamless painted square each (768 px)
A 256 px piece of each picture -> the 96 px (2x2 tile) texture, edges blended with a half-shifted copy so it wraps.
    python3 tools/add_ground_ink.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump AV in game.js)
"""
import json, os
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(__file__), '..'); A = os.path.join(R, 'public', 'assets')
J = json.load(open(os.path.join(A, 'atlas.json'))); im = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
CUT = 256
def piece(n, ox, oy): return Image.open(os.path.join(R, 'tools', 'sheets', f'ink_{n}.jpg')).convert('RGB').crop((ox, oy, ox + CUT, oy + CUT)).resize((96, 96), Image.LANCZOS)
def wrap(t):   # same seamless trick as add_ground_cozy2.py
    a = np.asarray(t).astype(float); b = np.roll(np.roll(a, 48, 0), 48, 1)
    r = np.minimum(np.arange(96), 95 - np.arange(96)) / 47.5; m = np.clip(np.minimum.outer(r, r) * 1.6, 0, 1)[..., None]
    return Image.fromarray((a * m + b * (1 - m)).astype('uint8')).convert('RGBA')
TEX = {'g_grass': ('grass', 0, 0), 'g_grass3': ('grass', 256, 256), 'g_grass_dots': ('grass', 512, 0), 'g_grass_flowers': ('grass', 0, 512),
       'g_dirt': ('dirt', 256, 256), 'g_cobble': ('cobble', 256, 256), 'g_planks': ('planks', 256, 256), 'g_water': ('water', 256, 256), 'g_sand': ('sand', 256, 256)}
for k, (n, ox, oy) in TEX.items():
    x, y, w, h = J['sprites'][k]; im.paste(wrap(piece(n, ox, oy)).resize((w, h), Image.LANCZOS), (x, y))
im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=80, method=6)
print('ink ground:', ', '.join(TEX))
