# 📕 cut the secret-tome sheet (magenta bg): 10 closed covers (rows 1+4) -> tomes.webp row 0, 6 open spreads (rows 2+3) -> row 1
# usage: python3 tools/cut_tomes.py tools/sheets/tomes.jpg
import sys, numpy as np
from PIL import Image
from scipy import ndimage
im = Image.open(sys.argv[1]).convert('RGB'); A = np.asarray(im).astype(int)
r, g, b = A[..., 0], A[..., 1], A[..., 2]
bg = (r > 150) & (b > 150) & (g < 110) & (abs(r - b) < 90)          # the magenta background
lab, n = ndimage.label(ndimage.binary_closing(~bg, iterations=3))
boxes = [s for i, s in enumerate(ndimage.find_objects(lab)) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 20000]
boxes.sort(key=lambda s: (round(s[0].start / 300), s[1].start))
covers = [x for x in boxes if (x[1].stop - x[1].start) < 400]; pages = [x for x in boxes if (x[1].stop - x[1].start) >= 400]
assert len(covers) == 10 and len(pages) == 6, (len(covers), len(pages))
alpha = (~bg).astype(np.uint8) * 255
rgba = np.dstack([A.astype(np.uint8), alpha]); RG = Image.fromarray(rgba, 'RGBA')
CW, CH, PW, PH = 96, 112, 192, 120
out = Image.new('RGBA', (PW * 6, CH + PH), (0, 0, 0, 0))
def put(s, W, H, x, y):
  c = RG.crop((s[1].start, s[0].start, s[1].stop, s[0].stop)); k = min(W / c.width, H / c.height)
  c = c.resize((max(1, round(c.width * k)), max(1, round(c.height * k))), Image.NEAREST)
  out.paste(c, (x + (W - c.width) // 2, y + (H - c.height) // 2), c)
for i, s in enumerate(covers): put(s, CW, CH, i * CW, 0)
for i, s in enumerate(pages): put(s, PW, PH, i * PW, CH)
out.save('public/assets/tomes.webp', lossless=True); print('ok', out.size)
