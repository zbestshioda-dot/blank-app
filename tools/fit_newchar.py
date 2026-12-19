#!/usr/bin/env python3
"""Fit the new character's face + hair layers onto the new body's head, by shape (not by eye).
Canvas = 96×96 'head cell' where the body's head box maps to x 24..72, y 36..84 (same as the hair cells).
Face: scale/shift the bald preview head the face was cut from until it overlaps the body's head best (IoU).
Hair: scale/shift until it covers the top of the head and the back of the head, keeps off the eyes, and stays small.
Writes public/assets/newchar/fit.json: {face:{view:[dx,dy,sx,sy]}, hair:{style:{view:[dx,dy,s]}}} in cell px.
Hand fixes: put them in tools/art_src/newchar/fit_hand.json (same shape, ADDED on top); rerun."""
from PIL import Image; import numpy as np, json, os
from scipy import ndimage as nd
A = 'public/assets/newchar'; Z = 4; N = 96 * Z
HB = (24, 36, 72, 84)
def body_heads():
  im = np.array(Image.open('tools/art_src/newchar/body.jpg').convert('RGB')).astype(int)
  fg = np.sqrt(((im - np.array([197, 22, 88])) ** 2).sum(-1)) > 70; fg[:, :330] = False
  lab, n = nd.label(fg); sl = nd.find_objects(lab)
  big = sorted([(i + 1, s) for i, s in enumerate(sl) if s[0].stop - s[0].start > 200], key=lambda t: (t[1][0].start // 200, t[1][1].start))
  out = {}
  for view, i in (('front', 0), ('back', 3), ('side', 6)):
    k, s = big[i]; m = nd.binary_fill_holes(lab[s] == k); w = m.sum(1); ys = np.where(w > 0)[0]; top = ys[0]
    widest = w[top:top + int(len(ys) * .5)].max(); neck = next(y for y in range(top + int(len(ys) * .25), ys[-1]) if w[y] < widest * .6)
    cols = np.where(m[top:neck].any(0))[0]; x0, x1 = cols[0], cols[-1] + 1
    out[view] = to_canvas(m.astype(np.uint8) * 255, (x0, top, x1, neck))
    if view == 'side': out['side_a'] = side_anchor(im[s], m, (x0, top, x1, neck))
    out.setdefault('hw', {})[view] = x1 - x0   # head box width in sheet px
  return out
def side_anchor(rgb, mask, box):   # returns (ear x, ear y, front x) in cell px
  x0, y0, x1, y1 = box; w, h = x1 - x0, y1 - y0; inner = nd.binary_erosion(mask, iterations=max(2, w // 25))
  yy, xx = np.mgrid[0:mask.shape[0], 0:mask.shape[1]]
  dark = inner & (rgb.mean(2) < 110) & (xx > x0 + w * .5) & (xx < x0 + w * .85) & (yy > y0 + h * .45) & (yy < y0 + h * .92)
  ys, xs = np.where(dark); ex, ey = xs.mean(), ys.mean()
  row = mask[int(y0 + h * .45)]; fx = np.where(row)[0].min()
  cx = lambda x: HB[0] + (x - x0) / w * (HB[2] - HB[0]); cy = lambda y: HB[1] + (y - y0) / h * (HB[3] - HB[1])
  return cx(ex), cy(ey), cx(fx)
def to_canvas(mask, box):   # mask (any size) whose head box is `box` → N×N canvas bool
  x0, y0, x1, y1 = box; kx = (HB[2] - HB[0]) * Z / (x1 - x0); ky = (HB[3] - HB[1]) * Z / (y1 - y0)
  img = Image.fromarray(mask).resize((max(1, round(mask.shape[1] * kx)), max(1, round(mask.shape[0] * ky))), Image.NEAREST)
  c = Image.new('L', (N, N)); c.paste(img, (round(HB[0] * Z - x0 * kx), round(HB[1] * Z - y0 * ky))); return np.array(c) > 127
def warp(mask, dx, dy, sx, sy):   # scale about the head box centre, then shift (cell px)
  cx, cy = (HB[0] + HB[2]) / 2 * Z, (HB[1] + HB[3]) / 2 * Z
  img = Image.fromarray(mask.astype(np.uint8) * 255).transform((N, N), Image.AFFINE, (1 / sx, 0, cx - (cx + dx * Z) / sx, 0, 1 / sy, cy - (cy + dy * Z) / sy), Image.NEAREST)
  return np.array(img) > 127
def face_heads():   # the bald preview heads the faces were cut from, in face-cell space (head box = whole cell)
  from build_newchar_face import ROWS, COLS, head, fg as ffg
  out = {}
  for view, (cx0, cx1) in COLS.items():
    y0, y1 = ROWS[0]; h, box = head(None, ffg[y0:y1, cx0:cx1])
    if view == 'side':
      w = h.sum(1); top = box[1]; widest = w.max(); cut = next((y for y in range(top + (box[3] - top) // 2, box[3]) if w[y] < widest * .55), box[3]); box = (box[0], box[1], box[2], cut)
    out[view] = to_canvas(h.astype(np.uint8) * 255, box)
    if view == 'side':
      from build_newchar_face import im as fim
      out['side_a'] = side_anchor(fim[y0:y1, cx0:cx1], h, box)
  return out
def search(score, rng):
  best = None
  for a in rng[0]:
    for b in rng[1]:
      for c in rng[2]:
        for d in rng[3]:
          s = score(a, b, c, d)
          if best is None or s > best[0]: best = (s, a, b, c, d)
  return best
if __name__ == '__main__':
  import sys; sys.path.insert(0, 'tools')
  B = body_heads(); F = face_heads(); fit = {'face': {}, 'hair': {}}
  hand = json.load(open('tools/art_src/newchar/fit_hand.json')) if os.path.exists('tools/art_src/newchar/fit_hand.json') else {}
  HS = hand.get('hair_scale', 1); HS = HS if isinstance(HS, dict) else {'front': HS, 'back': HS, 'side': HS}
  hx0, hy0, hx1, hy1 = [v * Z for v in HB]; hw, hh = hx1 - hx0, hy1 - hy0
  for view in ('front',):
    b = B[view]
    def sc(dx, dy, sx, sy):
      m = warp(F[view], dx, dy, sx, sy); return (m & b).sum() / (m | b).sum()
    r = search(sc, (np.arange(-4, 4.1, 1), np.arange(-4, 4.1, 1), np.arange(.85, 1.16, .05), np.arange(.85, 1.16, .05)))
    r = search(sc, (np.arange(r[1] - 1, r[1] + 1.01, .25), np.arange(r[2] - 1, r[2] + 1.01, .25), np.arange(r[3] - .04, r[3] + .041, .02), np.arange(r[4] - .04, r[4] + .041, .02)))
    fit['face'][view] = [round(float(v), 3) for v in r[1:]]; print('face', view, 'IoU %.3f' % r[0], fit['face'][view])
  C0 = ((HB[0] + HB[2]) / 2, (HB[1] + HB[3]) / 2)
  def by_ear(a_src, a_dst):   # uniform scale from ear↔front distance, ear lands on ear → [dx, dy, s, s]
    s = (a_dst[0] - a_dst[2]) / (a_src[0] - a_src[2]); return [round(a_dst[0] - C0[0] - (a_src[0] - C0[0]) * s, 3), round(a_dst[1] - C0[1] - (a_src[1] - C0[1]) * s, 3), round(s, 3), round(s, 3)]
  fit['face']['side'] = by_ear(F['side_a'], B['side_a']); print('face side by ear', fit['face']['side'], 'body', B['side_a'], 'face', F['side_a'])
  H = json.load(open(f'{A}/hair.json')); C = H['cell']
  for st in H['styles']:
    fit['hair'][st] = {}
    for vi, view in enumerate(H['views']):
      b = B[view]; hair = np.array(Image.open(f'{A}/hair_{st}.webp').crop((vi * C, 0, vi * C + C, C)).getchannel('A').resize((N, N), Image.NEAREST)) > 127
      ys, xs = np.mgrid[0:N, 0:N]; rel_y = (ys - hy0) / hh; rel_x = (xs - hx0) / hw
      if view == 'front': top = b & (rel_y < .36); eye = b & (rel_y > .44) & (rel_y < .8) & (rel_x > .22) & (rel_x < .78)
      elif view == 'back': top = b & (rel_y < .78); eye = np.zeros_like(b)
      else: top = b & ((rel_y < .36) | ((rel_x > .52) & (rel_y < .7))); eye = b & (rel_y > .44) & (rel_y < .8) & (rel_x < .5)
      def sc(dx, dy, s, _):
        m = warp(hair, dx, dy, s, s); return (m & top).sum() / top.sum() - .6 * (m & eye).sum() / max(1, eye.sum()) - .6 * abs(np.log(s)) - .012 * (abs(dx) + abs(dy))
      r = search(sc, (np.arange(-6, 6.1, 1), np.arange(-8, 8.1, 1), np.arange(.85, 1.31, .05), [0]))
      r = search(sc, (np.arange(r[1] - 1, r[1] + 1.01, .5), np.arange(r[2] - 1, r[2] + 1.01, .5), np.arange(r[3] - .04, r[3] + .041, .02), [0]))
      fit['hair'][st][view] = [round(float(v), 3) for v in r[1:4]]; print('hair', st, view, '%.3f' % r[0], fit['hair'][st][view])
    a = H['side'][st]; fit['hair'][st]['side'] = by_ear((a['ear'][0], a['ear'][1], a['front']), B['side_a'])[:3]; print('hair', st, 'side by ear', fit['hair'][st]['side'])
    hs = hand.get('hair', {}).get(st, {}).get('side', [0, 0, 0]) if hand else [0, 0, 0]
    sideK = H['k'][st]['side'] * (fit['hair'][st]['side'][2] + hs[2]) * HS.get('side', 1) * B['hw']['side']   # sheet px per source px, side view
    for vi, view in enumerate(H['views'][:2]):   # front, back: same size as the side (user ask 19 Dec)
      s_fix = sideK / (H['k'][st][view] * B['hw'][view]) / HS.get(view, 1)
      b = B[view]; hair = np.array(Image.open(f'{A}/hair_{st}.webp').crop((vi * C, 0, vi * C + C, C)).getchannel('A').resize((N, N), Image.NEAREST)) > 127
      ys, xs = np.mgrid[0:N, 0:N]; rel_y = (ys - hy0) / hh; rel_x = (xs - hx0) / hw
      top = b & (rel_y < .36) if view == 'front' else b & (rel_y < .78)
      eye = b & (rel_y > .44) & (rel_y < .8) & (rel_x > .22) & (rel_x < .78) if view == 'front' else np.zeros_like(b)
      def sc(dx, dy, _, __):
        m = warp(hair, dx, dy, s_fix, s_fix); return (m & top).sum() / top.sum() - .6 * (m & eye).sum() / max(1, eye.sum()) - .012 * (abs(dx) + abs(dy))
      r = search(sc, (np.arange(-6, 6.1, .5), np.arange(-8, 8.1, .5), [0], [0]))
      fit['hair'][st][view] = [round(float(r[1]), 3), round(float(r[2]), 3), round(float(s_fix), 3)]; print('hair', st, view, 'size from side', fit['hair'][st][view])
  hand = 'tools/art_src/newchar/fit_hand.json'
  if os.path.exists(hand):
    hj = json.load(open(hand))
    for k in ('face', 'hair'):
      for a, v in hj.get(k, {}).items():
        if k == 'face': fit[k][a] = [x + y for x, y in zip(fit[k][a], v)]
        else:
          for view, t in v.items(): fit[k][a][view] = [x + y for x, y in zip(fit[k][a][view], t)]
    for st in fit['hair']:   # hair_scale: every hairstyle, every view, a bit bigger or smaller
      for view in fit['hair'][st]: fit['hair'][st][view][2] = round(fit['hair'][st][view][2] * (lambda h: h.get(view, 1) if isinstance(h, dict) else h)(hj.get('hair_scale', 1)), 3)
  json.dump(fit, open(f'{A}/fit.json', 'w')); print('ok')
