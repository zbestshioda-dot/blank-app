#!/usr/bin/env python3
"""🎆 The light of the January pass outfit: tools/sheets/fair_fx.jpg (fireworks on black, 8 x 3) + fair_ring.jpg (garland x 4, lantern x 6 on magenta)
-> public/assets/pass/fair.webp: 3 rows of 92 px fireworks, 4 garlands 110 x 82, 6 lanterns 32 x 36 (places used by public/fairfx.js). Usage: python3 tools/fair_art.py"""
from PIL import Image
import numpy as np
fw = Image.open('tools/sheets/fair_fx.jpg').convert('RGB'); rg = Image.open('tools/sheets/fair_ring.jpg').convert('RGB')
C = 92; out = Image.new('RGBA', (8 * C, 3 * C + 82 + 38), (0, 0, 0, 0))
def small(col, al, w, h, mode, low):   # shrink with the colours weighted by their alpha
  p = np.dstack([col * al[..., None], al * 255]).clip(0, 255).astype('uint8')
  p = np.asarray(Image.fromarray(p, 'RGBA').resize((w, h), mode)).astype(float); A = p[..., 3:]
  p[..., :3] = np.where(A > 0, p[..., :3] * 255 / np.maximum(A, 1), 0).clip(0, 255); p[A[..., 0] < low] = 0
  return p
def key(im, gold=False):   # take the magenta back out of every pixel
  a = np.asarray(im).astype(float); al = np.clip(1 - (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) / 250, 0, 1); al[al < .07] = 0
  c = ((a - (1 - al)[..., None] * np.array([255, 0, 255])) / np.maximum(al, .05)[..., None]).clip(0, 255)
  if gold:   # the pattern inside the garland and the sparks outside took on pink: back to gold
    h, w = al.shape; y, x = np.mgrid[:h, :w]; e = ((x - w / 2) / 101) ** 2 + ((y - h / 2) / 66) ** 2
    m = (e < 1) | (c[..., 2] > c[..., 1] + 4) & (c[..., 0] > 190); L = (c @ [.3, .59, .11] / 255)[..., None]
    c = np.where(m[..., None], (np.array([224, 140, 24]) * (1 - L) + np.array([255, 232, 140]) * L), c); al = np.where(e < 1, al ** 1.7, al)
  return c, al
for r in range(3):
  for c in range(8):
    x, y = c * 168, (127, 378, 630)[r]; a = np.asarray(fw.crop((x + 3, y - 81, x + 165, y + 81))).astype(float); al = np.clip((a.max(-1) - 26) / 150, 0, 1)
    out.paste(Image.fromarray(small((a / np.maximum(al, .35)[..., None]).clip(0, 255), al, C - 2, C - 2, Image.BOX, 14).astype('uint8'), 'RGBA'), (c * C + 1, r * C + 1))
def put(k, w, h, at):
  p = small(*k, w, h, Image.LANCZOS, 20); p[..., 3] = np.where(p[..., 3] > 205, 255, p[..., 3]); out.paste(Image.fromarray(p.astype('uint8'), 'RGBA'), at)
for i in range(4): put(key(rg.crop((i * 336 + 6, 146, i * 336 + 330, 386)), True), 110, 82, (i * 110, 3 * C))
for i in range(6):
  x, y = i * 224 + 4, 446; al = key(rg.crop((x, y, x + 216, 660)))[1]; ys, xs = np.where(al > .5); x += (xs.min() + xs.max()) // 2; y += (ys.min() + ys.max()) // 2
  put(key(rg.crop((x - 64, y - 72, x + 64, y + 72))), 32, 36, (i * 32, 3 * C + 82))
out.save('public/assets/pass/fair.webp', 'WEBP', quality=90, alpha_quality=100, method=6)
