#!/usr/bin/env python3
"""🪵 HUD "hanging wood signs" (public/css/hudsign.css): paints every frame, rim and button of it (the icons are the game's own, assets/ui/pi_*.webp: the owner draws a new set apart, user-set 31 Dec) → public/assets/hudsign/

One hand for the whole set: wood rim round cream paper, light from the upper left, whole colour steps, dark brown ink 1 px.
1 art pixel = 1 css px on a 412 px wide phone, saved 3 times bigger, lossless. Run: python3 tools/bake_hudsign.py [--sheet out.png]   (then bump ?v= in hudsign.css)
"""
import math, os, sys
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets', 'hudsign')
H = lambda s: [tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) for c in s.split()]
INK = H('2f1b10')[0]
WOOD, PAPER = H('4a2c18 6b4222 8a5a30 a87441 c6935a e2b981'), H('cfae78 e6cd9c f6e7c4 fdf5dd')
GOLD, DIM = H('7a4a12 b0741c dca032 f3c553 ffe594'), H('8d7d68 a99a82 c4b69c d3c7ae')
SUNNY, TAG = H('dca032 f0bd4c f9d674 ffeeb0'), H('4a2c18 4a2c18 6b4222 8a5a30')
LX, LY = -.45, -.89


def grain(a, b, s=7):
    n = (a * 374761393 + b * 668265263 + s * 1274126177) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffffffff) / 4294967296


def rr(x, y, w, h, r):   # distance to the edge (inside = +), the way out, which side
    def f(px, py):
        cx, cy = x + w / 2, y + h / 2; qx, qy = abs(px - cx) - w / 2 + r, abs(py - cy) - h / 2 + r; sx, sy = (-1 if px < cx else 1), (-1 if py < cy else 1)
        if qx > 0 and qy > 0: l = math.hypot(qx, qy); return r - l, sx * qx / l, sy * qy / l, 0
        return (r - qx, sx, 0, 1) if qx > qy else (r - qy, 0, sy, 0)
    return f


def ci(cx, cy, r):
    def f(px, py): l = math.hypot(px - cx, py - cy) or 1; return r - l, (px - cx) / l, (py - cy) / l, 2
    return f


