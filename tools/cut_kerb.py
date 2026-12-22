#!/usr/bin/env python3
"""🧱 Kerbs and the beach line (22 Dec): cuts the kerb stones out of the user's ground sheet into public/assets/kerb.webp.

  python3 tools/cut_kerb.py [preview.png]

Frames of F x F, one map tile each, two rows (every other tile, so the joints fall right):
  S  pavement with the road below it: the kerb's top and its dark face along the tile's foot
  E  road to the right · W road to the left · N road above: the kerb's top only
  R  a plaza's border stone toward the lawn (drawn for the top side, turned for the others)
  dSE dSW dNE dNW  road only on that diagonal: the little stone that joins the two kerbs
  A0..A3 / B0..B3  the beach (4 tiles before it repeats): wet sand on the last sand tile / foam on the first water tile, sea to the right
  G C Q B  where the lawn grows over its edge: first row = the lawn's shape (the game lays its own grass through it), second row = the dark rim and
         the shade under it. G lawn above bare earth · C lawn above and left of it (a round inner corner) · Q lawn below and left of a pond · B lawn below it
public/ground.js (paveEdges, bankDraw, lawnOver) puts them on the ground pieces.
"""
import os, sys
import numpy as np
from PIL import Image

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F = 96
IM = Image.open(os.path.join(R, 'tools', 'art_src', 'ground_sheet.jpg')).convert('RGB')
HS, HE = 33, 20   # how much of a tile's 96 px the kerb takes: along the foot, along the sides
blank = lambda: Image.new('RGBA', (F, F), (0, 0, 0, 0))
box = lambda x0, y0, x1, y1, w, h: IM.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS).convert('RGBA')
K = {}
for i in (0, 1):
  s = box(147 + 72 * i, 1379, 219 + 72 * i, 1415, F, HS); f = blank(); f.paste(s, (0, F - HS)); K['S', i] = f
  e = box(767, 1466 + 71 * i, 795, 1537 + 71 * i, HE, F); f = blank(); f.paste(e, (F - HE, 0)); K['E', i] = f
  K['W', i] = f.transpose(Image.FLIP_LEFT_RIGHT); K['N', i] = f.transpose(Image.ROTATE_90)
  # the same stone, a little slimmer, toward the lawn
  r = box(767, 1466 + 71 * i, 795, 1537 + 71 * i, 15, F); f = blank(); f.paste(r, (F - 15, 0)); K['R', i] = f.transpose(Image.ROTATE_90)
  for k, (a, b) in {'dSE': ('S', 'E'), 'dSW': ('S', 'W'), 'dNE': ('N', 'E'), 'dNW': ('N', 'W')}.items():   # only the square both strips share
    m = np.array(K[a, i])[..., 3] & np.array(K[b, i])[..., 3]; q = np.array(K[a, i]); q[..., 3] = m; K[k, i] = Image.fromarray(q)

