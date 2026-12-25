#!/usr/bin/env python3
"""Put an outfit sheet (tools/art_src/newchar/<id>.jpg, same 6x3 layout as body.jpg) together with hair + face.
Hats (flag H): the hair is drawn under the hat: what differs from the bald body in the head area is 'hat', and the
hair only shows below the hat's lower edge in each column. M: no hair, no face.
Usage: python3 tools/compose_newchar.py <outfit id> <H|M|-> out.png"""
from PIL import Image; import numpy as np, sys
from scipy import ndimage as nd
src = open('tools/preview_newchar.py').read().split('fi = int(sys.argv[2])')[0]
argv = sys.argv; sys.argv = ['x', 'x']; G = {'__name__': 'pv'}; exec(src, G); sys.argv = argv
NOFACE = False; FACE_AT = None
BG = np.array([197, 22, 88]); TOP = 200; HAT_UP = .22; HAT_SCALE = 1.15   # empty rows added above the sheet: the top row's hair reaches past the picture's edge
def padtop(a, v): return np.concatenate([np.full((TOP,) + a.shape[1:], v, a.dtype), a])
G['im'] = padtop(G['im'], 0) + 0; G['im'][:TOP] = BG; G['lab'] = padtop(G['lab'], 0)
G['big'] = [(k, (slice(s[0].start + TOP, s[0].stop + TOP), s[1])) for k, s in G['big']]
A, FIT, FC, H, big = G['A'], G['FIT'], G['FC'], G['H'], G['big']
BODY = G['im']
RED = {'mnew', 'ajdang', 'swinter', 'kinder', 'skater', 'winter', 'martial', 'qipao', 'tangsuit', 'santa', 'chicken', 'redcoat', 'fhanbok', 'gala', 'royalking', 'devil', 'kitsune'}   # (the last five had see-through skirts, capes and shirts)
CREAM = {'ssummer', 'swinter', 'sautumn', 'kidstripe', 'kinder', 'mintkid', 'sailor', 'redcoat'}; PALE = False   # cream cloth sits close to the bare body's skin: there only what is peach itself (hue under 31) counts as skin
OSK = None   # skin-coloured fur or a mask's red cheeks: "looks like the bare body" is not skin there. Skin = peach inside these boxes of each row's cell: x0, y0, x1, y1 (+ columns, + highest hue)
UP2 = [(388, 188, 421, 227), (603, 188, 636, 227)]; NECK = (488, 155, 522, 238)
SKIN_AT = {
  'mnew': [[]] * 6, 'ajdang': [[]] * 6, 'jhong': [[]] * 6,   # real characters with their own face: no skin tone of the player's
  'bearkid': [[(425, 98, 600, 242), (425, 299, 460, 322), (566, 299, 600, 322, (0, 1)), (548, 281, 586, 314, (2,))], [(425, 300, 460, 322), (566, 300, 600, 322)],
    [(395, 95, 530, 242), (460, 283, 481, 312, (0,)), (505, 300, 536, 324, (1,)), (444, 279, 468, 314, (2,)), (541, 288, 575, 314, (2,))],
    [(425, 98, 600, 242), *UP2], UP2, [(395, 95, 530, 242), (531, 171, 569, 197, (0, 1, 2), 45)]],
  'smilemask': [[(425, 278, 475, 322), (548, 278, 600, 322)], [(422, 290, 444, 314), (574, 290, 602, 314)], [NECK, (440, 275, 485, 314, (0, 2)), (505, 298, 540, 322, (1,)), (535, 278, 575, 316, (2,))], UP2, UP2, [NECK, (531, 168, 572, 200)]]}
