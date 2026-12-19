#!/usr/bin/env python3
"""New character faces (user art 19 Dec, tools/art_src/newchar/face.jpg): 8 expressions × front/side.
Each face = the features (eyes, brows, blush, mouth, marks) cut off the bald preview head, in that head's box,
so it can be laid on any head by scaling it to the head's box. Out: public/assets/newchar/face_<view>.webp
(one row of 8 cells, cell = head box) + face.json {cell w,h, order}."""
from PIL import Image; import numpy as np, json, os
from scipy import ndimage as nd
SRC = 'tools/art_src/newchar/face.jpg'; OUT = 'public/assets/newchar'
ORDER = ['normal', 'happy', 'surprised', 'angry', 'sad', 'sleepy', 'wink', 'excited']
ROWS = [(229, 458), (486, 715), (744, 972), (1002, 1230), (1259, 1488), (1517, 1746), (1774, 2003), (2032, 2261)]
COLS = {'front': (1250, 1620), 'side': (760, 1150)}
BG = np.array([197, 23, 88]); CELL = 48   # a face cell is CELL×CELL px (head box scaled to fit)
im = np.array(Image.open(SRC).convert('RGB')).astype(int)
fg = np.sqrt(((im - BG) ** 2).sum(-1)) > 70
def head(c, m):
  lab, n = nd.label(m); k = np.bincount(lab.ravel())[1:].argmax() + 1
  h = nd.binary_fill_holes(lab == k); ys, xs = np.where(h); return h, (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
def tones(c, inner, box):   # skin tones: the top 30% of the head (no features there)
  x0, y0, x1, y1 = box; top = inner.copy(); top[int(y0 + (y1 - y0) * .3):] = False
  px = c[top]; px = px[px.mean(1) > 120]; q = (px // 12) * 12 + 6
  u, n = np.unique(q, axis=0, return_counts=True); return u[n > n.sum() * .01]
if __name__ == '__main__':
  os.makedirs(OUT, exist_ok=True); meta = {'cell': CELL, 'order': ORDER, 'box': {}}
  for view, (cx0, cx1) in COLS.items():
    sheet = Image.new('RGBA', (CELL * len(ORDER), CELL))
    for i, (y0, y1) in enumerate(ROWS):
      c = im[y0:y1, cx0:cx1]; h, box = head(c, fg[y0:y1, cx0:cx1])
      if view == 'side':   # the side head carries a neck: the head box stops where it narrows
        w = h.sum(1); top = box[1]; widest = w.max(); cut = next((y for y in range(top + (box[3] - top) // 2, box[3]) if w[y] < widest * .55), box[3]); box = (box[0], box[1], box[2], cut)
      inner = nd.binary_erosion(h, iterations=13); T = tones(c, inner, box)
      d = np.min(np.sqrt(((c[:, :, None, :] - T[None, None]) ** 2).sum(-1)), 2)
      feat = inner & (d > 34)
      if view == 'side':   # the ear sits on the back half: keep features on the face half only
        x0, _, x1, _ = box; feat[:, int(x0 + (x1 - x0) * .58):] = False
        feat[int(box[1] + (box[3] - box[1]) * .84):, int(x0 + (x1 - x0) * .3):] = False   # (jaw shading behind the mouth)
      else:   # the ears sit on both edges
        x0, _, x1, _ = box; feat[:, :int(x0 + (x1 - x0) * .15)] = False; feat[:, int(x1 - (x1 - x0) * .15):] = False
      feat = nd.binary_opening(feat, iterations=1) | (feat & (c.mean(2) < 90))
      a = np.zeros(c.shape[:2], np.uint8); a[feat] = 255
      rgba = np.dstack([c.astype(np.uint8), a])[box[1]:box[3], box[0]:box[2]]
      img = Image.fromarray(rgba, 'RGBA').resize((CELL, CELL), Image.LANCZOS)
      sheet.paste(img, (i * CELL, 0))
      if i == 0: meta['box'][view] = [int(v) for v in box]
    sheet.save(f'{OUT}/face_{view}.webp', lossless=True)
  json.dump(meta, open(f'{OUT}/face.json', 'w'))
  print('ok', OUT)