def slab(im, shape, box, rim=6, wood=WOOD, face=PAPER, dome=False, sh=3, hole=False):
    """a round wood rim round a paper face; hole = no face, only the rim"""
    x0, y0, w, h = box; P = im.load(); W_, H_ = im.size; N = len(wood)
    for y in range(max(0, y0), min(H_, y0 + h + sh + 1)):
        for x in range(max(0, x0), min(W_, x0 + w + 1)):
            d, nx, ny, ax = shape(x + .5, y + .5); up = nx * LX + ny * LY
            if d < 0:
                if shape(x + .5, y + .5 - sh)[0] >= 0: P[x, y] = INK + (255,)
                continue
            if d < 1: P[x, y] = INK + (255,); continue
            if d < rim:
                t = (d - 1) / max(1, rim - 1); lit = up * math.cos(math.pi * t); u = y if ax == 1 else x if ax == 0 else round(math.atan2(ny, nx) * (w / 2))
                g = -1 if grain(u // 6, int(d), 3) > .8 else 0; P[x, y] = wood[min(N - 1, max(0, round(N / 2 - .4 + lit * (N / 2 - .6)) + g))] + (255,); continue
            if d < rim + 1: P[x, y] = INK + (255,); continue
            if hole: continue
            e = d - rim - 1; i = 2
            if e < 2 and up > .3: i = 0 if e < 1 else 1
            elif e < 1 and up < -.3: i = 3
            if dome and e >= 2: v = up * min(1, max(0, 1 - e / (w / 2 - rim))); i = 3 if v > .42 else 1 if v < -.45 else 2
            P[x, y] = face[i] + (255,)


def new(w, h): return Image.new('RGBA', (w, h))
def save(im, name): im.resize((im.width * 3, im.height * 3), 0).save(os.path.join(OUT, name + '.webp'), lossless=True, quality=100, method=6)


def button(r, gold=False):   # 3 frames side by side: up (thick lower lip) | pressed (sunk) | nothing to do
    w = 2 * r + 2; h = 2 * r + 5; o = new(w * 3, h)
    for i in range(3):
        dy = 3 if i == 1 else 0; f = new(w, h); off = i == 2
        slab(f, ci(r + 1, r + dy, r), (1, dy, 2 * r, 2 * r), rim=(8 if gold else 3 if r < 21 else 4), wood=DIM if off and not gold else H('4a2c18 6b4222 8a5a30 a87441 c6935a') if off else GOLD if gold else WOOD,
             face=DIM if off and not gold else PAPER if off else SUNNY if gold else PAPER, dome=True, sh=4 if i == 0 else 1 if i == 1 else 3)
        o.paste(f, (i * w, 0))
    return o


def ropes(w, xs):   # one strip that is repeated downwards (3 px pattern, 12 tall)
    o = new(5, 12); d = o.load()
    for y in range(12):
        for x in range(5): d[x, y] = (INK if x in (0, 4) else H('8d5f30')[0] if x - 1 == y % 3 else H('e9c78b')[0] if x - 1 == (y + 1) % 3 else H('c79a5c')[0]) + (255,)
    return o


def main():
    os.makedirs(OUT, exist_ok=True); done = {}
    def put(n, im): save(im, n); done[n] = im
    f = new(60, 63); slab(f, rr(0, 0, 60, 60, 9), (0, 0, 60, 60), 6); put('board', f)          # 9-slice, border 12 (bottom 15)
    f = new(42, 45); slab(f, rr(0, 0, 42, 42, 7), (0, 0, 42, 42), 4); put('plate', f)          # border 9 (bottom 12)
    f = new(42, 45); slab(f, rr(0, 0, 42, 42, 7), (0, 0, 42, 42), 4, face=H('8fae5a c4dc8e dff0b0 f3fbd6')); put('plate_win', f)
    f = new(42, 45); slab(f, rr(0, 0, 42, 42, 7), (0, 0, 42, 42), 4, face=H('d08a52 f3bb80 ffdcaa fff0d2')); put('plate_gift', f)
    f = new(24, 18); slab(f, rr(0, 0, 24, 17, 5), (0, 0, 24, 17), 1, face=TAG, sh=1); put('tag', f)   # border 6
    put('rope', ropes(5, 0))
    f = new(84, 88); slab(f, ci(42, 42, 42), (0, 0, 84, 84), 6, hole=True); p = f.load()
    for y in range(84):
        for x in range(84):
            l = math.hypot(x + .5 - 42, y + .5 - 42)
            if 29 < l <= 30: p[x, y] = INK + (255,)
            elif l <= 35 and l > 30: p[x, y] = (0, 0, 0, 0)
    put('ring_me', f)
    f = new(94, 98); slab(f, ci(47, 47, 47), (0, 0, 94, 94), 7, hole=True); put('ring_map', f)
    put('b46', button(23)); put('b40', button(20)); put('b56', button(28)); put('b82', button(41, True))
    f = new(6, 6); d = ImageDraw.Draw(f); d.rectangle([1, 0, 4, 5], INK); d.rectangle([0, 1, 5, 4], INK); d.rectangle([1, 1, 4, 4], GOLD[2]); d.rectangle([1, 1, 2, 2], GOLD[4]); d.rectangle([3, 4, 4, 4], GOLD[1]); put('stud', f)
    if '--sheet' in sys.argv:
        s = Image.new('RGB', (1080, 2400), (150, 160, 140)); x = y = 6; row = 0
        for n, im in done.items():
            z = im.resize((im.width * 3, im.height * 3), 0)
            if x + z.width > 1074: x = 6; y += row + 6; row = 0
            s.paste(z, (x, y), z)
            x += z.width + 6; row = max(row, z.height)
        s.crop((0, 0, 1080, min(2400, y + row + 6))).save(sys.argv[sys.argv.index('--sheet') + 1])
    print(len(done), 'pictures', sum(os.path.getsize(os.path.join(OUT, n + '.webp')) for n in done) // 1024, 'KB')


main()
