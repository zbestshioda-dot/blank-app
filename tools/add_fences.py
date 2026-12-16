"""Fences, walls and gates from tools/sheets/fences.webp (16 pieces on transparent, 4 x 4, 16 Dec) into the atlas boxes the town
already uses (same size, so no map moves). Order: wood fence, wood side, wood corner, wood gate · stone wall, side, corner, pillar ·
iron fence, side, corner, gate (+ the ranch's rf_* boxes) · stone stairs, stone side stairs, wood stairs, wood stairs with rails (stairs: not used yet).
    python3 tools/add_fences.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump AV)"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage
R = os.path.join(os.path.dirname(__file__), '..'); A = os.path.join(R, 'public', 'assets')
J = json.load(open(os.path.join(A, 'atlas.json'))); im = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
S = Image.open(os.path.join(R, 'tools', 'sheets', 'fences.webp')).convert('RGBA'); a = np.asarray(S)
lab, n = ndimage.label(ndimage.binary_dilation(a[..., 3] > 20, iterations=4))
B = [(s[1].start, s[0].start, s[1].stop, s[0].stop) for s in ndimage.find_objects(lab) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 3000]
rows = []
for b in sorted(B, key=lambda b: (b[1] + b[3]) / 2):
    if rows and abs((rows[-1][0][1] + rows[-1][0][3]) / 2 - (b[1] + b[3]) / 2) < 120: rows[-1].append(b)
    else: rows.append([b])
P = [S.crop(b) for r in rows for b in sorted(r)]; print(len(P), 'pieces')
def fit(p, w, h):   # whole piece, bottom-centred
    s = min(w / p.width, h / p.height); q = p.resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS)
    c = Image.new('RGBA', (w, h)); c.alpha_composite(q, ((w - q.width) // 2, h - q.height)); return c
def tile(p, w, h, keep=.88):   # height fitted, pieces repeated along the run (each next one starts over the last one's end post)
    s = h / p.height; q = p.resize((max(1, round(p.width * s)), h), Image.LANCZOS); step = max(1, round(q.width * keep))
    c = Image.new('RGBA', (w, h)); x = 0
    while x < w: c.alpha_composite(q, (x, 0)) if x + q.width <= w else c.alpha_composite(q.crop((0, 0, w - x, h)), (x, 0)); x += step
    return c
def no_right_post(p, top=.12):   # cut off the right end post, so pieces laid side by side share one post at each join
    a = np.asarray(p)[..., 3] > 20; c = np.where(a[: max(2, int(p.height * top))].any(0))[0]
    runs = np.split(c, np.where(np.diff(c) > 2)[0] + 1)
    return p.crop((0, 0, int(runs[-1][0]) - 1, p.height)) if len(runs) > 1 else p
def put(name, img):
    if name not in J['sprites']: return
    x, y, w, h = J['sprites'][name]; im.paste((0, 0, 0, 0), (x, y, x + w, y + h)); im.paste(img, (x, y))
def box(name): return J['sprites'][name][2:4]
put('fence_white', tile(no_right_post(P[0]), *box('fence_white'), 1))
put('fence_post', fit(P[1], *box('fence_post')))
g = P[3]; hw = g.width // 2
put('gate_wood_l', fit(g.crop((0, 0, hw, g.height)), *box('gate_wood_l'))); put('gate_wood_r', fit(g.crop((hw, 0, g.width, g.height)), *box('gate_wood_r')))
put('wall_stone', tile(P[4], *box('wall_stone'), .86))
put('fence_iron', tile(no_right_post(P[8], .1), *box('fence_iron'), 1))
put('gate_iron', fit(P[11], *box('gate_iron')))
# ranch (tools/add_ranch.py boxes): fence run, a lone post (left post of the wood fence), shut gate, open gate halves
put('rf_h', tile(no_right_post(P[0]), *box('rf_h'), 1))
f = P[0]; a0 = np.asarray(f)[..., 3] > 20; cols = np.where(a0[: f.height // 3].any(0))[0]; gap = np.where(np.diff(cols) > 3)[0]
put('rf_post', fit(f.crop((0, 0, cols[gap[0]] + 2 if len(gap) else f.width // 5, f.height)), *box('rf_post')))
put('rf_gate', fit(g, *box('rf_gate')))
put('rf_open_l', fit(g.crop((0, 0, hw, g.height)), *box('rf_open_l'))); put('rf_open_r', fit(g.crop((hw, 0, g.width, g.height)), *box('rf_open_r')))
im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=80, alpha_quality=80, method=6); print('atlas', os.path.getsize(os.path.join(A, 'atlas.webp')))
