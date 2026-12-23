#!/usr/bin/env python3
"""📰 pictures of the town paper (public/paper.js) -> public/assets/paper/<name>.webp, 720x405
usage: python3 tools/cut_paper.py <folder with n_<place>.png, 1920x1200 photos of the town without buttons, looking at the spots below>
Spots: sea 103,61 · lake 31,65 · fair 20,104 · condo 88.5,103 · mark 66,28 · home 10,60 · square 52,34 · bus 60,31 · temple 206,65 · wed 221,68.5 · glawn 91.5,117.5
Taken with a real browser: window.__camAt = [x, y], name tags, signs and festive things switched off, viewport 960x600 at 2x."""
import sys, os, colorsys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageEnhance
SRC, R = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets')
OUT = os.path.join(R, 'paper'); os.makedirs(OUT, exist_ok=True)
# place: where the photo looked, and the part that is kept (x, y, width in the 480x300 thumbnail; height = 9/16 of the width)
CUT = {'sea': (90, 0, 340), 'lake': (45, 60, 400), 'fair': (0, 0, 400), 'condo': (45, 0, 380), 'mark': (90, 0, 370), 'home': (75, 0, 360), 'square': (5, 10, 330), 'temple': (75, 0, 340), 'wed': (60, 38, 330), 'bus': (165, 0, 270), 'glawn': (60, 40, 360)}
def cut(n):
    x, y, w = CUT[n]; i = Image.open(os.path.join(SRC, f'n_{n}.png')).convert('RGB'); return i.crop((x * 4, y * 4, (x + w) * 4, int((y + w * 9 / 16) * 4))).resize((720, 405), Image.LANCZOS)
def night(i, tint, lamps=(), glow=(255, 226, 160)):   # the same place after dark: cold light, a warm pool under each lamp
    d = ImageChops.multiply(i, Image.new('RGB', i.size, tint)); m = Image.new('L', i.size, 0); g = ImageDraw.Draw(m)
    for x, y, r in lamps: g.ellipse((x - r, y - r * .8, x + r, y + r * .8), fill=200)
    return Image.composite(ImageChops.multiply(i, Image.new('RGB', i.size, glow)), d, m.filter(ImageFilter.GaussianBlur(38)))
def save(n, i): i.save(os.path.join(OUT, n + '.webp'), quality=74, method=6); print(n, os.path.getsize(os.path.join(OUT, n + '.webp')) // 1024, 'KB')
for n in CUT:
    i = cut(n)
    if n == 'bus': i = night(i, (74, 88, 150), [(185, 215, 150)]) ; save('bus', i); continue
    if n == 'glawn':   # a gang house (style 1, awning + flags in red) on a lawn
        q = Image.open(os.path.join(R, 'gang_hq.webp')).convert('RGBA').crop((0, 0, 348, 338)); px = q.load()
        for y in range(q.height):
            for x in range(q.width):
                r, g, b, a = px[x, y]
                if a and r > g * 1.6 and b > g * 1.6 and abs(r - b) < 70: v = max(r, b) / 255; px[x, y] = (int(200 * v), int(52 * v), int(38 * v), a)
        i.paste(q, (720 // 2 - 174, 14), q); save('gang', i); continue
    save(n, i)
save('rift', night(cut('square'), (112, 74, 168), [(395, 170, 120)], (190, 170, 255)))
