"""Shared helpers for the 4 x 4 transparent art sheets (16 Dec): cut the pieces in reading order, fit one into an atlas box."""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage
GRID = {'buildings16.webp', 'plants.webp', 'nature2.webp', 'fences.webp'}
R = os.path.join(os.path.dirname(__file__), '..'); A = os.path.join(R, 'public', 'assets')
def pieces(name, want=16):
    S = Image.open(os.path.join(R, 'tools', 'sheets', name)).convert('RGBA'); a = np.asarray(S)
    if name in GRID:   # pieces too close to tell apart as blobs: plain 4 x 4 grid, each cell trimmed to what is drawn in it
        out = []
        for r in range(4):
            for c in range(4):
                x0, y0, x1, y1 = round(c * S.width / 4), round(r * S.height / 4), round((c + 1) * S.width / 4), round((r + 1) * S.height / 4)
                cell = S.crop((x0, y0, x1, y1)); m = (np.asarray(cell)[..., 3] > 20).astype(np.uint8)
                lab, n = ndimage.label(m); big = np.argmax(ndimage.sum(m, lab, range(1, n + 1))) + 1
                ys, xs = np.where(ndimage.binary_dilation(lab == big, iterations=6) & (m > 0)); out.append(cell.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)))
        return out
    lab, n = ndimage.label(ndimage.binary_dilation(a[..., 3] > 20, iterations=4))
    B = [(s[1].start, s[0].start, s[1].stop, s[0].stop) for s in ndimage.find_objects(lab) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 3000]
    rows = []
    for b in sorted(B, key=lambda b: (b[1] + b[3]) / 2):
        if rows and abs((rows[-1][0][1] + rows[-1][0][3]) / 2 - (b[1] + b[3]) / 2) < 120: rows[-1].append(b)
        else: rows.append([b])
    P = [S.crop(b) for r in rows for b in sorted(r)]; assert len(P) == want, (name, len(P)); return P
def fit(p, w, h):   # whole piece, bottom-centred
    s = min(w / p.width, h / p.height); q = p.resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS)
    c = Image.new('RGBA', (w, h)); c.alpha_composite(q, ((w - q.width) // 2, h - q.height)); return c
def apply(sheet, use):   # use: {atlas sprite: piece index}; boxes keep their size, so nothing on the map moves
    J = json.load(open(os.path.join(A, 'atlas.json'))); im = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA'); P = pieces(sheet)
    for name, k in use.items():
        if name not in J['sprites']: print('no box', name); continue
        x, y, w, h = J['sprites'][name]; im.paste((0, 0, 0, 0), (x, y, x + w, y + h)); im.paste(fit(P[k], w, h), (x, y))
    im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=80, alpha_quality=80, method=6); print(sheet, len(use), 'boxes, atlas', os.path.getsize(os.path.join(A, 'atlas.webp')))
