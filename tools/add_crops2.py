# 🥕🍓 add carrot + strawberry growth rows (4 stages) to public/assets/crops.webp (96x112 per cell)
#   python3 tools/add_crops2.py   (source: tools/art_src/crops_carrot_straw.jpg, 4 cols x 2 rows on beige)
import os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from pixclean import unbg
R = os.path.join(os.path.dirname(__file__), '..')
SRC, OUT = os.path.join(R, 'tools/art_src/crops_carrot_straw.jpg'), os.path.join(R, 'public/assets/crops.webp')
ROWS = ['carrot', 'strawberry']   # sheet rows 8, 9
src = Image.open(SRC).convert('RGB'); cw, ch = src.width / 4, src.height / 2
sheet = Image.open(OUT).convert('RGBA')
if sheet.height < 112 * 10:
    big = Image.new('RGBA', (384, 112 * 10)); big.paste(sheet, (0, 0)); sheet = big
k = 96 / cw * 1.15                         # one scale for every cell: the mound ≈ the old crops' mound
for r in range(2):
    for c in range(4):
        inset = int(cw * .02)
        cell = src.crop((int(c * cw) + inset, int(r * ch) + inset, int((c + 1) * cw) - inset, int((r + 1) * ch) - inset))
        im = unbg(cell, 45)
        q = np.asarray(im).copy(); bgc = np.asarray(cell)[:4, :4].reshape(-1, 3).mean(0)
        q[..., 3] = np.where(np.abs(q[..., :3].astype(int) - bgc).sum(2) < 30, 0, q[..., 3]); im = Image.fromarray(q, 'RGBA')   # beige pockets between leaves
        im = im.crop(im.getbbox())
        im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.BOX)
        a = np.asarray(im).copy(); a[..., 3] = np.where(a[..., 3] > 140, 255, 0); im = Image.fromarray(a, 'RGBA')
        tile = Image.new('RGBA', (96, 112)); tile.paste(im, ((96 - im.width) // 2, 112 - im.height), im)
        y = (8 + r) * 112; sheet.paste(Image.new('RGBA', (96, 112)), (c * 96, y)); sheet.paste(tile, (c * 96, y))
sheet.save(OUT, 'WEBP', lossless=True); print('ok', sheet.size)
