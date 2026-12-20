#!/usr/bin/env python3
"""6 more hair styles (user art 20 Dec, tools/art_src/newchar/hair2.jpg): 6 rows (styles) × front/back/side, light grey, on #C51658,
with a thin head outline drawn under the hair. The outline gives the head box, so no hand fit is needed:
front: chin = lowest outline point at the middle, width = outline width; side: face front = outline's left edge;
back: same chin row as the front (neck ticks line up). Out: hair_<style>.webp (cell 96, head box x 24..72) + adds them to hair.json."""
from PIL import Image; import numpy as np, json
from scipy import ndimage as nd
SRC = 'tools/art_src/newchar/hair2.jpg'; OUT = 'public/assets/newchar'; BG = np.array([197, 22, 87])
STYLES = ['pony', 'wavy', 'swept', 'odango', 'afro', 'topknot']; VIEWS = ['front', 'back', 'side']
CELL, HX0, HY0, HW = 128, 40, 44, 48   # cell 128: room for ponytails (same as build_newchar_hair.py)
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
# 👂 ear-anchored (user 20 Dec): each style is placed so its ears land on the body's ears, then made 1.15× bigger ABOUT the ear
# (body.jpg, tools/fit_newchar.py heads: front/back box = ear to ear 220 px, ears 72% down; side box 188 wide, ear +28.6/+46 px from the box centre, face front −94)
EAR_SRC = 240; EAR_UP = 80            # source art: ear to ear (px) and how far above the chin the ears are (same head for all six)
BODY_EAR = {'front': (0.0, 38.1, 220), 'back': (0.0, 38.1, 220), 'side': (28.6, 46.0, 188)}   # ear offset from the head box centre (body px), box width
SIDE_EAR_X = 122.6                    # side: ear − face front (body px)
GROW = 1.15
s_b = 220 / EAR_SRC                   # source px → body px
anchors = {}
for r, st in enumerate(STYLES):
  sl, hair, dark = parts(r, 0); ys, xs = np.where(dark); cx = (xs.min() + xs.max()) / 2
  mid = dark[:, int(cx) - 5:int(cx) + 6]; chin = np.where(mid.any(1))[0].max()
  jaw = np.where(dark[chin - 45:chin + 1].any(0))[0]; bot = np.where(dark[chin - 4:chin + 1])[1]
  cxf = (jaw.min() + jaw.max()) / 2 if jaw.max() - jaw.min() > 140 else bot.mean(); neck_f = ys.max()   # middle of the jaw, or of the chin's lowest point when a strand hides one side (pony)
  anchors[st] = {'front': (cxf, chin - EAR_UP)}
  sl, hair, dark = parts(r, 1); ys, xs = np.where(dark)
  hy_, hx_ = np.where(hair); up_ = hair[hy_.min():hy_.min() + (hy_.max() - hy_.min()) * 2 // 5]; uc = np.where(up_.any(0))[0]   # back: the hair's own middle (neck ticks can hide under long hair: wavy)
  anchors[st]['back'] = ((uc.min() + uc.max()) / 2, chin - EAR_UP + (ys.max() - neck_f))
  sl, hair, dark = parts(r, 2); ys, xs = np.where(dark); upper = dark[:ys.max() - int(.15 * EAR_SRC)]; uys, uxs = np.where(upper)
  anchors[st]['side'] = (uxs.min() + SIDE_EAR_X / s_b, chin - EAR_UP + (ys.max() - neck_f))
for r, st in enumerate(STYLES):
  sheet = Image.new('RGBA', (CELL * 3, CELL)); meta['k'][st] = {}
  for c, view in enumerate(VIEWS):
    sl, hair, dark = parts(r, c); src = im[sl]; dd = d[sl]
    a = (np.clip((dd - 55) / 50, 0, 1) * hair * 255).astype(np.uint8)
    rgba = Image.fromarray(np.dstack([src.astype(np.uint8), a]), 'RGBA')
    ex, ey = anchors[st][view]; bx, by, bw = BODY_EAR[view]
    k = s_b * HW / bw * GROW                                      # source px → cell px
    tx, ty = HX0 + HW / 2 + bx * HW / bw, HY0 + HW / 2 + by * HW / bw   # where the ear goes in the cell
    big = rgba.resize((round(cw * k), round(ch * k)), Image.LANCZOS); aa = np.array(big); aa[..., 3] = np.where(aa[..., 3] >= 110, 255, 0); big = Image.fromarray(aa, 'RGBA')
    cell = Image.new('RGBA', (CELL, CELL)); cell.paste(big, (round(tx - ex * k), round(ty - ey * k)), big)
    if np.array(cell)[[0, -1], :, 3].any() or np.array(cell)[:, [0, -1], 3].any(): print('NB: cut at the cell edge', st, view)
    meta['k'][st][view] = k; sheet.paste(cell, (c * CELL, 0))
  meta['side'][st] = {'ear': [HX0 + HW * .62, HY0 + HW * .62], 'front': HX0}
  sheet.save(f'{OUT}/hair_{st}.webp', lossless=True)
  if st not in meta['styles']: meta['styles'].append(st)
json.dump(meta, open(f'{OUT}/hair.json', 'w'))
fit = json.load(open(f'{OUT}/fit.json'))
NEW_FIT = [0.0, 2.3, 1.0]   # (user 20 Dec: 2 px lower; size is in the cells (GROW); dy in head-box units ≈ .86 sheet px)
for st in STYLES: fit['hair'][st] = {v: list(NEW_FIT) for v in VIEWS}
json.dump(fit, open(f'{OUT}/fit.json', 'w'))
print('ok')
