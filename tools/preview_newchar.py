#!/usr/bin/env python3
"""Preview the new character pieces on the new body (tools/art_src/newchar/body.jpg): rows = hair styles,
cols = walk down ×3 (face 'normal'), walk up ×3, walk left ×3 (side face). Usage: python3 tools/preview_newchar.py out.png [face index]"""
from PIL import Image; import numpy as np, sys, json
from scipy import ndimage as nd
A = 'public/assets/newchar'
im = np.array(Image.open('tools/art_src/newchar/body.jpg').convert('RGB')).astype(int)
fg = np.sqrt(((im - np.array([197, 22, 88])) ** 2).sum(-1)) > 70; fg[:, :330] = False
lab, n = nd.label(fg); sl = nd.find_objects(lab)
big = sorted([(i + 1, s) for i, s in enumerate(sl) if s[0].stop - s[0].start > 200], key=lambda t: (t[1][0].start // 200, t[1][1].start))
H = json.load(open(f'{A}/hair.json')); FC = json.load(open(f'{A}/face.json'))['cell']
def body(k, s):
  m = nd.binary_fill_holes(lab[s] == k); img = Image.fromarray(np.dstack([im[s].astype(np.uint8), (m * 255).astype(np.uint8)]), 'RGBA')
  w = m.sum(1); ys = np.where(w > 0)[0]; top = ys[0]; widest = w[top:top + int(len(ys) * .5)].max()
  neck = next(y for y in range(top + int(len(ys) * .25), ys[-1]) if w[y] < widest * .6); cols = np.where(m[top:neck].any(0))[0]
  return img, (cols[0], top, cols[-1] + 1, neck)
def dress(k, s, view, style, fi):
  img, (x0, y0, x1, y1) = body(k, s); pad = 300; c = Image.new('RGBA', (img.size[0] + pad * 2, img.size[1] + pad)); c.alpha_composite(img, (pad, pad))
  x0 += pad; x1 += pad; y0 += pad; y1 += pad; hw, hh = x1 - x0, y1 - y0
  if view != 'back':
    f = Image.open(f'{A}/face_{"side" if view == "side" else "front"}.webp').crop((fi * FC, 0, fi * FC + FC, FC)).resize((hw, hh), Image.LANCZOS); c.alpha_composite(f, (x0, y0))
  if style:
    cell, (hx, hy, hwc) = H['cell'], H['head']; vi = H['views'].index(view); k2 = hw / hwc
    hs = Image.open(f'{A}/hair_{style}.webp').crop((vi * cell, 0, vi * cell + cell, cell)).resize((round(cell * k2), round(cell * k2)), Image.LANCZOS)
    c.alpha_composite(hs, (round(x0 - hx * k2), round(y0 - hy * k2)))
  return c.crop(c.getbbox())
fi = int(sys.argv[2]) if len(sys.argv) > 2 else 0
frames = [(big[i], v) for i, v in [(0, 'front'), (3, 'back'), (6, 'side')]]
rows = [None] + H['styles']; out = Image.new('RGBA', (3 * 110, len(rows) * 120), (200, 190, 170, 255))
for r, st in enumerate(rows):
  for j, ((k, s), v) in enumerate(frames):
    fr = dress(k, s, v, st, fi); sc = 100 / fr.size[1] if st else 100 / fr.size[1]; fr = fr.resize((round(fr.size[0] * sc), 100), Image.LANCZOS)
    out.alpha_composite(fr, (j * 110 + (110 - fr.size[0]) // 2, r * 120 + 10))
out.resize((out.size[0] * 2, out.size[1] * 2), Image.NEAREST).save(sys.argv[1]); print('ok')
