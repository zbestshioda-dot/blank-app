"""Append one profile frame (a single frame on a magenta background, e.g. tools/sheets/frame_spider.jpg) as the next
cell of public/assets/frames.webp + frames.json (hole centre/diameter and inner radius hr, as fractions of the cell).
Usage: python3 tools/add_frame.py tools/sheets/frame_spider.jpg"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEET, META = os.path.join(ROOT, 'public/assets/frames.webp'), os.path.join(ROOT, 'public/assets/frames.json')
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int); R, G, B = a[..., 0], a[..., 1], a[..., 2]
bg = (R > 140) & (B > 140) & (G < 0.55 * np.minimum(R, B)) & (abs(R - B) < 90)
keep = ndi.binary_opening(~bg, np.ones((3, 3)))
lab, n = ndi.label(keep); sz = ndi.sum(keep, lab, range(1, n + 1))
keep = np.isin(lab, [i + 1 for i, s in enumerate(sz) if s >= 40]) & ~ndi.binary_dilation(bg, iterations=1)
ys, xs = np.where(keep); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
side = int(max(y1 - y0, x1 - x0) * 1.06); cy, cx = (y0 + y1) // 2, (x0 + x1) // 2
# the hole: the background region at the centre (a hanging thread/spider may cross it; ray-scan the hole radius sideways)
r = 0
while not keep[cy, cx + r] and not keep[cy, cx - r]: r += 1
rgba = np.dstack([a.astype(np.uint8), (keep * 255).astype(np.uint8)])
img = Image.fromarray(rgba).crop((cx - side // 2, cy - side // 2, cx + side // 2, cy + side // 2))
J = json.load(open(META)); C, cols = J['cell'], J['cols']; i = len(J['holes'])
cell = img.resize((C, C), Image.LANCZOS)
old = Image.open(SHEET).convert('RGBA'); rows = i // cols + 1
sheet = Image.new('RGBA', (cols * C, max(rows, J['rows']) * C)); sheet.alpha_composite(old, (0, 0))
sheet.alpha_composite(cell, ((i % cols) * C, (i // cols) * C))
sheet.save(SHEET, 'WEBP', quality=90, alpha_quality=100, method=6)
J['holes'].append([.5, .5, round(2 * r / side, 3)]); J['hr'].append(round(r / side * .96, 3)); J['rows'] = sheet.size[1] // C
json.dump(J, open(META, 'w'), separators=(',', ':'))
print('cell', i, sheet.size, J['holes'][-1], J['hr'][-1])
