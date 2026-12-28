#!/usr/bin/env python3
"""📮 the time capsule by the fountain (28 Dec): two pictures put together from what the town already has, no new drawing.
cap_open = the dungeon's open chest, letters in place of the gold · cap_shut = the old blue chest, grown over, half in the earth. -> public/assets/capsule/"""
import os
from PIL import Image, ImageDraw
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets'); B = lambda n: Image.open(f'{R}/bld/{n}.webp').convert('RGBA'); O = f'{R}/capsule'; os.makedirs(O, exist_ok=True)
def letter(w=42, h=29, paper=(255, 244, 217), seal=(196, 52, 44)):
    i = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(i); d.rectangle((0, 0, w - 1, h - 1), fill=(58, 32, 20)); d.rectangle((3, 3, w - 4, h - 4), fill=paper)
    lo = tuple(int(c * .8) for c in paper); d.line((3, 3, w // 2, h // 2 + 1, w - 4, 3), fill=lo, width=3); c = (w // 2, h // 2 + 2); d.ellipse((c[0] - 5, c[1] - 5, c[0] + 5, c[1] + 5), fill=seal, outline=(110, 20, 20)); return i
chest = B('xd_chest'); W, H = chest.size
px = chest.load()   # the gold and its sparks: everything bright yellow between the lid and the front board
top, front = int(H * .30), int(H * .565)
body = chest.copy(); d = ImageDraw.Draw(body); d.rectangle((14, top, W - 15, front), fill=(48, 28, 18, 255))
for k, (x, y, a, p, s) in enumerate([(20, 3, 10, (255, 244, 217), (196, 52, 44)), (106, 2, -11, (255, 226, 214), (60, 110, 170)), (62, -7, 3, (238, 246, 255), (196, 52, 44)), (36, 13, -8, (255, 236, 190), (70, 130, 80)), (92, 14, 9, (255, 244, 217), (196, 52, 44))]):
    L = letter(paper=p, seal=s).rotate(a, Image.NEAREST, expand=True); body.alpha_composite(L, (x, top + y))
low = chest.crop((0, front, W, H)); body.paste(low, (0, front))   # the front board stands before the letters
body.save(f'{O}/cap_open.webp', lossless=True)
old = B('rt_chest'); W, H = old.size; c = Image.new('RGBA', (W, H + 6)); c.alpha_composite(old, (0, 0)); d = ImageDraw.Draw(c)
import random; random.seed(5)
for y0, col in ((H - 34, (74, 47, 28)), (H - 28, (112, 74, 44)), (H - 18, (134, 92, 56))):   # a low heap of earth in front of it
    for x in range(8, W - 8, 4):
        t = abs(x - W / 2) / (W / 2 - 8); y = int(y0 + 22 * t * t) + random.choice((0, 2, 4)); d.rectangle((x, y, x + 3, max(y, H + 5 - int(10 * t ** 4))), fill=col)
for _ in range(26):
    x, y = random.randrange(24, W - 28, 4), random.randrange(H - 14, H, 4); d.rectangle((x, y, x + 3, y + 3), fill=random.choice(((92, 60, 36), (158, 112, 70), (90, 128, 58))))
c.save(f'{O}/cap_shut.webp', lossless=True)
s = Image.new('RGB', (560, 220), (150, 140, 120)); s.paste(body, (10, 20), body); s.paste(c, (240, 20), c)
if os.environ.get('OUT'): s.resize((1120, 440), 0).save(os.environ['OUT'])
