#!/usr/bin/env python3
"""New character hair (user art 19 Dec, tools/art_src/newchar/hair.jpg): 4 styles × front/back/side, light grey (tinted in game).
Each view is fitted to a head box: out cell 96×96, the head box maps to x 24..72, y 36..84 (hair may spill 24 px round it).
FIT[style] = (head width / hair width, head top below hair top as a share of hair height, x shift as a share of hair width) per view.
Out: public/assets/newchar/hair_<style>.webp (3 cells: front, back, side) + hair.json."""
from PIL import Image; import numpy as np, json
from scipy import ndimage as nd
SRC = 'tools/art_src/newchar/hair.jpg'; OUT = 'public/assets/newchar'; BG = np.array([201, 22, 88])
STYLES = ['m_spiky', 'f_bob', 'm_wild', 'f_bun']; VIEWS = ['front', 'back', 'side']
CELL, HX0, HY0, HW = 128, 40, 44, 48   # (128: room for ponytails and long hair, 20 Dec)
FIT = {   # per view: (head w / hair w, head top offset / hair h, x shift / hair w)
  'm_spiky': [(.78, .27, 0), (.78, .18, 0), (.8, .22, -.04)],
  'f_bob':   [(.8, .15, 0), (.8, .08, 0), (.82, .12, -.02)],
  'm_wild':  [(.72, .3, 0), (.72, .22, 0), (.74, .26, -.04)],
  'f_bun':   [(.84, .33, 0), (.84, .27, 0), (.8, .31, -.06)],
}
# side view anchors in the source cell (576 px, read off the art): where the ear shows under the hair, and the hair's front edge at the forehead
SIDE_EAR = {'m_spiky': (295, 380), 'f_bob': (338, 375), 'm_wild': (305, 400), 'f_bun': (318, 415)}
SIDE_FRONT = {'m_spiky': 78, 'f_bob': 82, 'm_wild': 88, 'f_bun': 92}
im = np.array(Image.open(SRC).convert('RGB')).astype(int)
fg = np.sqrt(((im - BG) ** 2).sum(-1)) > 70
skin = (im[..., 0] > 200) & (im[..., 1] > 140) & (im[..., 1] < 215) & (im[..., 2] < 190) & (im[..., 0] - im[..., 2] > 50)   # ear bits showing under the hair
meta = {'cell': CELL, 'head': [HX0, HY0, HW], 'styles': STYLES, 'views': VIEWS, 'side': {}}
for r, st in enumerate(STYLES):
  sheet = Image.new('RGBA', (CELL * 3, CELL))
  for c, view in enumerate(VIEWS):
    y0, x0 = r * 576, c * 576; m = fg[y0:y0 + 576, x0:x0 + 576] & ~skin[y0:y0 + 576, x0:x0 + 576]
    lab, n = nd.label(m); sz = np.bincount(lab.ravel())[1:]; m = np.isin(lab, np.where(sz > 500)[0] + 1)
    d = np.sqrt(((im[y0:y0 + 576, x0:x0 + 576] - BG) ** 2).sum(-1)); a = np.clip((d - 60) / 60, 0, 1) * m
    ys, xs = np.where(m); bx0, by0, bx1, by1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    rgba = Image.fromarray(np.dstack([im[y0:y0 + 576, x0:x0 + 576].astype(np.uint8), (a * 255).astype(np.uint8)]), 'RGBA')
    rw, t, sx = FIT[st][c]; bw, bh = bx1 - bx0, by1 - by0
    hw = rw * bw; hx = (bx0 + bx1) / 2 + sx * bw - hw / 2; hy = by0 + t * bh   # head box (left, top, width) in the source
    k = HW / hw; img = rgba.resize((round(576 * k), round(576 * k)), Image.LANCZOS)
    cell = Image.new('RGBA', (CELL, CELL)); cell.paste(img, (round(HX0 - hx * k), round(HY0 - hy * k)), img)
    meta.setdefault('k', {}).setdefault(st, {})[view] = k   # source px → cell px
    if view == 'side': ex, ey = SIDE_EAR[st]; meta['side'][st] = {'ear': [round(HX0 - hx * k + ex * k, 2), round(HY0 - hy * k + ey * k, 2)], 'front': round(HX0 - hx * k + SIDE_FRONT[st] * k, 2)}
    if view == 'front':   # stray strand tips over the cheeks: the face below the brows stays clear
      a = np.array(cell); a[round(HY0 + HW * .55):HY0 + HW + 6, round(HX0 + HW * .24):round(HX0 + HW * .76), 3] = 0; cell = Image.fromarray(a, 'RGBA')
    sheet.paste(cell, (c * CELL, 0))
  if st == 'm_spiky': print('NB: m_spiky front was hand-cleaned (jaw strands): restore it from git after a rebuild')
  sheet.save(f'{OUT}/hair_{st}.webp', lossless=True)
json.dump(meta, open(f'{OUT}/hair.json', 'w'))
print('ok')