def own_skin(oid, im):
  if oid not in SKIN_AT: return None
  a = np.stack([nd.median_filter(im[..., i], size=5) for i in range(3)], -1).astype(float); mx, mn = a.max(-1), a.min(-1); c = np.maximum(mx - mn, 1); hue = 60 * (a[..., 1] - a[..., 2]) / c; sat = c / np.maximum(mx, 1)
  ok = (a[..., 0] == mx) & (mx > 150) & (sat > .1) & (sat < .5); m = np.zeros(ok.shape, bool)
  for r, boxes in enumerate(SKIN_AT[oid]):
    for x0, y0, x1, y1, *o in boxes:
      for k in (o[0] if o else range(3)):
        y = TOP + r * 1918 // 5; s = np.s_[y + y0:y + y1, k * 384 + x0:k * 384 + x1]; b = ok[s] & (hue[s] < (o[1] if len(o) > 1 else 28))
        if y1 - y0 > 100 and x1 - x0 > 100: lb, n = nd.label(nd.binary_opening(b, iterations=3)); b &= nd.binary_dilation(lb == 1 + np.argmax(nd.sum(lb > 0, lb, range(1, n + 1))), iterations=4); b = nd.binary_fill_holes(b)   # the hood's open face: one big patch
        m[s] |= b
  lb, n = nd.label(m); return np.isin(lb, 1 + np.where(nd.sum(m, lb, range(1, n + 1)) >= 20)[0])
def load(oid):
  global OSK, PALE; PALE = oid in CREAM
  im = np.array(Image.open(f'tools/art_src/newchar/{oid}.jpg').convert('RGB')).astype(int); im = padtop(im, 0); im[:TOP] = BG; OSK = own_skin(oid, im)
  d = np.sqrt(((im - BG) ** 2).sum(-1)); fg = d > 70
  if oid in RED:   # red clothes sit close to the magenta bg: keep them by their low blue
    fg |= nd.binary_fill_holes(fg | ((d > 25) & ((im[..., 1] > 40) | (im[..., 2] < 70)) & (im[..., 0] > 2 * im[..., 1])))
  return im, fg
def brow_cut(view, fi):   # face cell row where the eyes start (top of the biggest feature)
  a = np.array(Image.open(f'{A}/face_{"side" if view == "side" else "front"}.webp'))[:, fi * FC:fi * FC + FC, 3] > 0
  lb, n = nd.label(a); k = np.bincount(lb.ravel())[1:].argmax() + 1; return np.where((lb == k).any(1))[0][0]
