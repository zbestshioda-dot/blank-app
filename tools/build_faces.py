#!/usr/bin/env python3
"""Face styles players pick (user art 19 Dec: tools/art_src/newchar/faces0..2.jpg, 8 rows × [features | side head | front head]).
Cuts the features off each bald head (same way as build_newchar_face.py) into one atlas row per view:
public/assets/newchar/faces_<front|side>.webp, cell 48, index 0 = the original 'normal' face (face_<view>.webp cell 0),
then faces0 rows 1-8 (free at character creation), faces1, faces2 (sold at the hair salon). Usage: python3 tools/build_faces.py"""
from PIL import Image; import numpy as np, json
from scipy import ndimage as nd
import importlib.util
sp = importlib.util.spec_from_file_location('bf', 'tools/build_newchar_face.py'); bf = importlib.util.module_from_spec(sp); sp.loader.exec_module(bf)
OUT = 'public/assets/newchar'; CELL = 48; SIZE = {'front': (52, 48), 'side': (41, 39)};   # cells made at the frames' own face box size: drawn 1:1, crisp
BG = np.array([197, 22, 88])
def cut(c, m, view, k):
  CW, CH = SIZE[view]   # c: crop around one head; m: its fg; k: scale vs face.jpg (erosion depth)
  h, box = bf.head(c, m)
  if view == 'side':
    w = h.sum(1); top = box[1]; widest = w.max(); y = next((y for y in range(top + (box[3] - top) // 2, box[3]) if w[y] < widest * .55), box[3]); box = (box[0], box[1], box[2], y)
  inner = nd.binary_erosion(h, iterations=max(4, round(13 * k))); T = bf.tones(c, inner, box)
  d = np.min(np.sqrt(((c[:, :, None, :] - T[None, None]) ** 2).sum(-1)), 2); feat = inner & (d > 34)
  x0, _, x1, _ = box
  if view == 'side':
    feat[:, int(x0 + (x1 - x0) * .52):] = False; feat[int(box[1] + (box[3] - box[1]) * .84):, int(x0 + (x1 - x0) * .3):] = False
  else:
    feat[:, :int(x0 + (x1 - x0) * .15)] = False; feat[:, int(x1 - (x1 - x0) * .15):] = False
  feat = nd.binary_opening(feat, iterations=1) | (feat & (c.mean(2) < 110))
  lb, n = nd.label(feat); sz = nd.sum(feat, lb, range(1, n + 1)); feat = np.isin(lb, 1 + np.where(sz >= 8)[0])
  # soft edges: an edge pixel is part skin, so it gets part alpha and the skin taken out of its colour (no pale ring on dark
  # skin tones; the game's own skin shows through); resized premultiplied so nothing outside bleeds in
  near = nd.binary_dilation(feat, iterations=1) & inner; tn = T[np.argmin(np.sqrt(((c[:, :, None, :] - T[None, None]) ** 2).sum(-1)), 2)]
  al = np.where(feat & (c.mean(2) < 110), 1., np.clip((d - 20) / 75, 0, 1)) * near
  col = np.clip((c - (1 - al[..., None]) * tn) / np.maximum(al, .05)[..., None], 0, 255)
  sl = (slice(box[1], box[3]), slice(box[0], box[2])); pm = col[sl] * al[sl][..., None]
  R = lambda x: np.array(Image.fromarray(x.astype(np.float32), 'F').resize((CW, CH), Image.LANCZOS))
  A2 = np.clip(R(al[sl]), 0, 1); rgb = np.dstack([R(pm[..., i]) for i in range(3)]) / np.maximum(A2, 1e-3)[..., None]
  A2 = np.where(A2 >= .18, 1., 0.)   # hard pixel edges like the body
  return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), A2 * 255]).astype(np.uint8), 'RGBA')
