# cut a 3x3 NPC walk sheet by blobs (sprites need not sit on thirds; skin == bg colour is fixed by filling holes)
# usage: python3 tools/cut_blobs.py sheet.jpg out.webp   (rows: down, up, side; cols: 3 frames)
import sys; from PIL import Image
import numpy as np
from scipy import ndimage as ndi
im = Image.open(sys.argv[1]).convert('RGB'); a = np.asarray(im).astype(int)
bg = np.median(np.concatenate([a[:8].reshape(-1,3), a[:, :8].reshape(-1,3)]), axis=0)
mask = ndi.binary_fill_holes(ndi.binary_closing(np.abs(a - bg).sum(2) > 45, iterations=3))
lab, n = ndi.label(mask); sz = ndi.sum(mask, lab, range(1, n + 1))
keep = sorted(np.argsort(sz)[-9:] + 1, key=lambda i: ndi.center_of_mass(mask, lab, i))
ctr = {i: ndi.center_of_mass(mask, lab, i) for i in keep}
rows = [sorted(keep[r * 3:(r + 1) * 3], key=lambda i: ctr[i][1]) for r in range(3)]
rgba = np.dstack([a, np.zeros(mask.shape, int)]).astype(np.uint8); CW, CH = 96, 112
cells = []
for r in range(3):
  for c, i in enumerate(rows[r]):
    m = lab == i; ys, xs = np.where(m); rg = rgba.copy(); rg[..., 3] = np.where(m, 255, 0)
    cells.append((r, c, Image.fromarray(rg).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))))
k = min(min((CW - 4) / x.width, (CH - 2) / x.height) for _, _, x in cells)
out = Image.new('RGBA', (CW * 3, CH * 3))
for r, c, cell in cells:
    cell = cell.resize((round(cell.width * k), round(cell.height * k)), Image.NEAREST)
    out.paste(cell, (c * CW + (CW - cell.width) // 2, r * CH + CH - cell.height), cell)
out.save(sys.argv[2], 'WEBP', lossless=True); print(out.size, n)