def compose(oim, ofg, i, view, style, fi, flag, P=140):
  k, s = big[i]; _, (x0, y0, x1, y1) = G['body'](k, s)
  s2 = (slice(max(0, s[0].start - P), s[0].stop), slice(s[1].start - P, s[1].stop + P)); oy, ox = s[0].start - s2[0].start, P
  x0 += ox; x1 += ox; y0 += oy; y1 += oy
  arms = None
  if i >= 9:   # raised hands: the hands widen the head box, so take the size from the same walk frame
    _, (a0, b0, a1, b1) = G['body'](*big[i - 9]); hw, hh = a1 - a0, b1 - b0
    bm = np.zeros((s2[0].stop - s2[0].start, s2[1].stop - s2[1].start), bool); bm[oy:oy + s[0].stop - s[0].start, ox:ox + s[1].stop - s[1].start] = nd.binary_fill_holes(G['lab'][s] == k)
    xs = np.where(bm[y0:y0 + hh // 4].any(0))[0]; c0 = (xs[0] + xs[-1]) / 2; x0, x1, y1 = round(c0 - hw / 2), round(c0 + hw / 2), y0 + hh
    yy, xx = np.mgrid[:bm.shape[0], :bm.shape[1]]   # arms = body pixels beside the head (drawn back over the hair)
    arms = bm & (yy < y1 + hh // 3) & (((xx - c0) / (hw * .55)) ** 2 + ((yy - (y0 + y1) / 2) / (hh * .55)) ** 2 > 1.0)
    lb, n = nd.label(arms); arms = np.isin(lb, [v for v in np.unique(lb[y1:]) if v])   # (ears stay under the hair: only parts that reach down to the body)
  m = nd.binary_fill_holes(ofg[s2]); m[:max(0, oy - 40)] = False; lb, n = nd.label(m); sz_ = nd.sum(m, lb, range(1, n + 1)); m = np.isin(lb, 1 + np.where(sz_ >= 400)[0]); m &= ~np.isin(lb, [v for v in np.unique(np.r_[lb[:, 0], lb[:, -1]]) if v]); img = Image.fromarray(np.dstack([oim[s2].astype(np.uint8), (m * 255).astype(np.uint8)]), 'RGBA')
  lifted = hlayer = None
  if flag == 'H' and HAT_UP:   # lift the hat: bald head back where it sat, the hat drawn HAT_UP head-heights higher
    body = BODY[s2].astype(int); bfg = np.sqrt(((body - BG) ** 2).sum(-1)) > 70
    diff = nd.minimum_filter(np.sqrt(((oim[s2] - body) ** 2).sum(-1)), size=5)
    hat = ((diff > 40) | ~bfg) & m; hat[y1:] = False; pad = (x1 - x0) // 4; hat[:, :max(0, x0 - pad)] = False; hat[:, x1 + pad:] = False
    hat = nd.binary_opening(hat, iterations=2)
    raw = hat.copy(); raw[y0 + (y1 - y0) * 3 // 4:] = False
    lb, n = nd.label(hat); hat = np.isin(lb, [v for v in np.unique(lb[:y0 + (y1 - y0) // 3]) if v]); hat = nd.binary_fill_holes(nd.binary_dilation(hat, iterations=3)) & m
    hat[y1:] = False; first = np.argmax(hat, 0); raw &= hat.any(0); last = np.maximum(hat.shape[0] - 1 - np.argmax(hat[::-1], 0), np.where(raw.any(0), raw.shape[0] - 1 - np.argmax(raw[::-1], 0), 0)); yy = np.arange(hat.shape[0])[:, None]
    hat = (yy >= first) & (yy <= last) & hat.any(0) & m   # solid down each column (pale bits of the hat look like skin)
    oo = oim[s2].astype(float); omx = oo.max(-1); omn = oo.min(-1); osat = (omx - omn) / np.maximum(omx, 1); ohu = 60 * (oo[..., 1] - oo[..., 2]) / np.maximum(omx - omn, 1)
    sk_ = (oo[..., 0] == omx) & (omx > 175) & (osat > .12) & (osat < .5) & (ohu > -5) & (ohu < 34)   # the outfit's own forehead skin under the brim (it rose with the hat: a skin strip between brim and fringe)
    strip = np.zeros_like(hat)
    for c in np.where(hat.any(0))[0]:
      ys_ = np.where(hat[:, c])[0]; y_ = ys_.max()
      while y_ >= ys_.min() and sk_[y_, c]: strip[y_, c] = True; y_ -= 1
    a = np.array(img); hl = a.copy(); hl[..., 3][~(hat & ~strip)] = 0; ys, xs = np.where(hat & ~strip)
    a[..., :3][hat] = body[hat].astype(np.uint8); a[..., 3][hat] = np.where(bfg[hat], 255, 0); img = Image.fromarray(a, 'RGBA')
    bx, by = (xs.min() + xs.max()) / 2, ys.max(); hx0, hx1 = xs.min(), xs.max(); L = round((y1 - y0) * HAT_UP)
    def place(sx=1.0, ax=None):   # hat scaled HAT_SCALE (x also by sx about ax) round its bottom, lifted L
      sxx = HAT_SCALE * sx; ax = bx if ax is None else ax
      hb = Image.fromarray(hl, 'RGBA').resize((round(hl.shape[1] * sxx), round(hl.shape[0] * HAT_SCALE)), Image.LANCZOS)
      lay = Image.new('RGBA', img.size); lay.alpha_composite(hb, (round(ax - ax * sxx), round(by - by * HAT_SCALE - L))); return lay
    hlayer = place(); lifted = np.array(hlayer)[..., 3] > 100
  halo = None
  if flag == 'A':   # A = halo: cut it off the head, put it back floating above the hair
    body = BODY[s2].astype(int); diff = nd.minimum_filter(np.sqrt(((oim[s2] - body) ** 2).sum(-1)), size=3)
    h_ = (diff > 45) & m; h_[y0 + (y1 - y0) // 6:] = False; h_ = nd.binary_dilation(nd.binary_opening(h_, iterations=1), iterations=1) & m
    a = np.array(img); a[..., 3][~h_] = 0; halo = (Image.fromarray(a, 'RGBA'), h_); flag = 'X'
  if flag == 'X':   # hat taken off: put the bald body's head back where the hat was
    body = BODY[s2].astype(int); bfg = np.sqrt(((body - BG) ** 2).sum(-1)) > 70; lb, n = nd.label(bfg); bfg = np.isin(lb, 1 + np.where(nd.sum(bfg, lb, range(1, n + 1)) >= 400)[0])
    yy, xx = np.mgrid[:m.shape[0], :m.shape[1]]; pad = (x1 - x0) * .25
    keep = (yy < y1) & (yy >= oy - 40) & (xx > x0 - pad) & (xx < x1 + pad)
    a = np.array(img); a[..., :3][keep] = body[keep].astype(np.uint8); a[..., 3][keep] = np.where(bfg[keep], 255, 0); img = Image.fromarray(a, 'RGBA')
    flag = ''
  hw, hh = x1 - x0, y1 - y0; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; kx, ky = hw / 48, hh / 48
  hair = None; cover = None
  glass = None
  if flag == 'G':   # G = sunglasses: the outfit's own pixels on the head drawn over hair and face
    body = BODY[s2].astype(int); diff = nd.minimum_filter(np.sqrt(((oim[s2] - body) ** 2).sum(-1)), size=3)
    g = (diff > 45) & m; g[:max(0, y0 - (y1 - y0) // 8)] = False; g[y1:] = False
    g = nd.binary_opening(g, iterations=1); lb, n = nd.label(g); g = np.isin(lb, 1 + np.where(nd.sum(g, lb, range(1, n + 1)) >= 60)[0])
    g = nd.binary_dilation(g, iterations=1) & m; a = np.array(img); a[..., 3][~g] = 0; glass = Image.fromarray(a, 'RGBA'); cover = g; flag = ''
  if flag in ('K', 'O'):   # K = mask over the mouth (face hidden under it); O = hood + mask (hair only shows on bare head skin)
    body = BODY[s2].astype(int); diff = nd.minimum_filter(np.sqrt(((oim[s2] - body) ** 2).sum(-1)), size=5)
    cover = (diff > (45 if flag == 'K' else 90)) & m; cover[y1 + (y1 - y0) // 4:] = False; cover = nd.binary_dilation(nd.binary_opening(cover, iterations=2), iterations=2)
    bfg = np.sqrt(((body - BG) ** 2).sum(-1)) > 70; skin = bfg & ~cover; skin[y1:] = False
  global LAST, FACE_AT; hl_ = face_ = None; FACE_AT = None; bald = allow = hide_ = None   # bald: the frame with no hair; allow: where any hair style may show (tools/build_newchar.py col 0 / col 7)
  if flag not in ('M', 'O') and style:   # (O = hood: no hair at all)
    cell, (hx, hy, hwc) = H['cell'], H['head']; vi = H['views'].index(view); k2 = hw / hwc
    dx, dy, sc = FIT['hair'][style][view]; sz = round(cell * k2 * sc)
    hs = Image.open(f'{A}/hair_{style}.webp').crop((vi * cell, 0, vi * cell + cell, cell)).resize((sz, sz), Image.LANCZOS)
    layer = Image.new('RGBA', img.size); layer.alpha_composite(hs, (round(cx + dx * kx - (hx + hwc / 2) * k2 * sc), round(cy + dy * ky - (hy + hwc / 2) * k2 * sc)))
    if flag == 'H':   # hide the hair over and above the hat
      if lifted is not None:
        if view == 'side':   # side: stretch the hat back so it reaches the hair's back edge
          ha = np.array(layer)[..., 3] > 40; r0 = max(0, by - L - (y1 - y0) // 10); band = ha[r0:by - L + (y1 - y0) // 8]
          hc = np.where(lifted.any(0))[0]
          if band.any() and len(hc):
            hr = np.where(band.any(0))[0].max(); left = hc.min(); right = hc.max()
            if hr > right: hlayer = place(1 + (hr + 2 - right) / max(1, right - left), left / HAT_SCALE + bx - bx / HAT_SCALE); lifted = np.array(hlayer)[..., 3] > 100
        hat = lifted
      else:
        body = BODY[s2].astype(int); diff = np.sqrt(((oim[s2] - body) ** 2).sum(-1))
        diff = nd.minimum_filter(diff, size=5)   # (the sheets line up within ~2 px)
        hat = (diff > 90) & m; hat[y1:] = False; hat = nd.binary_opening(hat, iterations=2)
      cols = np.where(hat.any(0))[0]
      if len(cols):
        bot = np.full(hat.shape[1], -1); bot[cols] = [np.where(hat[:, c])[0].max() for c in cols]
        ex = (y1 - y0) // 6; bot[:cols[0]] = bot[cols[0]] + ex; bot[cols[-1] + 1:] = bot[cols[-1]] + ex   # past the hat's sides: same depth as its side edge
        yy = np.arange(hat.shape[0])[:, None]; hide = (yy <= bot[None, :]) | hat; hide_ = hide
        a = np.array(layer); a[..., 3][hide] = 0
        lb, n = nd.label(a[..., 3] > 0); sz_ = nd.sum(a[..., 3] > 0, lb, range(1, n + 1)); a[..., 3][np.isin(lb, 1 + np.where(sz_ < 60)[0])] = 0   # (stray strand bits beside the hat)
        layer = Image.fromarray(a, 'RGBA'); cover = nd.binary_dilation(hat, iterations=1)   # the face stays under the brim too
    if flag == 'O': a = np.array(layer); a[..., 3][~skin] = 0; layer = Image.fromarray(a, 'RGBA')
    bald = img.copy(); allow = np.ones(m.shape, bool) if hide_ is None else ~hide_
    img.alpha_composite(layer); hair = np.array(layer)[..., 3] > 40; hl_ = layer
    if arms is not None:
      a = np.array(bald); top = Image.fromarray(np.dstack([a[..., :3], np.where(arms, a[..., 3], 0).astype(np.uint8)]), 'RGBA'); img.alpha_composite(top); bald.alpha_composite(top); allow &= ~arms   # (from the bald frame: taken after the hair was on, the hands came out hair-grey under every other hair style)
  if halo is not None and halo[1].any():
    hm = halo[1]; cols = hm.any(0); ys = np.where(hm.any(1))[0]; ia = np.array(img)[..., 3] > 40; ia[ys.max() + 1:] = ia[ys.max() + 1:]
    top = np.where(ia[:, cols].any(1) & ~hm.any(1))[0]; top = top[top < y0 + (y1 - y0) // 2]
    up = max(0, ys.max() - (top.min() if len(top) else ys.max()) + 3 + (y1 - y0) // 12)
    lay = Image.new('RGBA', img.size); lay.alpha_composite(halo[0], (0, -up)); img.alpha_composite(lay)
    if bald is not None: bald.alpha_composite(lay); allow &= np.array(lay)[..., 3] <= 40
  if hlayer is not None:
    img.alpha_composite(hlayer)
    if bald is not None: bald.alpha_composite(hlayer); allow &= np.array(hlayer)[..., 3] <= 40
    if cover is None: cover = nd.binary_dilation(lifted, iterations=1)
  if flag != 'M' and view != 'back':
    dx, dy, sx, sy = FIT['face'][view]; w2, h2 = round(hw * sx), round(hh * sy)
    f = Image.open(f'{A}/face_{"side" if view == "side" else "front"}.webp').crop((fi * FC, 0, fi * FC + FC, FC)).resize((w2, h2), Image.LANCZOS)
    px, py = round(cx - w2 / 2 + dx * kx), round(cy - h2 / 2 + dy * ky)
    if hair is not None:   # brows stay under the fringe: face rows above the eyes are hidden where hair is
      cut = round(brow_cut(view, fi) * h2 / FC); fa = np.array(f); H2, W2 = hair.shape
      for yy in range(min(cut, h2)):
        Y = py + yy
        if 0 <= Y < H2:
          xs = np.arange(w2) + px; ok = (xs >= 0) & (xs < W2); row = np.zeros(w2, bool); row[ok] = hair[Y, xs[ok]]; fa[yy, row, 3] = 0
      f = Image.fromarray(fa, 'RGBA')
    if NOFACE:   # face drawn by the game (players pick one): keep where it goes + what may hide it (fringe, hat brim, glasses)
      blk = np.zeros(img.size[::-1], bool)
      if hair is not None:
        pass   # (the game draws the hair over the face now: the fringe needs no hole in it, and other hair styles have none)
      if cover is not None: blk |= cover
      FACE_AT = (px, py, w2, h2, blk)
    if cover is not None and not NOFACE:
      fl = Image.new('RGBA', img.size); fl.alpha_composite(f, (px, py)); a = np.array(fl); a[..., 3][cover] = 0; f = Image.fromarray(a, 'RGBA'); px = py = 0
    if not NOFACE:
      fl_ = Image.new('RGBA', img.size); fl_.alpha_composite(f, (px, py)); face_ = np.array(fl_)[..., 3] > 60
      img.alpha_composite(f, (px, py))
  if glass is not None:
    img.alpha_composite(glass)
    if bald is not None: bald.alpha_composite(glass); allow &= np.array(glass)[..., 3] <= 40
  if bald is None: bald = img.copy(); allow = np.zeros(m.shape, bool)   # (M / O: no hair can show)
  fa_ = np.array(img).astype(int); bd_ = BODY[s2].astype(int); r_, g_, b_ = bd_[..., 0], bd_[..., 1], bd_[..., 2]; mx_ = bd_.max(-1); mn_ = bd_.min(-1)
  sat_ = (mx_ - mn_) / np.maximum(mx_, 1); hu_ = 60 * (g_ - b_) / np.maximum(mx_ - mn_, 1)
  bskin = (fa_[..., 3] > 0) & (np.sqrt(((fa_[..., :3] - bd_) ** 2).sum(-1)) < 42) & (r_ == mx_) & (mx_ > 120) & (sat_ > .1) & (sat_ < .5) & (hu_ > 8) & (hu_ < 38)   # the bare body showing = skin (a tan apron is not)
  fb_ = np.array(bald).astype(int); bskin_b = (fb_[..., 3] > 0) & (np.sqrt(((fb_[..., :3] - bd_) ** 2).sum(-1)) < 42) & (r_ == mx_) & (mx_ > 120) & (sat_ > .1) & (sat_ < .5) & (hu_ > 8) & (hu_ < 38)   # (same, with no hair: the skin under any hair style)
  if PALE:
    q_ = nd.median_filter(fb_[..., :3], size=(5, 5, 1)); qx, qn = q_.max(-1), q_.min(-1); peach = (60 * (q_[..., 1] - q_[..., 2]) < 31 * np.maximum(qx - qn, 1)) & (qx - qn > .2 * qx); o_ = nd.binary_opening(peach, iterations=4); peach[y1:] = o_[y1:]   # (thin shading along a cream sleeve is no skin)
    peach[:y0 + (y1 - y0) * 45 // 100] = True   # (the shine on the bald head is pale too)
    bskin &= peach; bskin_b &= peach
  if OSK is not None: bskin = bskin_b = OSK[s2] & (fa_[..., 3] > 0)
  LAST = {'box': img.getbbox(), 'cx': cx, 'hair': hl_, 'face': face_, 'full': img, 'bskin': bskin, 'bald': bald, 'allow': allow, 'bskin_b': bskin_b}   # (tools/build_newchar.py: feet anchor + which pixels are visible hair)
  return img.crop(img.getbbox())
if __name__ == '__main__':
  oid, flag, out = sys.argv[1], sys.argv[2], sys.argv[3]; oim, ofg = load(oid)
  shots = [(0, 'front', 0), (3, 'back', 0), (6, 'side', 0), (9, 'front', 1), (15, 'side', 0)]
  rows = H['styles']; O = Image.new('RGBA', (len(shots) * 100, len(rows) * 140), (200, 190, 170, 255))
  for r, st in enumerate(rows):
    for j, (i, v, fi) in enumerate(shots):
      fr = compose(oim, ofg, i, v, st, fi, flag); sc = .24; fr = fr.resize((round(fr.size[0] * sc), round(fr.size[1] * sc)), Image.LANCZOS)
      O.alpha_composite(fr, (j * 100 + (100 - fr.size[0]) // 2, r * 140 + 136 - fr.size[1]))
  O.resize((O.size[0] * 2, O.size[1] * 2), Image.NEAREST).save(out); print('ok')
