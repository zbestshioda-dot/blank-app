#!/usr/bin/env python3
"""🎡 The plain wheel of the gacha window (public/gwheel.js): wheel.webp (turns), hub.webp (the button in the middle), pointer.webp (stands still).
Drawn by code on the small grid, 1 art pixel = 1 css px, only colours of tools/palette.png, saved 3 times bigger and lossless (skill pixel-art)."""
import os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); from pixel_set import load_pal, lab
ROOT = os.path.join(os.path.dirname(__file__), '..'); OUT = os.path.join(ROOT, 'public/assets/gacha'); PAL = load_pal(os.path.join(ROOT, 'tools/palette.png')); PL = lab(PAL)
def c(h): v = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]); return PAL[np.argmin(((PL - lab(v[None])) ** 2).sum(1))]
INK, WD, WM, WL = c('#3b2416'), c('#7a4a26'), c('#a5682f'), c('#cf9248'); GD, GM, GL = c('#9a6418'), c('#e0a432'), c('#ffe08a')
CR, CRS, CRL = c('#f8e6bd'), c('#e6c88e'), c('#fff4d8'); TE, TES, TEL = c('#2b6f78'), c('#1d505c'), c('#3f8d92')
def grid(n): y, x = np.mgrid[0:n, 0:n] + .5 - n / 2; return x, y, np.hypot(x, y), (np.degrees(np.arctan2(x, -y)) + 360) % 360   # angle 0 = top, clockwise
def save(a, name): im = Image.fromarray(a, 'RGBA'); im.resize((im.width * 3, im.height * 3), 0).save(os.path.join(OUT, name + '.webp'), lossless=True, method=6); print(name, im.size)
def disc(a, x, y, cx, cy, r, cols):   # a stud: dark edge, body, light from the upper left
    d = np.hypot(x - cx, y - cy); a[d < r] = [*cols[0], 255]; a[d < r - 1] = [*cols[1], 255]; a[np.hypot(x - cx + r * .25, y - cy + r * .3) < r * .38] = [*cols[2], 255]
N, R = 300, 149; x, y, r, t = grid(N); a = np.zeros((N, N, 4), np.uint8)
def put(m, col): a[m] = [*col, 255]
put(r < R, INK); put(r < R - 1, WM); put((r < R - 1) & (r > R - 4), WL); put((r < R - 14) & (r > R - 18), WD); put(r < R - 17, INK)
for k in range(24):   # the grain of the rim
    put((np.abs((t - k * 15 - 4 + 180) % 360 - 180) < .9) & (r < R - 5) & (r > R - 14), WD)
F = R - 18; s = ((t + 22.5) % 360) // 45; off = np.abs((t + 22.5) % 45 - 22.5); edge = (22.5 - off) * np.pi / 180 * r   # field number, px to the nearest line between two fields
for odd, (m, sh, li) in enumerate([(CR, CRS, CRL), (TE, TES, TEL)]):
    q = (s % 2 == odd) & (r < F); put(q, m); put(q & (r > F - 6), sh); put(q & (r > F - 8) & (r <= F - 6) & ((x.astype(int) + y.astype(int)) % 2 == 0), sh); put(q & (r < 62) & (r > 58), li); put(q & (r <= 58), sh)
put((r < F) & (edge < 2.4), INK); put((r < F) & (edge < 1.4), GM); put((r < F) & (r > F - 2), GD)
for k in range(8):
    g = np.radians(k * 45 + 22.5); disc(a, x, y, np.sin(g) * (R - 9), -np.cos(g) * (R - 9), 7, (INK, GM, GL))
    g = np.radians(k * 45); disc(a, x, y, np.sin(g) * (R - 9), -np.cos(g) * (R - 9), 3.6, (WD, CRL, CRL))
put(r < 47, INK); put(r < 46, GD); put(r < 44, INK)
save(a, 'wheel')
H = 88; x, y, r, t = grid(H); a = np.zeros((H, H, 4), np.uint8)   # the button in the middle
put(r < 44, INK); put(r < 43, GM); put((r < 43) & (r > 41) & (x + y < 0), GL); put((r < 43) & (r > 40) & (x + y > 22), GD); put(r < 38, INK)
RD, RS, RL = c('#b8402f'), c('#8a2c26'), c('#dd6a4a'); put(r < 37, RD); put((r < 37) & (np.hypot(x, y + 5) > 36), RS); put((r < 34) & (r > 31) & (y < -14), RL)
for k in range(8): g = np.radians(k * 45 + 22.5); disc(a, x, y, np.sin(g) * 40, -np.cos(g) * 40, 2.6, (GD, GL, GL))
save(a, 'hub')
W, T = 40, 46; yy, xx = np.mgrid[0:T, 0:W] + .5; x = xx - W / 2; a = np.zeros((T, W, 4), np.uint8)   # the pointer: a gold drop, its tip down on the field
def drop(k): return (np.hypot(x, yy - 17) < 16 - k) | ((yy > 17) & (yy < 44 - k * 1.8) & (np.abs(x) < (44 - k * 1.8 - yy) * .6) & (np.abs(x) < 15 - k))
put(drop(0), INK); put(drop(1.2), GM); put(drop(1.2) & (x > 5), GD); put(drop(3) & (x < -5) & (yy < 24), GL); d = np.hypot(x, yy - 17); put(d < 8, INK); put(d < 7, RD); put(np.hypot(x + 2, yy - 14.5) < 2.4, RL)
save(a, 'pointer')
