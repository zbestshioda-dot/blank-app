#!/usr/bin/env python3
"""Codex's redrawn profile frames and pets (tools/sheets/new/{frames_N,pets_NN}.png, prompts docs/design/pets_frames_prompts.md) -> over their old places in public/assets/frames.webp + pets.webp.
    python3 tools/cut_new_art.py [frames] [pets] [hens]     only the sheets that are there; the rest keep their old picture. Then bump ?v= of both files
Each frame keeps the place and the size of the old ring (players bought it by its number), each pet keeps its row and its size."""
import io, json, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import ref_art
R, A = ref_art.R, ref_art.A; C = 64
old = lambda f: io.BytesIO(subprocess.check_output(['git', 'show', '427feea:public/assets/' + f], cwd=R))   # always from the pictures before the redraw: nothing is packed twice
def cells(f, cols, rows):   # a piece belongs to the cell its middle is in
    a = np.asarray(Image.open(f).convert('RGBA')); h, w = a.shape[0] / rows, a.shape[1] / cols; m = a[..., 3] > 40; lab, n = nd.label(m, np.ones((3, 3))); i = range(1, n + 1)
    cy, cx = np.array(nd.center_of_mass(m, lab, i)).T; at = np.where(np.bincount(lab.ravel())[1:] > 20, cy // h * cols + cx // w, -1); own = np.concatenate(([-1], at))[lab]; out = []
    for r in range(rows):
        for c in range(cols):
            p = a.copy(); p[own != r * cols + c] = 0; im = Image.fromarray(p); out.append(im.crop(im.getbbox()) if im.getbbox() else None)
    return out
def size(im, w, h): return im.convert('RGBa').resize((max(1, round(w)), max(1, round(h))), Image.LANCZOS).convert('RGBA')
def solid(im): return np.asarray(im)[..., 3] > 128
def hole(im):   # the see-through part round the middle: [x, y, diameter] as parts of the cell
    lab, _ = nd.label(~solid(im)); n = im.width; c = n // 2; ys, xs = np.nonzero(lab == lab[c + n // 12, c]); assert xs.min() > 0 and ys.min() > 0, 'the ring is open'; return [round(float(v), 3) for v in ((xs.min() + xs.max() + 1) / 2 / n, (ys.min() + ys.max() + 1) / 2 / n, (xs.max() - xs.min() + ys.max() - ys.min() + 2) / 2 / n)]
def frames():
    J = json.load(old('frames.json')); S = Image.open(old('frames.webp')).convert('RGBA'); Z = J['cell']; done = []
    for n, (_, ids) in enumerate(ref_art.FRAMES, 1):
        f = f'{R}/tools/sheets/new/frames_{n}.png'; k = 3 if len(ids) > 1 else 1
        if not os.path.exists(f): continue
        for i, im in zip(ids, cells(f, k, k)):
            x, y = i % J['cols'] * Z, i // J['cols'] * Z; ys, xs = np.nonzero(solid(S.crop((x, y, x + Z, y + Z)))); w, h = xs.max() - xs.min() + 1, ys.max() - ys.min() + 1; z = min((Z - 2) / im.width, (Z - 2) / im.height, (w / im.width + h / im.height) / 2)
            q = size(im, im.width * z, im.height * z); o = Image.new('RGBA', (Z, Z)); px = min(max(round((xs.min() + xs.max() + 1 - q.width) / 2), 0), Z - q.width); py = min(max(ys.max() + 1 - q.height, 0), Z - q.height); o.paste(q, (px, py)); S.paste(o, (x, y)); J['holes'][i] = hole(o); done.append(i)
    S.save(A + 'frames.webp', 'WEBP', quality=90, alpha_quality=100, method=6); json.dump(J, open(A + 'frames.json', 'w'), separators=(',', ':')); print(len(done), 'frames', [J['holes'][i] for i in done])
def pets():
    J = json.load(old('pets.json')); S = Image.open(old('pets.webp')).convert('RGBA'); done = []
    for n, (_, ids) in enumerate(ref_art.pets()[1], 1):
        f = f'{R}/tools/sheets/new/pets_{n:02}.png'
        if not os.path.exists(f): continue
        G = cells(f, 8, 6)
        for i, k in enumerate(ids):
            P = [G[(i // 2 * 3 + v // 4) * 8 + i % 2 * 4 + v % 4] for v in range(12)]; assert all(P), (n, k, 'an empty cell'); z = min((C - 4) / max(p.height for p in P), (C - 4) / max(p.width for p in P)); y = J['pets'][k]['row'] * C; S.paste((0, 0, 0, 0), (0, y, 12 * C, y + C))
            for v, p in enumerate(P): q = size(p, p.width * z, p.height * z); S.alpha_composite(q, (v * C + (C - q.width) // 2, y + C - 2 - q.height))
            J['pets'][k]['n'] = [4, 4, 4]; done.append(k)
    S.save(A + 'pets.webp', 'WEBP', quality=80, alpha_quality=100, method=6); json.dump(J, open(A + 'pets.json', 'w'), separators=(',', ':')); print(len(done), 'pets', ' '.join(done))
def hens():   # 5 x 3 cells of 144 x 168, feet at y 164
    f = R + '/tools/sheets/new/hens.png'
    if not os.path.exists(f): return
    G = cells(f, 5, 3); W, H = 144, 168; z = min(160 / max(p.height for p in G), 140 / max(p.width for p in G)); o = Image.new('RGBA', (W * 5, H * 3))
    for i, p in enumerate(G): q = size(p, p.width * z, p.height * z); o.paste(q, (i % 5 * W + (W - q.width) // 2, i // 5 * H + H - 4 - q.height))
    o.save(A + 'hens.webp', 'WEBP', quality=92, method=6); print('15 hens')
if __name__ == '__main__': [globals()[k]() for k in ('frames', 'pets', 'hens') if k in sys.argv[1:] or not sys.argv[1:]]
