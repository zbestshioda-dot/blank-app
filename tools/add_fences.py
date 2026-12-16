"""Fences, walls and gates from tools/sheets/fences.webp (4 x 4, painted set 16 Dec; cleaned with defringe_yellow.py) into the atlas
boxes the town already uses (same size: no map moves). Order: wood rail fence, wood post, bamboo fence, wood gate ·
stone wall, rope fence, white picket fence, stone pillar · iron fence, iron post, brick wall, iron double gate ·
stone stairs, stone side stairs, wood stairs, wood stairs with rails (pillar, brick wall, stairs: not used yet).
    python3 tools/add_fences.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump AV)"""
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); from sheet16 import pieces, fit, A
J = json.load(open(os.path.join(A, 'atlas.json'))); im = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA'); P = pieces('fences.webp')
def tile(p, w, h, keep=1.0):   # height fitted, copies side by side along the run
    s = h / p.height; q = p.resize((max(1, round(p.width * s)), h), Image.LANCZOS); step = max(1, round(q.width * keep))
    c = Image.new('RGBA', (w, h)); x = 0
    while x < w: c.alpha_composite(q.crop((0, 0, min(q.width, w - x), h)), (x, 0)); x += step
    return c
def no_right_post(p, top=.12):   # cut off the right end post, so pieces laid side by side share one post at each join
    a = np.asarray(p)[..., 3] > 20; c = np.where(a[: max(2, int(p.height * top))].any(0))[0]
    runs = np.split(c, np.where(np.diff(c) > 2)[0] + 1)
    return p.crop((0, 0, int(runs[-1][0]) - 1, p.height)) if len(runs) > 1 else p
def put(name, img):
    if name not in J['sprites']: print('no box', name); return
    x, y, w, h = J['sprites'][name]; im.paste((0, 0, 0, 0), (x, y, x + w, y + h)); im.paste(img, (x, y))
box = lambda n: J['sprites'][n][2:4]
g = P[3]; hw = g.width // 2; gl, gr = g.crop((0, 0, hw, g.height)), g.crop((hw, 0, g.width, g.height))
put('rf_h', tile(no_right_post(P[0]), *box('rf_h'))); put('rf_post', fit(P[1], *box('rf_post'))); put('fence_post', fit(P[1], *box('fence_post')))
put('fence_bamboo', tile(no_right_post(P[2]), *box('fence_bamboo')))
put('gate_wood_l', fit(gl, *box('gate_wood_l'))); put('gate_wood_r', fit(gr, *box('gate_wood_r'))); put('rf_gate', fit(g, *box('rf_gate')))
put('rf_open_l', fit(gl, *box('rf_open_l'))); put('rf_open_r', fit(gr, *box('rf_open_r')))
put('wall_stone', tile(P[4], *box('wall_stone'), .97)); put('fence_rope', tile(no_right_post(P[5]), *box('fence_rope')))
put('fence_white', tile(P[6], *box('fence_white'), .98))
put('fence_iron', tile(no_right_post(P[8], .1), *box('fence_iron'))); put('gate_iron', fit(P[11], *box('gate_iron')))
im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=80, alpha_quality=80, method=6); print('fences done')
