"""🚌 the ghost bus of line 99 (tools/sheets/bus99/, prompts in docs/design/bus99_prompts.md) for busRide in public/daily.js and the ticket window in public/homesview.js:
    python3 tools/cut_bus99.py     (then bump PAX_V in public/daily.js)
  bus99_door / _inside / _gone.jpg   the three scenes -> assets/ms/
  bus99_people1 / _people2.jpg       3 x 2 people each, in seat order -> assets/ms/pax99_<0-11>.webp: all on one canvas (CW x CH), cut at the hips by its lower edge
"""
import os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut_season as C
C.SH = os.path.join(C.R, 'tools/sheets/bus99'); MS = os.path.join(C.R, 'public/assets/ms'); CW, CH, K = 580, 820, .78
save = lambda im, f, q: (im.save(f, 'WEBP', quality=q, method=6), print(os.path.relpath(f, C.R), im.size, os.path.getsize(f) // 1024, 'KB'))
for n in ('door', 'inside', 'gone'): save(Image.open(os.path.join(C.SH, f'bus99_{n}.jpg')).convert('RGB').resize((1280, 720), Image.LANCZOS), os.path.join(MS, f'bus99_{n}.webp'), 84)
for s in (0, 1):
    px = C.lift2(f'bus99_people{s + 1}')
    for i in range(6):
        p = C.pink(C.cell(px, 3, 2, i)); seat = s * 6 + i; k = K * (1.3 if seat == 2 else 1)   # (the little girl stands closer: her face must be above the ticket)
        w, h = round(p.shape[1] * k), round(p.shape[0] * k); q = np.asarray(Image.fromarray(C.shrink(p, w, h)))[:-3]; h = len(q)
        if seat == 11: top = q[6:7]; q = np.concatenate([np.repeat(top, CH - h + 6, 0), q[6:]]); h = len(q)   # the pole he holds goes on up to the ceiling
        o = Image.new('RGBA', (CW, CH)); mid = w // 2 if seat != 11 else round(w * .56); o.paste(Image.fromarray(q), (CW // 2 - mid, CH - h)); save(o, os.path.join(MS, f'pax99_{seat}.webp'), 88)
