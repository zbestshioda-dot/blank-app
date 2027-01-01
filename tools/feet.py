#!/usr/bin/env python3
"""👣 How wide is each small thing where it touches the ground? Measured from the picture itself: the lowest .35 tile of it.
Writes server/feet.json: { sprite: [left, right] } in hundredths of a tile from the middle of its foot. Used by server/posts.js
(players bump into the foot, not into the whole tile). Run again when such a picture changes:  python3 tools/feet.py"""
import json, re, subprocess
from pathlib import Path
import numpy as np
from PIL import Image
R = Path(__file__).resolve().parent.parent
A = json.loads((R / 'public/assets/atlas.json').read_text())
im = np.array(Image.open(R / 'public/assets/atlas.webp').convert('RGBA'))[:, :, 3]
T, out = A['tile'], {}
used = set(json.loads(subprocess.check_output(['node', '-e', "const D=require('./server/data.js');console.log(JSON.stringify([...new Set([...D.PROPS.filter(p=>D.areaAt(p.x,p.y)?.kind==='map').map(p=>p.s),'tree','pine'])]))"], cwd=R)))
TREE = re.compile(r'^(tree|pine|palm|tx_tree)')           # a tree: its trunk, a little above the roots and the grass round it
def foot(a, k, w):                                          # a = the alpha of the picture at map size
    rows = np.where((a > 128).any(1))[0]
    if not len(rows): return None
    up = round(T * .3) if TREE.match(k) else 0
    f = a[max(0, rows[-1] + 1 - round(T * .35) - up):rows[-1] + 1 - up] > 128
    n = f.sum(0); cols = np.where(n >= (len(f) * .7 if up else 2))[0]         # a stray pixel is no foot
    return [(cols[0] - w / 2) / T * 100, (cols[-1] + 1 - w / 2) / T * 100] if len(cols) else None
for k, (x, y, w, h) in sorted(A['sprites'].items()):
    if k not in used or w > T * 4: continue
    L = [foot(im[y:y + h, x:x + w], k, w)]
    for s in 'hraw':                                        # the seasons have pictures of their own, drawn in the same frame: the middle of them all
        p = R / f'public/assets/season/{s}/{k}.webp'
        if p.exists(): L.append(foot(np.array(Image.open(p).convert('RGBA').resize((w, h), Image.BOX))[:, :, 3], k, w))
    L = [f for f in L if f]
    if not L: continue
    out[k] = [round(sum(f[i] for f in L) / len(L)) for i in (0, 1)]
    if max(f[0] + f[1] for f in L) - min(f[0] + f[1] for f in L) > 20: print('  the seasons differ:', k, [[round(v) for v in f] for f in L])
(R / 'server/feet.json').write_text('{\n' + ',\n'.join(f'"{k}":{json.dumps(v, separators=(",", ":"))}' for k, v in out.items()) + '\n}\n')
print(len(out), 'feet')
