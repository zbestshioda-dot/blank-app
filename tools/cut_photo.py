"""Cut the photographer art (tools/sheets/photo_*.jpg) into public/assets/photo/:
<id>.webp = one scene each (8 places, dawn, dusk, night, rain), subj.webp = 8 subjects in one strip (transparent)."""
import os, sys, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); from matte import matte
OUT = 'public/assets/photo'; os.makedirs(OUT, exist_ok=True)
S = 240   # scene frame size

def grid(f, cols, rows, inset):
    im = Image.open(f).convert('RGB'); w, h = im.width / cols, im.height / rows
    return [im.crop((round(c * w + inset * w), round(r * h + inset * h), round((c + 1) * w - inset * w), round((r + 1) * h - inset * h))) for r in range(rows) for c in range(cols)]

scenes = grid('tools/sheets/photo_places.jpg', 4, 2, .012) + grid('tools/sheets/photo_times.jpg', 2, 2, .012)
IDS = ['p_square', 'p_lake', 'p_temple', 'p_market', 'p_ferris', 'p_school', 'p_flower', 'p_farm', 't_dawn', 't_dusk', 't_night', 't_rain']
for i, sc in zip(IDS, scenes): sc.resize((S, S), Image.LANCZOS).save(f'{OUT}/{i}.webp', quality=62, method=6)   # one small file per scene: loaded only when shown

H = 96; subs = []
for cell in grid('tools/sheets/photo_subjects.jpg', 4, 2, .01):
    rgba = matte(np.asarray(cell)); a = rgba[..., 3] > 20; ys, xs = np.where(a)
    sub = Image.fromarray(rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    sub.thumbnail((H, H), Image.LANCZOS); subs.append(sub)
st = Image.new('RGBA', (H * len(subs), H))
for i, s in enumerate(subs): st.paste(s, (i * H + (H - s.width) // 2, H - s.height), s)
st.save(f'{OUT}/subj.webp', quality=80, method=6)
print({f: os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)})
