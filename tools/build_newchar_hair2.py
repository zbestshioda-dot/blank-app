#!/usr/bin/env python3
"""6 more hair styles (user art 20 Dec, tools/art_src/newchar/hair2.jpg): 6 rows (styles) × front/back/side, light grey, on #C51658,
with a thin head outline drawn under the hair. The outline gives the head box, so no hand fit is needed:
front: chin = lowest outline point at the middle, width = outline width; side: face front = outline's left edge;
back: same chin row as the front (neck ticks line up). Out: hair_<style>.webp (cell 96, head box x 24..72) + adds them to hair.json."""
from PIL import Image; import numpy as np, json
from scipy import ndimage as nd
SRC = 'tools/art_src/newchar/hair2.jpg'; OUT = 'public/assets/newchar'; BG = np.array([197, 22, 87])
STYLES = ['pony', 'wavy', 'swept', 'odango', 'afro', 'topknot']; VIEWS = ['front', 'back', 'side']
CELL, HX0, HY0, HW = 128, 40, 44, 48; RH = .8; HEADW = 248   # cell 128: room for ponytails; one head size in the art (ear to ear, source px); body head h = .8 w, side w = .86 front
im = np.array(Image.open(SRC).convert('RGB')).astype(int); H_, W_ = im.shape[:2]; cw, ch = W_ // 3, H_ // 6
d = np.sqrt(((im - BG) ** 2).sum(-1)); fg = d > 70; lum = im.mean(-1)
rs = fg.sum(1) > 0; edges = np.flatnonzero(np.diff(np.r_[0, rs.astype(int), 0])); BANDS = [(a - 10, b + 10) for a, b in zip(edges[::2], edges[1::2]) if b - a > 100]   # rows are found by the empty gaps (not equal sixths)
assert len(BANDS) == 6, BANDS; ch = max(b - a for a, b in BANDS)
meta = json.load(open(f'{OUT}/hair.json'))
def parts(r, c):
  y0 = BANDS[r][0]; sl = (slice(y0, y0 + ch), slice(c * cw, c * cw + cw)); f = fg[sl]; L = lum[sl]
  light = f & (L > 135); lb, n = nd.label(light); sz = np.bincount(lb.ravel())[1:]; light = np.isin(lb, np.where(sz > 300)[0] + 1)
  hair = nd.binary_fill_holes(nd.binary_dilation(light, iterations=3) & f) | light
  dark = f & ~nd.binary_dilation(hair, iterations=3) & (L < 120);   # (the hair's own outline hugs the hair: only lines away from it are the head)
  lb, n = nd.label(dark); sz = np.bincount(lb.ravel())[1:]; dark = np.isin(lb, np.where(sz > 15)[0] + 1)
  return sl, hair, dark
boxes = {}
for r, st in enumerate(STYLES):
  sl, hair, dark = parts(r, 0); ys, xs = np.where(dark); cx = (xs.min() + xs.max()) / 2
  mid = dark[:, int(cx) - 5:int(cx) + 6]; chin = np.where(mid.any(1))[0].max()
  jaw = dark[chin - 45:chin + 1]; cols = np.where(jaw.any(0))[0]; cxf = (cols.max() + cols.min()) / 2; Wf = HEADW   # (the jaw curve is symmetric: its middle = the head's)
  neck_f = ys.max()
  boxes[st] = {'front': (cxf, chin - RH * Wf / 2, Wf)}
  sl, hair, dark = parts(r, 1); ys, xs = np.where(dark)
  boxes[st]['back'] = ((xs.min() + xs.max()) / 2, chin + (ys.max() - neck_f) - RH * Wf / 2, Wf)
  sl, hair, dark = parts(r, 2); ys, xs = np.where(dark); Ws = Wf * .86
  upper = dark[:ys.max() - int(.15 * Wf)]; uys, uxs = np.where(upper)
  chin_s = chin + (ys.max() - neck_f)
  boxes[st]['side'] = (uxs.min() + Ws / 2, chin_s - RH * Wf / 2, Ws)
for r, st in enumerate(STYLES):
  sheet = Image.new('RGBA', (CELL * 3, CELL)); meta['k'][st] = {}
  for c, view in enumerate(VIEWS):
    sl, hair, dark = parts(r, c); src = im[sl]; dd = d[sl]
    a = (np.clip((dd - 55) / 50, 0, 1) * hair * 255).astype(np.uint8)
    rgba = Image.fromarray(np.dstack([src.astype(np.uint8), a]), 'RGBA')
    hcx, hcy, hw = boxes[st][view]; k = HW / hw
    big = rgba.resize((round(cw * k), round(ch * k)), Image.LANCZOS); aa = np.array(big); aa[..., 3] = np.where(aa[..., 3] >= 110, 255, 0); big = Image.fromarray(aa, 'RGBA')
    cell = Image.new('RGBA', (CELL, CELL)); cell.alpha_composite(big, (round(HX0 + HW / 2 - hcx * k), round(HY0 + HW / 2 - hcy * k))) if False else cell.paste(big, (round(HX0 + HW / 2 - hcx * k), round(HY0 + HW / 2 - hcy * k)), big)
    meta['k'][st][view] = k; sheet.paste(cell, (c * CELL, 0))
  meta['side'][st] = {'ear': [HX0 + HW * .62, HY0 + HW * .62], 'front': HX0}
  sheet.save(f'{OUT}/hair_{st}.webp', lossless=True)
  if st not in meta['styles']: meta['styles'].append(st)
json.dump(meta, open(f'{OUT}/hair.json', 'w'))
fit = json.load(open(f'{OUT}/fit.json'))
NEW_FIT = [0.0, 2.3, 1.15]   # (user 20 Dec: 2 px lower, as big as the old styles; dy in head-box units ≈ .86 sheet px)
for st in STYLES: fit['hair'][st] = {v: list(NEW_FIT) for v in VIEWS}
json.dump(fit, open(f'{OUT}/fit.json', 'w'))
print('ok', {s: [round(b[v][2]) for v in VIEWS] for s, b in boxes.items()})
