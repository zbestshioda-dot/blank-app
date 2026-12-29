#!/usr/bin/env python3
"""Hens, coops, nests, jars for the home garden (29 Dec), from the owner's pictures tools/sheets/hens/{hens,hen_coops,hen_things,hen_bg,farm_new}.webp (magenta; prompts docs/design/hens_prompts.md)
-> public/assets/hens.webp (5 x 3 cells of 144 x 168, feet at y 164: stand, step, step, peck, sleep · cream, brown, speckled)
 + public/assets/hent.webp (4 x 4 cells of 168: nest, 2 eggs, gold egg, corn bowl | jar open, shut, bubbling, full | the four glass jars | the bowl without corn)
 + public/assets/hen_bg.webp · bld/hc_1..3.webp + bld/hj_jar.webp + the town ranch's bld/rb_{coop,sty,barn}.webp (sizes in atlas.json `hd`) · items2/<pickles, gold_egg>.webp
Run: python3 tools/cut_hens.py, then bump HN_V in public/henview.js and AV in public/game.js"""
import colorsys, json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_season import HH, BLD
A = 'public/assets/'; src = lambda k: np.asarray(Image.open(f'tools/sheets/hens/{k}.webp').convert('RGB'))
def cut(rgb):   # how much magenta is in a pixel = how see-through it is, anywhere in the picture (no purple is drawn in these)
    a = rgb.astype(float); f = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]; f = np.clip((f - 26) / 190, 0, 1); al = 1 - f; k = np.maximum(al, .15)[..., None]; c = np.clip((a - (1 - k) * np.array([255, 0, 255])) / k, 0, 255)
    pink = np.clip(np.minimum(c[..., 0], c[..., 2]) - c[..., 1] - 12, 0, None) * (nd.minimum_filter(al, 5) < .5); c[..., 0] -= pink; c[..., 2] -= pink   # what is left of it on the outline
    al = np.minimum(al, (al + nd.grey_erosion(al, size=3)) / 2); al[al < .06] = 0; im = np.dstack([c, al * 255]).round().astype(np.uint8)
    lab, n = nd.label(im[..., 3] > 60); sz = nd.sum(np.ones(lab.shape), lab, range(1, n + 1)); im[~nd.binary_dilation(np.isin(lab, 1 + np.nonzero(sz > sz.max() * .02)[0]), iterations=2)] = 0
    return Image.fromarray(im, 'RGBA')
