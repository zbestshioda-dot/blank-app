#!/usr/bin/env python3
"""🥩 The two raw meats, drawn in code so nobody mixes them up: pork = a pale pink belly slab in layers, beef = a deep red T-bone steak.
   python3 tools/draw_meat.py → public/assets/it/r_pork.webp, r_beef.webp (96 px, one drawn pixel = 2). Then tools/emoji_pics.py (🥓 🥩 use them)."""
import math, os
from PIL import Image
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/public/assets/it/'; N = 48
h = lambda c: tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


def save(name, fn, line):
    g = [[fn(x + .5, y + .5) for x in range(N)] for y in range(N)]; im = Image.new('RGBA', (N, N))
    for y in range(N):
        for x in range(N):
            c = g[y][x]
            if c: im.putpixel((x, y), h(c)); continue
            if any(0 <= x + a < N and 0 <= y + b < N and g[y + b][x + a] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): im.putpixel((x, y), h(line))
    im.resize((96, 96), Image.NEAREST).save(OUT + name + '.webp', lossless=True)


def pork(x, y):
    a = -.22; u = (x - 24) * math.cos(a) - (y - 24) * math.sin(a); v = (x - 24) * math.sin(a) + (y - 24) * math.cos(a)   # the slab lies a little tilted
    top = -13 + .8 * math.sin(u * .3); bot = 11 + .8 * math.sin(u * .26 + 1)
    r = 5; e = max(0, abs(u) - (20 - r)); lim = r - math.sqrt(max(0, r * r - e * e)) if e < r else 99
    if abs(u) > 20 or v < top + lim or v > bot + 4 - lim: return None
    if v > bot - lim * .4: return 'c98a5c' if v > bot + 2 - lim * .4 else 'e3ab78'   # the skin along its lower edge
    t = v - top + 1.3 * math.sin(u * .33) + .7 * math.sin(u * .8 + 2)
    if t < 2.4: return 'fff6ea'
    if t < 8: return 'f9b3ae' if t < 4 else 'f29c9b' if (int(u) + int(v) * 3) % 11 else 'fbc4bd'
    if t < 12: return 'fff6ea' if t < 10.6 else 'f6dfcf'
    if t < 17.6: return 'f7a9a6' if t < 13.6 else 'ec8f92' if (int(u) * 2 + int(v)) % 13 else 'fbc4bd'
    return 'fff6ea' if t < 21.5 else 'f6dfcf'


def beef(x, y):
    X, Y = x - 24, y - 23; an = math.atan2(Y, X); R = 19.5 + 2.2 * math.cos(2 * an - .5) - 3.6 * math.exp(-((an - 1.35) / .42) ** 2) + 1.3 * math.cos(3 * an + .6)
    side = math.hypot(X, Y - 3.4) < R   # its thickness, below
    d = math.hypot(X, Y)
    if d >= R: return ('8e1f2b' if Y > 0 else None) if side else None
    if d > R - 3.2: return 'fff0d8' if Y < 6 else 'ecd2ab'
    if abs(X + 1 - Y * .08) < 2.3 and Y > -10 or abs(Y + 9.5 - X * .1) < 2.3 and abs(X) < 9: return 'fffaf0' if X < 0 or Y < -9.5 else 'e2cfb4'   # the T of bone
    if abs(X + 1 - Y * .08) < 3.4 and Y > -11 or abs(Y + 9.5 - X * .1) < 3.4 and abs(X) < 10: return '8e1f2b'
    m = math.sin(X * .55 + Y * .35 + 1.5 * math.sin(Y * .3)) + .5 * math.sin(X * .3 - Y * .7)
    if m > 1.27: return 'f3b0a2'
    return 'd8404a' if X + Y < -14 else 'b92836' if X + Y > 12 else 'cb3340'


if __name__ == '__main__': save('r_pork', pork, '6b2f35'); save('r_beef', beef, '4a1219')
