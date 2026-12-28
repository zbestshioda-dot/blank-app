"""The women's singer suit (28 Dec): the pink sequin dress with a feather boa that got lost when every character was redrawn on 19 Dec
(flukthung had become the men's white suit). Made from the bride's dress of the game: cloth -> pink sequins, gold belt, boa, a microphone.

    python3 tools/lukthung_dress.py      -> public/assets/pchar/flukthung.webp   (then tools/cut_book.py, bump CH_V)"""
import numpy as np
from scipy import ndimage as nd
from PIL import Image
D = 'public/assets/pchar/'; W, H = 126, 120
A = np.array(Image.open(D + 'fwedding.webp').convert('RGBA'))
RAMP = [(0, (52, 22, 44)), (90, (96, 24, 78)), (150, (146, 30, 104)), (190, (190, 42, 128)), (215, (222, 62, 148)), (235, (242, 96, 172)), (248, (252, 142, 198)), (255, (255, 186, 220))]
MIC = ['.kkk.', 'kabck', 'kabck', 'kbcck', '.kkk.', '.kdk.', '.kdk.', '.kdk.', '..k..']; MICC = {'k': (34, 30, 40, 255), 'a': (206, 212, 224, 255), 'b': (150, 158, 178, 255), 'c': (104, 110, 132, 255), 'd': (70, 68, 84, 255)}
RND = np.random.RandomState(7).rand(H, W)
X = [r[0] for r in RAMP]; C = np.array([r[1] for r in RAMP], float)
ramp = lambda l: np.stack([np.interp(l, X, C[:, i]) for i in range(3)], -1)
def skin(a):
  r, g, b = [a[..., i].astype(float) for i in range(3)]; mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b); s = (mx - mn) / np.maximum(mx, 1)
  return (a[..., 3] > 0) & (r == mx) & (mx > 150) & (s > .2) & (g > b)
def grow(m, n=1):
  for _ in range(n): m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
  return m
def lone(m):   # skin is a patch, never a speck in the lace
  k = sum(np.roll(np.roll(m, i, 0), j, 1).astype(int) for i in (-1, 0, 1) for j in (-1, 0, 1)); return m & (k >= 5)
yy, xx = np.mgrid[0:H, 0:W]
for row in range(A.shape[0] // H):
  y0 = row * H; f = A[y0:y0 + H, :W].copy(); up = row >= 8; view = ['front'] * 3 + ['back'] * 2 + ['side'] * 3; v = view[row % 8]
  sk = lone(skin(f)) | (skin(f) & (yy < 80)); lum = f[..., :3].astype(float) @ [.3, .59, .11]; on = f[..., 3] > 0
  body = on & ~sk & (yy >= 78 if not up else yy >= 60) & ~((yy < 84) & (lum < 70)); face = on & (yy < 83) & (abs(xx - 63) < 22 if v != 'side' else abs(xx - 63) < 20)
  if up: body = on & ~skin(f) & ~((yy < 84) & (lum < 70)) & (yy >= 60) & ~((yy < 82) & (abs(xx - 63) < 19) & (v != 'side')) & ~((v == 'side') & (yy < 84) & ((xx < 62) | (lum < 200)))   # both gloves are up beside the head
  if up: lab, n = nd.label(body, np.ones((3, 3))); body &= np.bincount(lab.ravel())[lab] > 40   # no stray bits along the head's outline
  cloth = body & (lum >= 62); t = ramp(lum)
  for a, b, col in ((0, .05, (255, 226, 120)), (.05, .1, (255, 240, 250)), (.1, .13, (140, 210, 255))): t[(RND >= a) & (RND < b) & (lum > 185) & (yy >= 92)] = col   # sequins: gold, white, blue
  belt = (yy >= 98) & (yy <= 99) & (abs(xx - 63) < (9 if v != 'side' else 7)); t[belt & (lum > 120)] = (250, 204, 84)
  f[..., :3][cloth] = t[cloth]
  A[y0:y0 + H, :W] = f
  A[y0:y0 + H, 6 * W:7 * W][(yy >= 78) & ~sk] = 0
  # the boa: soft round tufts along the shoulders
  xs = np.where((f[92 - 4:92, :, 3] > 0).any(0))[0]; l, r = xs.min(), xs.max(); cx = (l + r) / 2; hw = min(13, (r - l) / 2)
  pts = [(cx + hw * k, 85.5 + abs(k) * 2.4) for k in np.linspace(-1, 1, 7)] if v != 'side' else [(cx + d, 86 + abs(d) * .25) for d in (-5, -1.5, 2, 5.5)]
  if v == 'front': pts += [(cx + hw * .72, 91), (cx + hw * .62, 95), (cx + hw * .66, 99)]
  base = f.copy(); neck = on & (yy < 83)
  dist = np.min([np.hypot(xx - a, (yy - b) * 1.05) for a, b in pts], 0) + ((xx * 5 + yy * 3) % 4 == 0) * .55; fl = (dist < 3.3) & ~neck; ring = grow(fl) & ~fl & ~neck
  near = np.min([np.hypot(xx - a + 1, yy - b + 1.2) for a, b in pts], 0)
  f[ring] = (150, 52, 108, 255); f[fl] = (246, 160, 204, 255); f[fl & (near < 2.6)] = (255, 204, 228, 255); f[fl & (near < 1.3)] = (255, 236, 246, 255); f[fl & (dist > 2.7)] = (226, 122, 178, 255)
  boa = fl | ring; mic = np.zeros((H, W), bool)   # the microphone in the hand
  hx, hy = [(49, 101), (50, 101), (50, 101), (81, 101), (81, 101), (62, 101), (50, 102), (46, 101), (39, 73), (39, 73), (39, 73), (86, 73), (86, 73), (68, 73), (70, 73), (68, 73)][row]
  for dy_, line in enumerate(MIC):
    for dx_, ch in enumerate(line):
      if ch != '.': q = (hy - 8 + dy_, hx - 2 + dx_); f[q] = MICC[ch]; mic[q] = 1
  boa &= ~mic; cloth &= ~mic
  A[y0:y0 + H, :W] = f
  dy = A[y0:y0 + H, 4 * W:5 * W]; dy[(yy >= 78) & (yy < H)] = 0; full = cloth | boa; dy[full] = 255
  A[y0:y0 + H, 6 * W:7 * W][boa | mic] = 0
Image.fromarray(A).save(D + 'flukthung.webp', lossless=True, method=6)