box = lambda im: im.crop(im.getbbox())
fit = lambda im, z: im.resize((max(1, round(im.width * z)), max(1, round(im.height * z))), Image.LANCZOS)
def grid(k, c, r): a = src(k); h, w = a.shape[0] / r, a.shape[1] / c; return [[box(cut(a[round(y * h):round((y + 1) * h), round(x * w):round((x + 1) * w)])) for x in range(c)] for y in range(r)]
# hens
W, H = 144, 168; o = Image.new('RGBA', (W * 5, H * 3)); G = grid('hens', 5, 3); z = 160 / max(i.height for r in G for i in r[:3]); z = min(z, 140 / max(i.width for r in G for i in r))
for r, R in enumerate(G):
    for c, i in enumerate(R): i = fit(i, z); o.paste(i, (c * W + (W - i.width) // 2, r * H + H - 4 - i.height), i)
o.save(A + 'hens.webp', quality=92, method=6)
# things: every row keeps one scale and one base line
C = 168; o = Image.new('RGBA', (C * 4, C * 4)); T = grid('hen_things', 4, 3)
for r, R in enumerate(T):
    z = 160 / max(max(i.size) for i in R)
    for c, i in enumerate(R): i = fit(i, z); o.paste(i, (c * C + (C - i.width) // 2, r * C + C - 4 - i.height), i)
b = np.asarray(T[0][3]).copy(); hsv = np.asarray(Image.fromarray(b[..., :3]).convert('HSV')).astype(int); yy, xx = np.mgrid[:b.shape[0], :b.shape[1]]
corn = (((xx - b.shape[1] / 2) / (b.shape[1] * .45)) ** 2 + ((yy - b.shape[0] * .33) / (b.shape[0] * .325)) ** 2 < 1); s = (yy / (b.shape[0] * .62)).clip(0, 1)[..., None]
b[corn, :3] = ((1 - s) * np.array([92, 54, 34]) + s * np.array([142, 88, 54]))[corn]; i = fit(Image.fromarray(b, 'RGBA'), 160 / max(max(i.size) for i in T[0])); o.paste(i, ((C - i.width) // 2, 3 * C + C - 4 - i.height), i)
o.save(A + 'hent.webp', quality=92, method=6)
Image.fromarray(src('hen_bg')).save(A + 'hen_bg.webp', quality=86, method=6)
def straw(im):   # magenta that shone through loose straw: straw-brown (lower half only, the flowers above keep their pink)
    n = np.asarray(im).astype(int).copy(); h = n.shape[0]; m = (np.minimum(n[..., 0], n[..., 2]) - n[..., 1] > 4) & (np.arange(h)[:, None] > h * .55); v = n[..., :3].max(2)[..., None] * np.array([.93, .7, .38]); n[..., :3] = np.where(m[..., None], v, n[..., :3]); return Image.fromarray(n.astype(np.uint8), 'RGBA')
# coops and the jar as they stand in the garden
J = A + 'atlas.json'; j = json.load(open(J)); hd = set(j['hd']); a = src('hen_coops')
def big(k, im, w): im.save(f'{BLD}/{k}.webp', 'WEBP', quality=92, method=6); j['sprites'][k] = [*HH, w, round(w * im.height / im.width)]; hd.add(k); print(k, im.size, j['sprites'][k][2:])
for k, x0, x1, w in ((1, 0, 355, 112), (2, 355, 785, 162), (3, 785, 1344, 206)): big(f'hc_{k}', straw(box(cut(a[:, x0:x1]))), w)
big('hj_jar', T[1][1], 42)
a = src('farm_new')   # the town ranch: as wide on the map as the old ones; the doors of the coop and the barn were drawn open to the back: dark inside
for k, x0, x1, w, door in (('coop', 0, 385, 128, (185, 400, 260, 500)), ('sty', 385, 870, 188, None), ('barn', 870, 1344, 207, (1035, 470, 1165, 604))):
    im = straw(cut(a[:, x0:x1]))
    if door: X0, Y0, X1, Y1 = door[0] - x0, door[1], door[2] - x0, door[3]; g = np.zeros((*a.shape[:2], 4), np.uint8)[:, :x1 - x0]; g[Y0:Y1, X0:X1] = (52, 32, 24, 255); g = Image.fromarray(g, 'RGBA'); g.alpha_composite(im); im = g
    big('rb_' + k, box(im), w)
j['hd'] = sorted(hd); json.dump(j, open(J, 'w'), separators=(',', ':'), ensure_ascii=False)
# bag pictures: the secret jars = the ribbon jar with the pickles in another colour
def icon(k, im): z = 90 / max(im.size); im = fit(im, z); o = Image.new('RGBA', (96, 96)); o.paste(im, ((96 - im.width) // 2, 94 - im.height), im); o.save(f'{A}items2/{k}.webp', 'WEBP', quality=90, method=6)
def tint(im, dh, ds=1.0, dv=1.0):
    n = np.asarray(im).copy(); h = np.asarray(Image.fromarray(n[..., :3]).convert('HSV')).astype(float); ys = np.arange(n.shape[0])[:, None] / n.shape[0]; m = (h[..., 1] > 95) & (ys > .36) & (n[..., 3] > 0) & ~(((h[..., 0] > 235) | (h[..., 0] < 9)) & (ys < .66))
    h[..., 0] = np.where(m, (h[..., 0] + dh) % 256, h[..., 0]); h[..., 1] = np.where(m, np.clip(h[..., 1] * ds, 0, 255), h[..., 1]); h[..., 2] = np.where(m, np.clip(h[..., 2] * dv, 0, 255), h[..., 2]); n[..., :3] = np.asarray(Image.fromarray(h.astype(np.uint8), 'HSV').convert('RGB')); return Image.fromarray(n, 'RGBA')
for k, i in zip(('dong_veg', 'dong_fish', 'dong_egg'), T[2]): icon(k, i)
for k, t in dict(dk_fire=(-14, 1.1, .95), dk_sweet=(-32, .8, 1.1), dk_durian=(22, .8, 1.12), dk_sea=(-9, .42, 1.2), dk_sun=(10, 1.1, 1.1), dk_gold=(18, 1.2, 1.2)).items(): icon(k, tint(T[2][3], *t))
e = T[0][2]; n = np.asarray(e).copy(); w, h = e.size; hs = np.asarray(Image.fromarray(n[..., :3]).convert('HSV')).astype(int); yy, xx = np.mgrid[:h, :w]
m = ((xx - w * .495) / (w * .132)) ** 2 + ((yy - h * .42) / (h * .225)) ** 2 < 1; n[~m] = 0; icon('gold_egg', box(Image.fromarray(n, 'RGBA')))