def first(view):   # face 0 = the original normal face (48 px cell), resized premultiplied, hard edges
  a = np.array(Image.open(f'{OUT}/face_{view}.webp').convert('RGBA').crop((0, 0, CELL, CELL))).astype(np.float32); al = a[..., 3] / 255
  R = lambda x: np.array(Image.fromarray(x, 'F').resize(SIZE[view], Image.LANCZOS)); A2 = np.clip(R(al), 0, 1)
  rgb = np.dstack([R(a[..., i] * al) for i in range(3)]) / np.maximum(A2, 1e-3)[..., None]
  return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.where(A2 >= .18, 255, 0)]).astype(np.uint8), 'RGBA')
cells = {'front': [first('front')], 'side': [first('side')]}
for s in range(3):
  im = np.array(Image.open(f'tools/art_src/newchar/faces{s}.jpg').convert('RGB')).astype(int); W = im.shape[1]
  fg = np.sqrt(((im - BG) ** 2).sum(-1)) > 70; lab, n = nd.label(fg); sl = nd.find_objects(lab)
  heads = [s_ for s_ in sl if s_[0].stop - s_[0].start > 100 and (s_[1].start + s_[1].stop) / 2 > W / 3]
  heads.sort(key=lambda t: (round(t[0].start / 150), t[1].start)); assert len(heads) == 16, (s, len(heads))
  for r in range(8):
    for view, hs in (('side', heads[2 * r]), ('front', heads[2 * r + 1])):
      y0, y1, x0, x1 = hs[0].start - 4, hs[0].stop + 4, hs[1].start - 4, hs[1].stop + 4
      k = (hs[0].stop - hs[0].start) / 229
      cells[view].append(cut(im[y0:y1, x0:x1], fg[y0:y1, x0:x1], view, k))
for view, cs in cells.items():
  cw, ch = SIZE[view]; sh = Image.new('RGBA', (cw * len(cs), ch * 2))   # row 2 = blush only (white + alpha): the game tints it per skin tone, see-through
  for i, c in enumerate(cs):
    a = np.array(c).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]; mx = a[..., :3].max(-1); mn = a[..., :3].min(-1)
    sat = (mx - mn) / np.maximum(mx, 1); hu = np.where(mx == mn, 0, 60 * (g - b) / np.maximum(mx - mn, 1))
    yy, xx = np.mgrid[:ch, :cw]; side = (xx < cw * .4) | (xx > cw * .6) if view == 'front' else (xx < cw * .5)
    pk = (a[..., 3] > 0) & (r == mx) & (a[..., :3].mean(-1) > 115) & (sat > .1) & (sat < .62) & (hu < 30) & (hu > -40)   # light pinks / skin-ish
    bp = (a[..., 3] > 0) & (r == mx) & (a[..., :3].mean(-1) > 90) & (sat > .15) & (hu < 22) & (hu > -55)   # pinks incl. hot pink
    bl = bp & side & (yy > ch * .56) & (yy < ch * .86)   # cheeks = blush
    mo = (pk | bp) & ~side & (yy > ch * .62) if view == 'front' else (pk | bp) & (yy > ch * .7) & (xx < cw * .6) & ~bl   # the mouth stays
    bl = nd.binary_dilation(bl, iterations=1) & ((a[..., 3] == 0) | pk | bp) & side & (yy > ch * .5) & (yy < ch * .9)
    f = a.copy(); f[..., 3][(pk & ~mo) | bl] = 0   # (other light pinks = old skin stuck to the eyes/brows: gone)
    sh.paste(Image.fromarray(f.astype(np.uint8), 'RGBA'), (i * cw, 0))
    ov = np.zeros((ch, cw), bool)   # one neat oval per cheek, centred where the art had its blush
    for half in ((xx < cw * .5), (xx >= cw * .5)):
      ys_, xs_ = np.where(bl & half)
      if len(ys_) >= 3: ov |= ((xx - xs_.mean()) / (cw * .085)) ** 2 + ((yy - ys_.mean()) / (ch * .055)) ** 2 <= 1
    w_ = np.zeros_like(a); w_[..., :3] = 255; w_[..., 3] = np.where(ov, 255, 0); sh.paste(Image.fromarray(w_.astype(np.uint8), 'RGBA'), (i * cw, ch))
  sh.save(f'{OUT}/faces_{view}.webp', lossless=True)
print('ok', len(cells['front']))
