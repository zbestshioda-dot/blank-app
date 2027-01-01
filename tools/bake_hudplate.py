#!/usr/bin/env python3
"""The clean HUD's own pieces (public/css/hudclean.css), drawn in code: python3 tools/bake_hudplate.py
plate*.webp = 9-slice under words (13 art px, 1 art px = 2 css px, saved 6x: css slice 24, width 8px) · act*.webp = the big button
(41 + 3 of thickness, 82x88 css px) · dots.webp = the ⋯ button (40 css px, 1 art px = 1 css px, sibling of chat.webp)."""
import os
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'hud')
h = lambda s, a=255: tuple(int(s[i:i + 2], 16) for i in (0, 2, 4)) + (a,)
EDGE = h('091821')
N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))

def save(im, name, k): im.resize((im.width * k, im.height * k), 0).save(f'{OUT}/{name}.webp', lossless=True, quality=100, method=6); print(name, im.size)

def plate(top, bot, light, n=13, step=(3, 1, 1)):
    ins = lambda x, y: 0 <= x < n and 0 <= y < n and min(x, n - 1 - x) >= (step + (0,) * n)[min(y, n - 1 - y)]
    im = Image.new('RGBA', (n, n)); p = im.load()
    for y in range(n):
        for x in range(n):
            if ins(x, y): p[x, y] = EDGE if not all(ins(x + a, y + b) for a, b in N4) else top if y < n // 2 else bot
    for x in range(n):   # a hair of light along the top, inside the edge
        y = next((y for y in range(n) if p[x, y][3] and p[x, y] != EDGE), 9)
        if y <= 2: p[x, y] = light
    return im

def button(face, shade, light, side, edge, d=41, lip=3):
    r = d / 2; ins = lambda x, y: 0 <= x < d and 0 <= y < d and (x + .5 - r) ** 2 + (y + .5 - r) ** 2 <= (r - .1) ** 2
    rim = lambda x, y: not all(ins(x + a, y + b) for a, b in N4)
    im = Image.new('RGBA', (d, d + lip)); p = im.load()
    dots = [(x, y) for y in range(d) for x in range(d) if ins(x, y)]
    for o in range(1, lip + 1):
        for x, y in dots: p[x, y + o] = edge if rim(x, y) else side
    for x, y in dots:
        u, v = x + .5 - r, y + .5 - r   # light from the top left
        p[x, y] = edge if rim(x, y) else light if u * u + v * v > (r - 3.1) ** 2 and (u + v) / r < -.55 else shade if (u + r * .16) ** 2 + (v + r * .2) ** 2 > (r * .92) ** 2 else face
    return im

def dots(n=40):
    im = Image.new('RGBA', (n, n)); p = im.load(); x0, y0, w, hh = 2, 3, 36, 34; cut = (4, 2, 1, 1)
    ins = lambda x, y: x0 <= x < x0 + w and y0 <= y < y0 + hh and min(x - x0, x0 + w - 1 - x) >= (cut + (0,) * n)[min(y - y0, y0 + hh - 1 - y)]
    near = lambda x, y, k: not all(ins(x + a * k, y + b * k) for a, b in N4)
    for y in range(n):
        for x in range(n):
            if ins(x, y): p[x, y] = h('140b1e') if near(x, y, 1) else h('7fe3c8') if (not ins(x, y - 2) or not ins(x - 2, y)) and x - x0 + y - y0 < 34 else h('15786f') if not ins(x, y + 4) or not ins(x + 3, y) else h('27a393')
    for c in (11, 20, 29):
        for y in range(-4, 5):
            for x in range(-4, 5):
                if x * x + y * y <= 13 and 0 <= c + x - 1 < n:
                    if p[c + x - 1, 21 + y][:3] != h('fff6e2')[:3]: p[c + x - 1, 21 + y] = h('125f58')
        for y in range(-4, 5):
            for x in range(-4, 5):
                if x * x + y * y <= 11: p[c + x - 1, 19 + y] = h('fff6e2')
    return im

if __name__ == '__main__':
    save(plate(h('1b3e4b', 232), h('112b37', 232), h('569696')), 'plate', 6)
    save(plate(h('3f7a35', 236), h('2f6129', 236), h('93cf73')), 'plate_win', 6)     # the goal is done
    save(plate(h('a8392c', 238), h('8a2a22', 238), h('ef8d6e')), 'plate_gift', 6)    # a present waits
    save(button(h('ffc247'), h('f59d2c'), h('ffe9a0'), h('c9671c'), h('4a230d')), 'act', 6)
    save(button(h('f6dfae'), h('e6c587'), h('fff6dc'), h('b88a4c'), h('4a2f17')), 'act_idle', 6)
    save(dots(), 'dots', 3)
