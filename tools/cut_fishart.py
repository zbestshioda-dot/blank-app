#!/usr/bin/env python3
# 🎣 cut tools/art_src/fishing_rods.jpg (AI pixel-art sheet, ~7 px per art pixel, magenta background) into
# public/assets/fishing/fishing.webp + prints the rect table for public/fishart.js (FA_R).
# Rods: rows = facing down / up / left / right, columns = bend 0..2. Then float, float splash, ripple, splash, "!", fish, hook.
# Each rod: [x, y, w, h, handX, handY, tipX, tipY] in the atlas (hand = the grip end, tip = where the line leaves).
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage
SRC, OUT, PX = 'tools/art_src/fishing_rods.jpg', 'public/assets/fishing/fishing.webp', 7
BOX = {   # name: (x0, y0, x1, y1) in the source picture
  'down0': (381, 144, 466, 479), 'down1': (792, 145, 922, 470), 'down2': (1213, 151, 1357, 460),
  'up0': (410, 536, 494, 870), 'up1': (813, 548, 946, 870), 'up2': (1222, 554, 1374, 870),
  'left0': (270, 1055, 606, 1162), 'left1': (696, 1016, 1032, 1162), 'left2': (1128, 1006, 1451, 1168),
  'right0': (270, 1416, 607, 1522), 'right1': (696, 1376, 1032, 1522), 'right2': (1127, 1366, 1449, 1527),
  'float': (289, 1670, 382, 1758), 'fsplash': (454, 1674, 561, 1763), 'ripple': (630, 1682, 766, 1763),
  'splash': (833, 1659, 954, 1767), 'bang': (1040, 1663, 1083, 1776), 'fish': (1178, 1692, 1282, 1756), 'hook': (1362, 1654, 1432, 1778),
}
src = np.array(Image.open(SRC).convert('RGB')).astype(int)
bg = np.median(src[:20].reshape(-1, 3), 0)
def cut(name, b):
  x0, y0, x1, y1 = b; a = src[y0 - 4:y1 + 4, x0 - 4:x1 + 4]
  h, w = a.shape[0] // PX, a.shape[1] // PX; a = a[:h * PX, :w * PX].reshape(h, PX, w, PX, 3)
  key = np.abs(a - bg).sum(4) > 90                                   # not background
  out = np.zeros((h, w, 4), np.uint8)
  for j in range(h):
    for i in range(w):
      k = key[j, :, i, :]
      if k.mean() > .4: out[j, i, :3] = np.median(a[j, :, i, :][k], 0); out[j, i, 3] = 255
  rod = name[:-1] in ('down', 'up', 'left', 'right')
  if rod:                                                            # drop the thin pale fishing line + motion marks (the game draws its own line)
    rgb = out[..., :3].astype(int); pale = (rgb.min(2) > 150) & (rgb.max(2) - rgb.min(2) < 60) & (out[..., 3] > 0)
    pink = (rgb[..., 2] > rgb[..., 1] + 8) & (rgb[..., 0] > rgb[..., 1] + 40); out[pink] = 0; pale &= ~pink   # magenta-blended edge pixels
    body = (out[..., 3] > 0) & ~pale; lab, n = ndimage.label(body, np.ones((3, 3)))
    big = lab == (1 + np.argmax(ndimage.sum(body, lab, range(1, n + 1))))
    keep = big | (pale & ndimage.binary_dilation(big, np.ones((3, 3))) & ndimage.binary_erosion(ndimage.binary_dilation(big, iterations=2), iterations=1))
    out[~keep] = 0
  ys, xs = np.nonzero(out[..., 3]); out = out[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
  if name not in ('ripple', 'splash', 'fsplash'):                     # ✏️ 1 px dark-brown outline, same as the characters (pchar.js outline1)
    out = np.pad(out, ((1, 1), (1, 1), (0, 0))); op = out[..., 3] > 100
    ring = ndimage.binary_dilation(op, np.ones((3, 3))) & ~op; out[ring] = (42, 28, 30, 255)
  return out
tiles = {n: cut(n, b) for n, b in BOX.items()}
W = 256; x = y = rh = 0; R = {}; sheet = np.zeros((512, W, 4), np.uint8)
for n, t in tiles.items():
  h, w = t.shape[:2]
  if x + w > W: x, y, rh = 0, y + rh + 1, 0
  sheet[y:y + h, x:x + w] = t; R[n] = [x, y, w, h]; x += w + 1; rh = max(rh, h)
sheet = sheet[:y + rh]
for n in R:
  if n[:-1] not in ('down', 'up', 'left', 'right'): continue
  t = tiles[n]; a = t[..., 3] > 0; ys, xs = np.nonzero(a); d = n[:-1]
  # tip = the far end from the grip: down → lowest pixel, up → highest, left → leftmost, right → rightmost
  if d == 'down': i = np.argmax(ys); j = np.argmin(ys)
  elif d == 'up': i = np.argmin(ys); j = np.argmax(ys)
  elif d == 'left': i = np.argmin(xs); j = np.argmax(xs)
  else: i = np.argmax(xs); j = np.argmin(xs)
  R[n] += [int(xs[j]), int(ys[j]), int(xs[i]), int(ys[i])]
Image.fromarray(sheet).save(OUT, 'WEBP', lossless=True)
print('const FA_R = ' + json.dumps(R, separators=(',', ':')) + ';')
print('size', sheet.shape, file=sys.stderr)
