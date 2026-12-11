"""Login-page cat: cut 3 sheets (4x4 poses each) into one small atlas public/assets/login/cat.webp + cat.json.
Usage: python3 -I tools/cat_pack.py <sheet1 trot/jump> <sheet2 groom/meow> <sheet3 sit/wave/walk>
- soft matte (tools/matte.py), sheet 1's cooler fur re-toned to match sheets 2-3,
- one scale per sheet (same cat size everywhere), feet on the cell floor, body centred (tail ignored)."""
import sys, os, json
import numpy as np
from scipy import ndimage
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); from matte import matte, bbox
S = [np.asarray(Image.open(p).convert('RGB')) for p in sys.argv[1:4]]
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'login')
C, CELL = 512, 168           # sheet cell, atlas cell (shown at ~84 css px)
ANIM = {                     # name: [(sheet, row, col)...]  all face RIGHT
  'walk':  [(2, 3, c) for c in range(4)],
  'jump':  [(0, 1, c) for c in range(4)] + [(0, 2, 0), (0, 2, 1), (0, 2, 2)],
  'blink': [(2, 0, 0), (2, 0, 1), (2, 0, 2)],
  'hide':  [(2, 1, c) for c in range(4)],
  'wave':  [(2, 2, c) for c in range(4)],
  'groom': [(1, 1, c) for c in range(4)],
  'meow':  [(1, 3, c) for c in range(4)],
}
def retone(rgb):  # sheet 1 fur is bluer/darker: blend dark pixels toward sheets 2-3
    a = rgb.astype(np.float32); lum = a.mean(2, keepdims=True)
    w = np.clip((170 - lum) / 90, 0, 1)
    gain = np.array([72 / 58.6, 65 / 55.2, 61 / 60.9], np.float32)
    return np.clip(a * (1 - w + w * gain), 0, 255).astype(np.uint8)
cut = {}
for frames in ANIM.values():
    for s, r, c in frames:
        if (s, r, c) in cut: continue
        rgb = S[s][r * C:(r + 1) * C, c * C:(c + 1) * C]
        if s == 0: rgb = retone(rgb)
        a = matte(rgb)
        lab, n = ndimage.label(a[..., 3] > 20)   # keep the cat only: stray bits from the next cell made frames jump
        if n > 1:
            sz = np.bincount(lab.ravel()); sz[0] = 0; keep = np.isin(lab, np.where(sz >= sz.max() * .02)[0])
            a[..., 3] = np.where(ndimage.binary_dilation(keep, iterations=2), a[..., 3], 0)
        cut[(s, r, c)] = a
# scale per sheet from a reference sitting/standing height, so all sheets show the same cat size
def h(k): b = bbox(cut[k]); return b[3] - b[1]
ref = {0: h((0, 2, 2)), 1: h((1, 3, 0)), 2: h((2, 0, 0))}
walk_h = h((2, 3, 0)); sit_h = ref[2]
target_sit = 150
scale = {2: target_sit / sit_h, 1: target_sit / ref[1], 0: (target_sit / sit_h) * walk_h / ref[0] * 1.15}
names, cells = [], []
for n, frames in ANIM.items():
    # one crop box + one anchor per animation (jump excepted): frames keep the places they were drawn in,
    # so the body does not slide or bob between frames
    ub = [bbox(cut[k]) for k in frames]; U = (min(b[0] for b in ub), min(b[1] for b in ub), max(b[2] for b in ub), max(b[3] for b in ub))
    anchor = None
    for i, k in enumerate(frames):
        a = cut[k]; x0, y0, x1, y1 = bbox(a) if n == 'jump' else U; a = a[y0:y1, x0:x1]
        im = Image.fromarray(a, 'RGBA'); k_ = scale[k[0]]
        im = im.resize((max(1, round(im.width * k_)), max(1, round(im.height * k_))), Image.LANCZOS)
        al = np.asarray(im)[..., 3].astype(np.float32)
        low = al[int(al.shape[0] * .45):]                    # body+legs, not the raised tail
        cx = (low.sum(0) * np.arange(al.shape[1])).sum() / max(low.sum(), 1)
        if n != 'jump': anchor = cx if anchor is None else anchor; cx = anchor
        cells.append((im, cx)); names.append(f'{n}{i}')
cols = 6; rows = -(-len(cells) // cols)
atlas = Image.new('RGBA', (cols * CELL, rows * CELL), (0, 0, 0, 0))
for i, (im, cx) in enumerate(cells):
    x = (i % cols) * CELL + round(CELL / 2 - cx); y = (i // cols) * CELL + CELL - 4 - im.height
    x = min(max(x, (i % cols) * CELL), (i % cols) * CELL + CELL - im.width)
    atlas.alpha_composite(im, (x, max(y, (i // cols) * CELL)))
atlas.save(os.path.join(OUT, 'cat.webp'), 'WEBP', quality=90, method=6, alpha_quality=100)
meta = {'cell': CELL, 'cols': cols, 'anims': {}}
i = 0
for n, frames in ANIM.items(): meta['anims'][n] = list(range(i, i + len(frames))); i += len(frames)
json.dump(meta, open(os.path.join(OUT, 'cat.json'), 'w'))
print(atlas.size, round(os.path.getsize(os.path.join(OUT, 'cat.webp')) / 1024), 'KB', meta['anims'])
