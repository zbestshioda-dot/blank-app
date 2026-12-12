"""24 painted emotes (tools/sheets/emotes_24.jpg, 6 x 4 on cream, labels under each) -> public/assets/emotes.webp (6 x 4 cells of 96px).
Order = EMO_KEYS in game.js / EMOJIS in server/index.js.   python3 tools/cut_emotes.py"""
import os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
import sys; sys.path.insert(0, os.path.dirname(__file__)); from defringe import clean
R = os.path.join(os.path.dirname(__file__), '..')
S = Image.open(os.path.join(R, 'tools/sheets/emotes_24.jpg')).convert('RGB'); k = S.width / 1500
CX = [205, 423, 641, 860, 1078, 1296]; CY = [507, 913, 1322, 1727]
out = Image.new('RGBA', (6 * 96, 4 * 96))
bg = np.asarray(S).astype(int)[8, 8]
for j, cy in enumerate(CY):
    for i, cx in enumerate(CX):
        c = S.crop((round((cx - 112) * k), round((cy - 118) * k), round((cx + 112) * k), round((cy + 100) * k))).convert('RGBA'); w, h = c.size
        key = (255, 0, 255, 255)
        for p in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
            if c.getpixel(p) != key: ImageDraw.floodfill(c, p, key, thresh=40)
        d = np.asarray(c).copy(); d[(d[..., :3] == (255, 0, 255)).all(2)] = 0
        d = clean(d, bg, hole=0)   # no see-through holes in a face: its white shine and teeth must stay
        c = Image.fromarray(d); c = c.crop(c.getbbox()); s = 92 / max(c.size); c = c.resize((round(c.width * s), round(c.height * s)), Image.LANCZOS)
        out.paste(c, (i * 96 + (96 - c.width) // 2, j * 96 + (96 - c.height) // 2), c)
out.save(os.path.join(R, 'public/assets/emotes.webp'), 'WEBP', quality=90, method=6)
print('emotes.webp', out.size, os.path.getsize(os.path.join(R, 'public/assets/emotes.webp')), 'bytes')