# 🏖️ the beach line, drawn in the sheet's colours: 2 px "pixels", a gentle wave that repeats every 4 tiles
L = 4 * F // 2; y = np.arange(L); t = 2 * np.pi * y / L; rng = np.random.default_rng(7)
wave = lambda amps: sum(a * np.sin(n * t + p) for n, a, p in amps)
def grain(n): v = rng.random((L, n)); return (v + np.roll(v, 1, 0) + np.roll(v, 2, 0)) / 3   # little runs up and down
edge = np.round(F // 2 + 1 + wave([(1, 2.2, .4), (3, 1.8, 2.1), (7, 1.1, .9), (13, .8, 4)])).astype(int)         # where the foam ends on the sand side
wet = np.round(edge - 15 + wave([(2, 2.5, 1.7), (5, 1.6, 3.3), (11, .9, 0)])).astype(int)                       # how far the last wave wetted the sand
out = np.round(edge + 13 + wave([(2, 3, .2), (5, 1.6, 5), (9, 1.2, 1.1)])).astype(int)                          # a second thin line of foam on its way in
P = np.zeros((L, F, 4)); gr = grain(F)   # one row = 2 px: sand tile (48) + water tile (48)
for j in range(L):
  for x in range(F):
    if x < wet[j]: continue
    if x == wet[j]: c = (96, 80, 58, 70)                                         # the dark rim of the wet sand
    elif x < edge[j]: c = (104, 88, 64, 40 + 62 * (x - wet[j]) / (edge[j] - wet[j]))   # wet sand
    elif x < edge[j] + 3 + (gr[j, 3] > .55): c = (238, 243, 235, 235 if gr[j, x] > .3 else 150)   # foam
    elif x < out[j]: c = (178, 212, 200, 120 * (1 - (x - edge[j]) / 26) if gr[j, x] < .62 else 150)
    elif x < out[j] + 2 and gr[j, 9] > .42: c = (226, 238, 234, 170)              # the thin line, broken here and there
    else: c = (150, 205, 210, max(0, 70 * (1 - (x - edge[j]) / 40)))
    P[j, x] = c
P = np.asarray(Image.fromarray(np.clip(P, 0, 255).astype(np.uint8)).resize((F * 2, F * 4), Image.NEAREST))
# 🌿 lawn growing over bare earth and round a pond's lower corners, in the same 2 px "pixels"
H = F // 2; yy, xx = np.mgrid[0:H, 0:H] + .5
tufts = np.array([0, 1, 3, 4, 2, 0, 1, 2, 4, 5, 3, 1, 0, 2, 3, 1, 0, 1, 4, 3, 1, 2, 5, 4, 2, 0, 1, 3, 2, 0, 2, 4, 5, 2, 1, 0, 1, 3, 4, 2, 1, 0, 3, 2, 1, 4, 2, 1])
top = yy < 5 + tufts[None, :]
def round_corner(r, rag):   # lawn outside a quarter circle of radius r in the top-left corner, its rim a little ragged
  d = np.hypot(r - xx, r - yy); a = np.arctan2(r - yy, r - xx); return (xx < r) & (yy < r) & (d > r - rag * (1 + np.sin(a * 23)) / 2 - rag * (1 + np.sin(a * 41 + 1)) / 3)
SH = {'G': (top, (74, 50, 30)), 'C': (top | top.T | round_corner(27, 3), (74, 50, 30)), 'Q': (round_corner(40, 2.2)[::-1], (24, 78, 118)), 'B': ((yy < 1.6 + tufts[None, :] * .55)[::-1], (24, 78, 118))}
def grow(m): return m | np.pad(m, 1)[2:, 1:-1] | np.pad(m, 1)[:-2, 1:-1] | np.pad(m, 1)[1:-1, 2:] | np.pad(m, 1)[1:-1, :-2]
big = lambda a: Image.fromarray(a.astype(np.uint8)).resize((F, F), Image.NEAREST)
for k, (m, shade) in SH.items():
  a = np.zeros((H, H, 4)); a[m] = (255, 255, 255, 255); K[k, 0] = big(a)
  o = np.zeros((H, H, 4)); rim = m & grow(~m); g1 = grow(m) & ~m; g2 = grow(grow(m)) & ~grow(m); o[rim] = (72, 98, 40, 255); o[g1] = (*shade, 150); o[g2] = (*shade, 80)
  if k != 'C': o[:, 0] = np.where(m[:, :1], 0, o[:, 0]) if k == 'Q' else o[:, 0]
  K[k, 1] = big(o)

names = ['S', 'E', 'W', 'N', 'R', 'dSE', 'dSW', 'dNE', 'dNW']
extra = ['G', 'C', 'Q', 'B']
sheet = Image.new('RGBA', (F * (len(names) + 4 + len(extra)), F * 2), (0, 0, 0, 0))
for c, n in enumerate(names):
  for i in (0, 1): sheet.paste(K[n, i], (c * F, i * F))
for i in range(4):
  sheet.paste(Image.fromarray(P[i * F:(i + 1) * F, :F]), ((len(names) + i) * F, 0)); sheet.paste(Image.fromarray(P[i * F:(i + 1) * F, F:]), ((len(names) + i) * F, F))
for c, n in enumerate(extra):
  for i in (0, 1): sheet.paste(K[n, i], ((len(names) + 4 + c) * F, i * F))
OUT = os.path.join(R, 'public', 'assets', 'kerb.webp'); sheet.save(OUT, quality=90, method=6); print('kerb.webp', sheet.size, os.path.getsize(OUT) // 1024, 'KB')
if len(sys.argv) > 1:
  b = Image.new('RGBA', sheet.size, (106, 106, 104, 255)); b.alpha_composite(sheet); b.convert('RGB').save(sys.argv[1])
