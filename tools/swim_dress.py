"""The women's swimsuit (28 Dec): since the redraw of 19 Dec women wore the men's trunks and nothing above them. A one-piece with a short frilled skirt,
painted on the men's sheet, so every pose (walking, arms up) fits.

    python3 tools/swim_dress.py      -> public/assets/pchar/fswim.webp + s/fswim.webp   (then bump CH_V)"""
import os
import numpy as np
from PIL import Image
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public', 'assets', 'pchar') + '/'; W, H = 126, 120
F = np.array(Image.open(D + 'fswim.webp').convert('RGBA')); M = np.array(Image.open(D + 'swim.webp').convert('RGBA')); A = F.copy()
A[:, :W] = M[:, :W]; A[:, 4 * W:5 * W] = np.where((np.arange(len(A)) % H >= 88)[:, None, None], M[:, 4 * W:5 * W], F[:, 4 * W:5 * W]); A[:, 6 * W:7 * W] = M[:, 6 * W:7 * W]   # always from the untouched men's drawing: running it twice changes nothing
LINE, DARK, MID, LITE, WHITE = (28, 46, 66), (24, 120, 138), (44, 176, 184), (98, 216, 212), (246, 252, 250)
SEED = [62, 62, 62, 62, 62, 57, 67, 59] + [62] * 5 + [59] * 3   # a point inside the trunk of the body, between the arms
for row in range(len(A) // H):
  y0 = row * H; f = A[y0:y0 + H, :W]; dye = A[y0:y0 + H, 4 * W:5 * W]; sk = A[y0:y0 + H, 6 * W:7 * W]; v = row % 8; side = v >= 5; old = f.copy().astype(int)
  lum = old[..., :3] @ [.3, .59, .11]; on = old[..., 3] > 60; blue = on & (old[..., 2] > old[..., 0] - 5) & (lum > 60)
  top = next(y for y in range(94, 104) if blue[y, 48:80].sum() > 6)   # the waist
  suit = np.zeros((H, W), bool)
  def run(y, x):
    if not on[y, x] or lum[y, x] < 135: return None
    a = b = x
    while on[y, a - 1] and lum[y, a - 1] >= 135: a -= 1
    while on[y, b + 1] and lum[y, b + 1] >= 135: b += 1
    return a, b
  first = 91 if side else 89; lim = [run(y, SEED[row]) for y in range(92, top)]; lim = [r for r in lim if r]; a0, b0 = max(min(r[0] for r in lim), 50), min(max(r[1] for r in lim), 76)
  for y in range(first, top):
    r = run(y, SEED[row])
    if r: suit[y, max(r[0], a0):min(r[1], b0) + 1] = 1
  if row == 5: suit[92:top, 67:70] |= on[92:top, 67:70] & (lum[92:top, 67:70] > 60)   # the back, seen behind the arm
  edge = np.zeros_like(suit)
  if not side:   # round neck, two straps
    c = (a0 + b0) / 2
    for y, w in ((89, 6.5), (90, 5.5), (91, 3.5)): suit[y] &= abs(np.arange(W) - c) > w
    for x in (int(round(c - 7.5)), int(round(c + 7.5))): suit[87:89, x:x + 1] = on[87:89, x:x + 1]
    edge |= suit & ~np.roll(suit, 1, 0) & (np.arange(H)[:, None] > 88) & (abs(np.arange(W) - c) < 7.5)
  f[suit, :3] = np.where((lum[suit] > 208)[:, None], LITE, np.where((lum[suit] > 175)[:, None], MID, DARK)); f[edge, :3] = WHITE
  skirt = np.zeros_like(suit)
  for y in range(top, 108):   # the skirt: straight at the hips, a little wider at the frill
    xs = np.where(blue[min(y, 104), 46:82])[0] + 46
    l, r = xs.min(), xs.max(); k = y >= 104; l -= k; r += k; arm = on[y] & ~blue[y] & (lum[y] > 135) if y < 105 else np.zeros(W, bool)   # a hand in front of it stays
    if y >= 105: l, r = min(l, pl), max(r, pr)
    pl, pr = l, r; q = np.zeros(W, bool); q[l:r + 1] = 1
    if row == 5 and y < 105: q &= ~((arm | (lum[y] < 70)) & (np.arange(W) > l + 6) & (np.arange(W) < r - 3))
    skirt[y] = q
    for x in np.where(q)[0]:
      t = (x - l) % 5; f[y, x] = (*(WHITE if y == top or y == 107 - (t in (1, 2)) and y > 105 else DARK if t == 4 or x > r - 2 else LITE if t == 1 else MID), 255)
    if y >= 103:
      for x in (l - 1, r + 1):
        if not on[y, x] or y >= 105 or lum[y, x] < 90: f[y, x] = (*LINE, 255); suit[y, x] = 1
  for x in range(pl, pr + 1): f[108, x] = (*LINE, 255)
  g = blue.copy(); g[:109] = 0   # what still shows of the trunks below the hem = legs
  f[g, :3] = (222, 160, 130); sk[g] = (255, 255, 255, 255)
  cloth = suit | skirt; cloth[108, pl:pr + 1] = 1; dye[cloth] = 255; sk[cloth] = 0
Image.fromarray(A).save(D + 'fswim.webp', lossless=True, method=6); Image.fromarray(A).crop((0, 0, 1008, 120)).save(D + 's/fswim.webp', lossless=True, method=6)
