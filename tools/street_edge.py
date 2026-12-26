"""Street props in the new buildings' style (21 Dec) get the buildings' and trees' edge: the picture's own dark outline is
peeled off and a 2 px dark-brown line (42,29,20) at 48 px a tile goes round it. Pictures: tools/sheets/street_bld/<sprite>.png
(cut by tools/add_props_hud.py S1 S2 with PROP_DUMP). Writes the atlas slots (+ snow, + both half atlases) and benches.webp.
    python3 tools/street_edge.py   (then bump AV in public/game.js and benches.webp ?v= in public/atlaspics.js)
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(R, 'public', 'assets'); P = os.path.join(R, 'tools', 'sheets', 'street_bld')
LINE, PX = (42, 29, 20), 2
TILE = {'fence_white', 'wall_stone', 'fence_iron'}   # laid in rows: no edge on the left / right ends, so pieces join

def edge(im, wrap):
    a = np.asarray(im).copy(); n = a.shape[1]
    if wrap: a = np.concatenate([a, a, a], 1)
    solid = a[..., 3] > 110
    for _ in range(2):
        ring = solid & ~ndimage.binary_erosion(solid, border_value=0 if not wrap else 1); dark = ring & (a[..., :3].astype(int).sum(-1) < 220)
        if not dark.any(): break
        solid &= ~dark
    a[..., 3] = np.where(solid, 255, 0)
    ring = ndimage.binary_dilation(solid, np.ones((3, 3), bool), iterations=PX) & ~solid
    a[ring] = (*LINE, 255)
    return Image.fromarray(a[:, n:2 * n] if wrap else a)

def piece(name, w, h):
    p = Image.open(os.path.join(P, name + '.png')).convert('RGBA')
    if name in TILE:   # one piece scaled to the height, repeated, stretched to the slot width
        ih = h - 2 * PX; pw = max(1, round(p.width * ih / p.height)); k = max(1, round(w / pw)); one = p.resize((pw, ih), Image.LANCZOS)
        row = Image.new('RGBA', (pw * k, ih)); [row.paste(one, (i * pw, 0)) for i in range(k)]; row = row.resize((w, ih), Image.LANCZOS)
        c = Image.new('RGBA', (w, h)); c.paste(row, (0, h - PX - ih)); return edge(c, True)
    s = min((w - 2 * PX) / p.width, (h - 2 * PX) / p.height); q = p.resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS)
    c = Image.new('RGBA', (w, h)); c.paste(q, ((w - q.width) // 2, h - PX - q.height)); return edge(c, False)

J = json.load(open(os.path.join(A, 'atlas.json')))['sprites']; BJ = json.load(open(os.path.join(A, 'benches.json')))['s']
def big():   # props the town draws larger than their slot (server/townplan.js `sc`): their sharp file is made at that size
    js = "const D=require('./server/data.js');const o={};for(const p of D.PROPS)if(p.sc>1.2)o[p.s]=Math.max(o[p.s]||1,p.sc);console.log(JSON.stringify(o))"
    for name, k in json.loads(subprocess.run(['node', '-e', js], cwd=R, capture_output=True, text=True, check=True).stdout).items():
        if name not in J or not os.path.exists(os.path.join(P, name + '.png')): continue
        q = piece(name, round(J[name][2] * k), round(J[name][3] * k)); print('big', name, q.size)
        for suf in ('', '_s'): q.save(os.path.join(A, 'bld', name + suf + '.webp'), 'WEBP', quality=90, method=6)
if 'big' in sys.argv: big(); sys.exit()   # python3 tools/street_edge.py big
at = {n: Image.open(os.path.join(A, n + '.webp')).convert('RGBA') for n in ('atlas', 'atlas_snow', 'atlas_half', 'atlas_snow_half')}
bim = Image.open(os.path.join(A, 'benches.webp')).convert('RGBA')
for f in sorted(os.listdir(P)):
    name = f[:-4]
    if name in BJ:
        x, y, w, h = BJ[name][:4]; bim.paste((0, 0, 0, 0), (x, y, x + w, y + h)); q = piece(name, w, h); bim.paste(q, (x, y)); continue
    x, y, w, h = J[name][:4]; q = piece(name, w, h)
    for n in ('atlas', 'atlas_snow'): at[n].paste((0, 0, 0, 0), (x, y, x + w, y + h)); at[n].paste(q, (x, y))
    x0, y0, x1, y1 = x // 2, y // 2, (x + w + 1) // 2, (y + h + 1) // 2
    for n, full in (('atlas_half', 'atlas'), ('atlas_snow_half', 'atlas_snow')):
        hp = at[full].crop((x0 * 2, y0 * 2, x1 * 2, y1 * 2)).resize((x1 - x0, y1 - y0), Image.LANCZOS)
        at[n].paste((0, 0, 0, 0), (x0, y0, x1, y1)); at[n].paste(hp, (x0, y0))
for n, im in at.items(): im.save(os.path.join(A, n + '.webp'), 'WEBP', quality=80, alpha_quality=80, method=6)
bim.save(os.path.join(A, 'benches.webp'), 'WEBP', quality=92, method=6); print('ok')
# 📱 phones draw props from their own sharp file (assets/bld/<name>.webp, _s = snow): write those from the new slots too
for f in sorted(os.listdir(P)):
    name = f[:-4]
    if name in BJ or name not in J: continue
    x, y, w, h = J[name][:4]
    for n, suf in (('atlas', ''), ('atlas_snow', '_s')): at[n].crop((x, y, x + w, y + h)).save(os.path.join(A, 'bld', name + suf + '.webp'), 'WEBP', quality=90, method=6)
big(); print('bld ok')
