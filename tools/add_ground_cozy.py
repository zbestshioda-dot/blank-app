"""Cozy ground tiles (tools/sheets/ground_cozy.png, 4x4 sheet) -> the g_* textures in assets/atlas.webp.
Each tile: crop inside its rough border, make it wrap seamlessly (edges blended with a half-shifted copy), 96x96 (= 2x2 map tiles).
    python3 tools/add_ground_cozy.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump AV in game.js)
"""
import json, os
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(__file__), '..'); A = os.path.join(R, 'public', 'assets')
X = [(24, 302), (332, 612), (643, 922), (952, 1232)]; Y = [(24, 305), (332, 613), (641, 922), (950, 1226)]; I = 12
# sheet order: 0 grass 1 flowers 2 clover 3 sand / 4 cobble 5 planks 6 sidewalk 7 bricks / 8 dirt 9 pond 10 moss 11 petals / 12 snow 13 mud 14 pebbles 15 lush grass
USE = {'g_grass': 0, 'g_grass_flowers': 1, 'g_grass_dots': 2, 'g_sand': 3, 'g_cobble': 4, 'g_planks': 5, 'g_sidewalk': 6, 'g_terracotta': 7, 'g_grass3': 15}
NEW = {'g_grass_flowers': (7950, 0)}   # used to share g_grass_dots' picture: give it its own spot
def seam(a):
    h, w, _ = a.shape; r = np.roll(np.roll(a, h // 2, 0), w // 2, 1)
    yy = np.abs(np.arange(h) - (h - 1) / 2) / (h / 2); xx = np.abs(np.arange(w) - (w - 1) / 2) / (w / 2)
    wg = np.clip((1 - np.maximum(yy[:, None], xx[None, :])) / .28, 0, 1)[..., None]
    return a * wg + r * (1 - wg)
sh = Image.open(os.path.join(R, 'tools', 'sheets', 'ground_cozy.png')).convert('RGB')
def tile(k):
    j, i = divmod(k, 4); (x0, x1), (y0, y1) = X[i], Y[j]
    c = np.asarray(sh.crop((x0 + I, y0 + I, x1 - I, y1 - I)).resize((192, 192), Image.LANCZOS)).astype(float)
    return Image.fromarray(seam(c).round().clip(0, 255).astype('uint8')).resize((96, 96), Image.LANCZOS).convert('RGBA')
J = json.load(open(os.path.join(A, 'atlas.json'))); im = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
for name, k in USE.items():
    if name in NEW: J['sprites'][name] = [*NEW[name], 96, 96]
    x, y, w, h = J['sprites'][name]; im.paste(tile(k).resize((w, h), Image.LANCZOS), (x, y))
im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=92, method=6)
json.dump(J, open(os.path.join(A, 'atlas.json'), 'w'), separators=(',', ':'))
print('ground tiles:', ', '.join(USE))
