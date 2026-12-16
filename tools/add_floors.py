"""Indoor floors from tools/sheets/floors_in.jpg (5 x 5 textures edge to edge, 16 Dec) into the atlas fl_* boxes (the
texture atlas is rebuilt from them by build_half_atlas.py). Cells are only resized (no seam blending: it would smear checkers).
    python3 tools/add_floors.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump AV)"""
import json, os
from PIL import Image
R = os.path.join(os.path.dirname(__file__), '..'); A = os.path.join(R, 'public', 'assets')
J = json.load(open(os.path.join(A, 'atlas.json'))); im = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
S = Image.open(os.path.join(R, 'tools', 'sheets', 'floors_in.jpg')).convert('RGB'); C = S.width / 5; IN = 5
ORDER = ['beige', 'bluecheck', 'carpet_blue', 'checker', 'concrete', 'marble', 'mint', 'stone', 'tatami', 'white',
         'wood', 'walnut', 'casino', 'neon', 'herring', 'pinkcheck', 'diamond', 'oak', 'terracotta', 'gym',
         'teak', 'yellow', 'slate', 'mhmarble']   # 25th cell = spare
for i, k in enumerate(ORDER):
    name = 'fl_' + k
    if name not in J['sprites']: print('no box', name); continue
    r, c = divmod(i, 5); x0, y0 = round(c * C) + IN, round(r * C) + IN; s = round(C) - 2 * IN
    x, y, w, h = J['sprites'][name]; im.paste(S.crop((x0, y0, x0 + s, y0 + s)).resize((w, h), Image.LANCZOS).convert('RGBA'), (x, y))
im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=80, alpha_quality=80, method=6); print('floors', len(ORDER))
