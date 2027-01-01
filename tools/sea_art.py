#!/usr/bin/env python3
"""🛖 Pictures of the village on the water (2 Jan, user: no need to wait for drawn ones, dress the scene yourself).
Put together from the game's own sharp pictures (assets/bld) + stilts, hulls, nets and lanterns drawn here, 2 px = 1 game px.
-> public/assets/sea.webp + sea.json ({k: 2, s: {name: [x, y, w, h, foot]}}), public/assets/season/w/sea.webp = the same with snow.
   python3 tools/sea_art.py [preview.png]      foot = how many px of the picture lie below the spot it stands on"""
import colorsys, json, math, random, sys
import numpy as np
from PIL import Image, ImageDraw
A = 'public/assets/'
at = json.load(open(A + 'atlas.json'))['sprites']; AT = None
T = 96; OUT = (52, 32, 24, 255); random.seed(7)
W0, W1, W2, W3, W4 = (71, 43, 32, 255), (112, 69, 47, 255), (150, 94, 60, 255), (184, 122, 76, 255), (222, 164, 106, 255)   # wood, dark to light (same family as the decks: DK in seaview.js)
FO, FO2 = (233, 251, 246, 235), (233, 251, 246, 120)

def pic(n, w=None, h=None):
    global AT
    try: im = Image.open(f'{A}{n if "/" in n else "bld/" + n}.webp').convert('RGBA')
    except FileNotFoundError:
        AT = AT or Image.open(A + 'atlas.webp').convert('RGBA'); x, y, a, b = at[n][:4]; im = AT.crop((x, y, x + a, y + b))
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    return fit(im, w, h)
def fit(im, w=None, h=None):
    if w or h:
        w, h = w or round(im.width * h / im.height), h or round(im.height * w / im.width)
        im = im.resize((w, h), Image.LANCZOS if w < im.width else Image.NEAREST)
    return hard(im)
def hard(im): a = np.array(im); a[..., 3] = np.where(a[..., 3] > 110, 255, 0); return Image.fromarray(a)
def new(w, h): return Image.new('RGBA', (w, h), (0, 0, 0, 0))
def put(im, p, x, y): im.alpha_composite(p, (int(x), int(y)))        # top left
def foot(im, p, cx, by): put(im, p, cx - p.width / 2, by - p.height)   # middle of its foot
def hsv(im, f):   # f(h, s, v arrays) -> h, s, v
    a = np.array(im).astype(float); r, g, b = a[..., 0] / 255, a[..., 1] / 255, a[..., 2] / 255; mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b); d = mx - mn + 1e-9
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6; s = d / (mx + 1e-9); h, s, v = f(h, s, mx)
    h, s, v = h % 1, np.clip(s, 0, 1), np.clip(v, 0, 1); i = np.floor(h * 6).astype(int) % 6; f2 = h * 6 - np.floor(h * 6); p, q, t = v * (1 - s), v * (1 - f2 * s), v * (1 - (1 - f2) * s)
    a[..., 0] = np.choose(i, [v, q, p, p, t, v]) * 255; a[..., 1] = np.choose(i, [t, v, v, q, p, p]) * 255; a[..., 2] = np.choose(i, [p, p, t, v, v, q]) * 255
    return Image.fromarray(a.round().astype('uint8'))
def turn(im, lo, hi, to, sat=1, val=1, smin=.3, box=None):   # colours between two hues go to another one, light and shade stay
    def f(h, s, v):
        m = ((h >= lo) & (h <= hi) if lo <= hi else (h >= lo) | (h <= hi)) & (s > smin) & (v > .16)
        if box: yy, xx = np.mgrid[:h.shape[0], :h.shape[1]]; m &= (yy >= box[1] * h.shape[0]) & (yy < box[3] * h.shape[0]) & (xx >= box[0] * h.shape[1]) & (xx < box[2] * h.shape[1])
        return np.where(m, to, h), np.where(m, s * sat, s), np.where(m, v * val, v)
    return hsv(im, f)
def rect(d, x, y, w, h, c): d.rectangle((x, y, x + w - 1, y + h - 1), fill=c)
def post(d, x, y, h, w=14):   # a pole with light on its left side; standing in the water
    rect(d, x - w // 2 - 2, y, w + 4, h, OUT); rect(d, x - w // 2, y, w, h, W1); rect(d, x - w // 2 + 2, y, 3, h, W3); rect(d, x + w // 2 - 4, y, 4, h, W0)
    for i in range(y + 14, y + h - 12, 26): rect(d, x - w // 2, i, w, 2, W0)
def foam(d, x, y, r=18): rect(d, x - r, y, r * 2, 4, FO); rect(d, x - r - 8, y + 4, 16, 3, FO2); rect(d, x + r - 8, y + 4, 16, 3, FO2); rect(d, x - r + 6, y - 4, r, 3, FO2)
def beam(d, x, y, w, h=16):   # the edge of a floor
    rect(d, x - 2, y - 2, w + 4, h + 4, OUT); rect(d, x, y, w, h, W2); rect(d, x, y, w, 4, W4); rect(d, x, y + h - 4, w, 4, W1)
    for i in range(x + 30, x + w - 10, 44): rect(d, i, y + 4, 2, h - 6, W0)
def stairs(d, cx, y, w, n, step=14):
    for i in range(n): beam(d, cx - w // 2 - i * 3, y + i * step, w + i * 6, step - 2)
def rope(d, pts, c=(214, 184, 130, 255), dk=(96, 66, 44, 255), w=3):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]): d.line((x0, y0 + 2, x1, y1 + 2), fill=dk, width=w + 1); d.line((x0, y0, x1, y1), fill=c, width=w)
def sag(x0, y0, x1, y1, s, n=14): return [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n + s * 4 * (i / n) * (1 - i / n)) for i in range(n + 1)]
def lantern(im, cx, y, c=((255, 214, 120), (240, 150, 60)), r=11):   # a paper lantern on a short string
    d = ImageDraw.Draw(im); d.line((cx, y - 8, cx, y), fill=OUT, width=3); d.ellipse((cx - r - 2, y - 1, cx + r + 2, y + r * 2 + 1), fill=OUT); d.ellipse((cx - r, y + 1, cx + r, y + r * 2 - 1), fill=c[1]); d.ellipse((cx - r + 4, y + 3, cx + r - 4, y + r * 2 - 4), fill=c[0]); rect(d, cx - 4, y - 2, 8, 4, W0); rect(d, cx - 4, y + r * 2 - 2, 8, 4, W0); d.line((cx, y + r * 2, cx, y + r * 2 + 8), fill=c[1], width=3)
TEAL = ((190, 244, 226), (70, 168, 160)); CORAL = ((255, 206, 170), (226, 104, 84)); SUN = ((255, 236, 160), (240, 170, 60))
def worn(im):   # nobody lives there: grey wood, dark windows
    def f(h, s, v):
        k = np.clip((v - .84) / .12, 0, 1) * np.clip((s - .5) / .2, 0, 1) * ((h > .118) & (h < .18)); return h, s * (.5 - .25 * k), v * (.74 - .5 * k)
    return hsv(im, f)
def board(im, x0, y0, x1, y1, w=16):   # a plank nailed on
    d = ImageDraw.Draw(im); d.line((x0, y0, x1, y1), fill=OUT, width=w + 5); d.line((x0, y0, x1, y1), fill=(146, 120, 98, 255), width=w); d.line((x0, y0 - 4, x1, y1 - 4), fill=(188, 162, 134, 255), width=3)
    for x, y in ((x0 + (x1 - x0) * .12, y0 + (y1 - y0) * .12), (x0 + (x1 - x0) * .88, y0 + (y1 - y0) * .88)): d.ellipse((x - 3, y - 3, x + 3, y + 3), fill=(60, 52, 50, 255))

def house(p, legs=5, up=56, extra=None, stair=112, pad=70):
    """p on a floor that stands on stilts; its stairs come down to the deck in front. foot = the lower edge of the stairs."""
    w, h = p.width + pad * 2, p.height + 60 + up + 44; im = new(w, h); d = ImageDraw.Draw(im); fy = 60 + p.height - 26; x0, fw = pad - 34, p.width + 68
    for i in range(legs):
        x = x0 + 20 + round(i * (fw - 40) / (legs - 1)); post(d, x, fy + 10, up + 18); foam(d, x, fy + up + 22)
    d.line((x0 + 24, fy + 20, x0 + 100, fy + up + 10), fill=W0, width=7); d.line((x0 + fw - 24, fy + 20, x0 + fw - 100, fy + up + 10), fill=W0, width=7)
    beam(d, x0, fy, fw, 20); put(im, p, pad, 60)
    for s in (0, 1):   # a rail at both ends of the floor
        xs = [x0 + 6, x0 + 44] if not s else [x0 + fw - 44, x0 + fw - 6]
        for x in xs: rect(d, x - 5, fy - 42, 10, 44, OUT); rect(d, x - 3, fy - 40, 6, 42, W2); rect(d, x - 3, fy - 40, 2, 42, W4)
        rect(d, xs[0], fy - 36, xs[1] - xs[0], 7, OUT); rect(d, xs[0], fy - 35, xs[1] - xs[0], 4, W3)
    stairs(d, w // 2, fy + 8, stair, max(3, (up + 30) // 14)); 
    if extra: extra(im, d, pad, 60, fy, x0, fw)
    return im, 26
def dry(n=4, w=150, h=130, fish=('mackerel', 'bream', 'anchovy', 'cod')):   # a rack with fish hung up to dry
    im = new(w, h); d = ImageDraw.Draw(im)
    for x in (14, w - 14): d.line((x - 10, h - 4, x, 10), fill=OUT, width=12); d.line((x + 10, h - 4, x, 10), fill=OUT, width=12); d.line((x - 10, h - 6, x, 12), fill=W2, width=6); d.line((x + 10, h - 6, x, 12), fill=W1, width=6)
    for y in (16, 62): rect(d, 4, y - 5, w - 8, 11, OUT); rect(d, 6, y - 3, w - 12, 7, W3); rect(d, 6, y - 3, w - 12, 2, W4)
    for r, y in enumerate((20, 66)):
        for i in range(n):
            f = fit(Image.open(f'{A}fish/s/{fish[(i + r) % len(fish)]}.webp').convert('RGBA'), 40).rotate(-90, expand=True, resample=Image.NEAREST); f = turn(f, 0, 1, .09, .75, .95, 0); put(im, f, 26 + i * (w - 52) / n + (w - 52) / n / 2 - f.width / 2, y)
    return im
def boat(kind, cloth, goods, flag):
    """a market boat seen from its long side: hull, goods on show, a striped cloth roof on four bamboo poles"""
    w, h = 470, 330; im = new(w, h); d = ImageDraw.Draw(im); cx = w / 2; L = 216
    top = lambda u: 222 - 40 * abs(u) ** 3.2 - (16 * max(0, abs(u) - .82) / .18); bot = lambda u: 300 - 74 * abs(u) ** 3.6
    for x in (cx - 118, cx + 118): post(d, int(x), 80, 150, 9)   # the back poles
    a = np.zeros((h, w, 4), 'uint8'); bands = [W4, W3, W2, W2, W1, W1]
    for x in range(int(cx - L), int(cx + L)):
        u = (x - cx) / L; t, b = top(u), bot(u)
        for y in range(int(t), int(b) + 1):
            k = (y - t) / max(1, b - t); c = bands[min(5, int(k * 6))]; f = (k * 6) % 1
            if k < .17: c = flag if k > .05 else tuple(min(255, int(q * 1.25)) for q in flag[:3]) + (255,)
            elif f < .12 * 6 * 6 / max(8, b - t): c = W0
            if abs(u) > .9: c = tuple(int(q * .86) for q in c[:3]) + (255,)
            a[y, x] = c
        for o in range(4): a[max(0, int(t) - 1 - o), x] = OUT; a[min(h - 1, int(b) + 1 + o), x] = OUT
    im = Image.alpha_composite(im, Image.fromarray(a)); d = ImageDraw.Draw(im)
    for s in (-1, 1):   # ribbons on the bow and the stern
        x = cx + s * (L - 6); d.ellipse((x - 11, 148, x + 11, 176), fill=OUT); d.ellipse((x - 8, 151, x + 8, 173), fill=W3)
        for i, c in enumerate(((232, 96, 110, 255), (250, 208, 96, 255), (96, 196, 170, 255))): d.line((x, 170, x - s * (4 + i * 8), 206 - i * 3), fill=OUT, width=10); d.line((x, 170, x - s * (4 + i * 8), 204 - i * 3), fill=c, width=6)
    # the goods: two rows of crates, the back one higher
    for row, (y, n, g) in enumerate(((166, 4, goods[0]), (206, 5, goods[1]))):
        cw = 62 if row == 0 else 64
        for i in range(n):
            x = cx - n * cw / 2 + i * cw; rect(d, x, y - 20, cw - 2, 32, OUT); rect(d, x + 3, y - 17, cw - 8, 26, (56, 34, 26, 255))
            p = g[i % len(g)]; p = fit(p, 44) if p.width >= p.height else fit(p, None, 42)
            for q in ((.28, 2), (.72, 2), (.5, 8)): put(im, p, x + cw * q[0] - p.width / 2, y - 2 - p.height * .62 + q[1] - 6)
            d = ImageDraw.Draw(im); rect(d, x, y, cw - 2, 20, OUT); rect(d, x + 3, y + 2, cw - 8, 15, W2); rect(d, x + 3, y + 2, cw - 8, 3, W4); rect(d, x + 3, y + 10, cw - 8, 2, W0)
    hull = Image.fromarray(a); m = np.array(hull); yy = np.arange(h)[:, None]; tt = np.array([top((x - cx) / L) if abs(x - cx) < L else 999 for x in range(w)])[None, :]; m[(yy < tt - 5)] = 0; im = Image.alpha_composite(im, Image.fromarray(m)); d = ImageDraw.Draw(im)
    for x in (cx - 150, cx + 150): post(d, int(x), 74, 138, 10)
    # the cloth roof: arched top, scalloped edge
    n = 10; rw = 348; x0 = cx - rw / 2; cw = rw / n
    for i in range(n):
        c = cloth[i % 2]; dk = tuple(int(q * .82) for q in c[:3]) + (255,); xa, xb = x0 + i * cw, x0 + (i + 1) * cw; lift = lambda x: 34 * (1 - ((x - cx) / (rw / 2)) ** 2)
        ta, tb = 52 - lift(xa), 52 - lift(xb); ins = lambda x: (cx - x) * .1
        d.polygon([(xa + ins(xa), ta), (xb + ins(xb), tb), (xb, 92), (xa, 92)], fill=c, outline=None); d.polygon([(xa, 80), (xb, 80), (xb, 92), (xa, 92)], fill=dk)
        d.pieslice((xa, 76, xb, 112), 0, 180, fill=OUT); d.pieslice((xa + 3, 76, xb - 3, 108), 0, 180, fill=c)
    pts = [(x0 + k * 4 + (cx - (x0 + k * 4)) * .1, 50 - 34 * (1 - ((x0 + k * 4 - cx) / (rw / 2)) ** 2)) for k in range(int(rw / 4) + 1)]; d.line(pts, fill=OUT, width=5); d.line((x0, 92, pts[0][0], pts[0][1]), fill=OUT, width=5); d.line((x0 + rw, 92, pts[-1][0], pts[-1][1]), fill=OUT, width=5)
    for x, c in ((cx - 128, SUN), (cx + 128, SUN)): lantern(im, int(x), 116, c, 10)
    for i in range(9): foam(d, int(cx - 168 + i * 42), int(bot((-168 + i * 42) / L)) + 2, 20)
    return im, 40
def tower(broken=False):
    legs = pic('d_windpump'); legs = legs.crop((0, int(legs.height * .5), legs.width, legs.height)); legs = legs.crop(legs.getbbox()); legs = fit(legs, 250, 350)
    lamp = pic('d_lighthouse'); lamp = lamp.crop((0, 0, lamp.width, int(lamp.height * .405))); lamp = fit(lamp.crop(lamp.getbbox()), 236)
    im = new(330, 700); d = ImageDraw.Draw(im); cx = 165
    foot(im, legs, cx, 690); d = ImageDraw.Draw(im)
    lamp = turn(lamp, .94, .05, .49, .8, .95)   # the red cap turns sea green
    if broken: lamp = worn(lamp).rotate(7, expand=True, resample=Image.NEAREST)
    beam(d, 42, 338, 246, 20)
    for x in (58, 272): d.line((x, 356, cx + (x - cx) * .55, 400), fill=OUT, width=15); d.line((x, 356, cx + (x - cx) * .55, 400), fill=W2, width=9)
    foot(im, lamp, cx + (12 if broken else 0), 362 if broken else 346); d = ImageDraw.Draw(im); beam(d, 42, 338, 246, 20)
    if not broken:
        for s in (-1, 1):
            P = sag(cx + s * 118, 352, cx + s * 150, 640, 18); rope(d, P)
            for i, c in ((3, SUN), (7, TEAL), (11, CORAL)): lantern(im, int(P[i][0]), int(P[i][1]) + 8, c, 10)
        foot(im, pic('d_shells', 64), cx - 70, 690)
    else:
        im = worn(im); board(im, 96, 470, 236, 430); board(im, 90, 600, 190, 636)
    return im, 10
def flag(c): return c + (255,)

def build():
    S = {}
    veg = [fit(c, 46) for c in garden()]; F = lambda *n: [fit(Image.open(f'{A}fish/s/{x}.webp').convert('RGBA'), 60) for x in n]; dish = lambda *n: [pic(x, 52) for x in n]
    # 🏠 homes
    def e1(im, d, px, py, fy, x0, fw):
        foot(im, pic('hy_jar', 52), x0 + 30, fy + 6); foot(im, pic('o_potpalm', 84), x0 + fw - 26, fy + 8)
        for dx, dy, c in ((20, 262, CORAL), (52, 268, SUN), (418, 268, TEAL), (450, 262, CORAL)): lantern(im, px + dx, py + dy, c)   # under the eaves
    p = turn(pic('hu_2', 470), .95, .045, .49, .78, .98, .45, (0, 0, 1, .47)); S['home1'] = house(p, 6, extra=e1); base1 = p
    def e2(im, d, px, py, fy, x0, fw):
        foot(im, pic('ladder', 50), x0 + 42, fy + 4); foot(im, pic('firewood', 92), x0 + fw - 48, fy + 8)
        for i in range(4): d.line((x0 + fw - 30 + i * 8, fy + 2, x0 + fw - 14 + i * 8, fy - 150 - i * 6), fill=OUT, width=11); d.line((x0 + fw - 30 + i * 8, fy, x0 + fw - 14 + i * 8, fy - 148 - i * 6), fill=(W3, W4, W2, W3)[i], width=6)
        rope(d, [(x0 + fw - 34, fy - 62), (x0 + fw + 14, fy - 70)], w=4)
    p = turn(pic('hu_1', 440), .97, .06, .57, .42, 1.02, .3, (0, 0, 1, .46)); S['home2'] = house(p, 5, extra=e2); base2 = p
    def e3(im, d, px, py, fy, x0, fw):
        foot(im, pic('d_shells', 74), x0 + 40, fy + 8); foot(im, pic('d_ringpost', 58), x0 + fw - 30, fy + 10)
        for i, n in enumerate(('d_shells', 'd_coconut')): foot(im, pic(n, 50), x0 + 96 + i * (fw - 190), fy + 10)
        P = sag(px + 30, py + 190, px + 330, py + 190, 20, 12)
    p = turn(pic('h_cottage4_f', 380), .17, .33, .118, 1.02, 1.18, .25, (0, 0, 1, .48)); p = turn(p, .2, .45, .5, 1.5, 1.02, .06, (.12, .48, .88, .82)); S['home3'] = house(p, 5, extra=e3, stair=96); base3 = p
    def no(im, d, px, py, fy, x0, fw): pass
    for k, p, n in (('home1', base1, 6), ('home2', base2, 5), ('home3', base3, 5)):
        im, f = house(p, n, stair=96 if k == 'home3' else 112); im = worn(im); cx = im.width // 2; fy = 60 + p.height - 26; board(im, cx - 52, fy - 96, cx + 52, fy - 124); board(im, cx - 54, fy - 50, cx + 50, fy - 30); S[k + '_0'] = (im, f)
    p = pic('hh_house', 560); q = hsv(p, lambda h, s, v: (np.where((h > .7) & (h < .9), .58, h), np.where((h > .7) & (h < .9), s * .32, s * .62), np.where((h > .96) | (h < .02), v * .42, v * .8))); im = new(620, q.height + 40); put(im, q, 30, 10); d = ImageDraw.Draw(im)
    for x in (88, 176, 444, 532): foam(d, x, q.height - 22)
    cx = 310; board(im, cx - 54, 322, cx + 54, 288); board(im, cx - 52, 356, cx + 54, 372); S['shut'] = (im, 34)
    # 🛶 the boats
    W = (250, 240, 214, 255)
    S['boat1'] = boat('veg', [(96, 170, 92, 255), W], [veg[:4], veg[4:9]], flag((74, 140, 84)))
    S['boat2'] = boat('fish', [(64, 160, 178, 255), W], [F('mackerel', 'bream', 'bonito', 'cod'), F('crab', 'carp', 'snapper' if has('snapper') else 'bluegill', 'bluecrab', 'flounder')], flag((52, 128, 150)))
    S['boat3'] = boat('ore', [(232, 142, 62, 255), W], [[pic('in_cu', 52), pic('in_ag', 52), pic('in_au', 52), pic('or_cu', 52)], [pic('or_ag', 52), pic('or_cu', 52), pic('in_cu', 52), pic('or_au', 52), pic('in_ag', 52)]], flag((196, 104, 44)))
    S['boat4'] = boat('dish', [(206, 84, 84, 255), W], [dish('dish/fish_congee', 'it/tomyum', 'dish/fish_congee', 'it/noodle'), dish('it/somtam', 'it/grilled_fish', 'it/khaotom', 'it/fried_rice', 'it/tomyum')], flag((168, 62, 62)))
    b = pic('s_boat', 250); im = new(300, b.height + 20); put(im, b, 25, 0); d = ImageDraw.Draw(im)
    for x in (90, 150, 210): foam(d, x, b.height - (2 if x == 150 else 18), 26)
    S['phaiboat'] = (im, 20)
    S['tower'] = tower(); S['tower_0'] = tower(True)
    # 🐟 small things of the village
    S['rack'] = (dry(), 4)
    im = new(330, 150); d = ImageDraw.Draw(im)   # washing on a line
    for x in (14, 316): post(d, x, 10, 136, 10)
    P = sag(14, 24, 316, 24, 10); rope(d, P)
    for i, (x, c, w, h) in enumerate(((40, (240, 232, 210), 46, 54), (98, (84, 176, 178), 40, 66), (150, (238, 168, 92), 54, 50), (216, (222, 104, 100), 38, 60), (264, (250, 222, 132), 36, 46))):
        rect(d, x - 2, 30, w + 4, h + 4, OUT); rect(d, x, 32, w, h, flag(c)); rect(d, x, 32, 5, h, flag(tuple(min(255, int(q * 1.12)) for q in c))); rect(d, x + w - 7, 32, 7, h, flag(tuple(int(q * .8) for q in c))); rect(d, x, 32 + h - 10, w, 3, flag(tuple(int(q * .72) for q in c)))
        for z in (x + 5, x + w - 10): rect(d, z, 24, 5, 14, W4)
    S['wash'] = (im, 4)
    im = new(96, 96); d = ImageDraw.Draw(im)   # crab traps, one on the other
    for x, y, w in ((4, 50, 88), (16, 12, 64)):
        rect(d, x, y, w, 42, OUT); rect(d, x + 4, y + 4, w - 8, 34, (74, 52, 40, 255))
        for i in range(x + 8, x + w - 6, 10): rect(d, i, y + 4, 3, 34, (196, 152, 98, 255))
        for i in (y + 12, y + 24): rect(d, x + 4, i, w - 8, 3, (168, 122, 76, 255))
        rect(d, x + 2, y + 2, w - 4, 4, W4)
    put(im, fit(Image.open(A + 'fish/s/crab.webp').convert('RGBA'), 40), 26, 54); S['traps'] = (im, 4)
    im = new(80, 190); d = ImageDraw.Draw(im); d.line((34, 184, 30, 120, 38, 60, 30, 20), fill=OUT, width=18); d.line((34, 184, 30, 120, 38, 60, 30, 20), fill=(196, 172, 140, 255), width=11); d.line((31, 184, 27, 120, 35, 60, 27, 20), fill=(232, 212, 180, 255), width=4); d.line((30, 28, 62, 22), fill=OUT, width=13); d.line((30, 28, 62, 22), fill=(214, 190, 156, 255), width=7)
    lantern(im, 60, 40, SUN, 16); rope(d, [(20, 120), (42, 124)], w=5); rope(d, [(20, 130), (42, 134)], w=5); S['lamp'] = (im, 4)   # driftwood lamp
    im = new(64, 210); d = ImageDraw.Draw(im); post(d, 32, 14, 190, 13); d.ellipse((18, 2, 46, 24), fill=OUT); d.ellipse((21, 5, 43, 20), fill=W4); rope(d, [(20, 60), (44, 64)], w=5); S['pole'] = (im, 4)   # what the strings of lanterns hang on
    im = new(430, 300); d = ImageDraw.Draw(im); S['rug'] = (rug(), 0)
    im = new(70, 74); d = ImageDraw.Draw(im); d.polygon([(4, 30), (66, 30), (56, 72), (14, 72)], fill=OUT); d.polygon([(8, 34), (62, 34), (53, 69), (17, 69)], fill=(206, 160, 100, 255))
    for i in range(12, 60, 8): d.line((i, 34, i - 2 if i < 35 else i - 4, 69), fill=(150, 104, 62, 255), width=2)
    for y in (44, 56): rect(d, 12, y, 46, 2, (150, 104, 62, 255))
    put(im, pic('d_shells', 56), 7, 2); S['basket'] = (im, 2)
    im = new(188, 150); foot(im, pic('gr_bench', 180), 94, 148); S['bench'] = (im, 2)
    S['board'] = (sign(), 4)
    im = new(200, 210); d = ImageDraw.Draw(im)   # the big pot, hung over the fire from three poles
    for x in (16, 184): d.line((x, 202, 100, 16), fill=OUT, width=15); d.line((x, 200, 100, 18), fill=W2, width=9); d.line((x - 2, 200, 98, 18), fill=W4, width=3)
    d.line((100, 20, 100, 74), fill=OUT, width=6); d.line((100, 20, 100, 74), fill=(150, 140, 132, 255), width=2); rope(d, [(84, 30), (116, 30)], w=5); rope(d, [(82, 38), (118, 38)], w=5)
    d.arc((52, 62, 148, 140), 180, 360, fill=OUT, width=5); d.ellipse((38, 78, 162, 154), fill=OUT); d.ellipse((42, 82, 158, 150), fill=(74, 62, 60, 255)); d.ellipse((50, 92, 76, 134), fill=(104, 90, 84, 255)); d.ellipse((46, 84, 154, 116), fill=(44, 34, 34, 255)); d.ellipse((52, 88, 148, 112), fill=(226, 132, 62, 255)); d.ellipse((66, 92, 104, 104), fill=(246, 190, 96, 255)); put(im, fit(Image.open(A + 'fish/s/crab.webp').convert('RGBA'), 36), 92, 80)
    S['pot'] = (im, 2)
    for k, c in (('lan0', SUN), ('lan1', CORAL), ('lan2', TEAL)): im = new(40, 50); lantern(im, 20, 10, c, 12); S[k] = (im, 0)   # the lanterns on the strings (drawn swinging: seaview.js)
    S['shell'] = (shell(), 2)
    return S
def has(n):
    import os; return os.path.exists(f'{A}fish/s/{n}.webp')
def garden():   # nine grown vegetables from the garden's own sheet, without their soil
    im = Image.open(A + 'garden-crops.webp').convert('RGBA'); c = 96; L = []
    for cx, cy in ((1, 6), (2, 6), (3, 6), (4, 6), (1, 7), (2, 7), (0, 9), (2, 10), (3, 10)):
        p = im.crop((cx * c, cy * c, cx * c + c, cy * c + c)); p = p.crop((0, 0, c, int(c * .84))); L.append(hard(p.crop(p.getbbox())))
    return L
def rug():   # a round woven mat with a star of the sea: lies flat in the middle of the deck
    w, h = 400, 300; a = np.zeros((h, w, 4), 'uint8'); cream, teal, coral, straw, dk = (240, 222, 178), (74, 158, 156), (224, 116, 92), (212, 168, 104), (116, 76, 50)
    for y in range(h):
        for x in range(w):
            u, v = (x - w / 2) / (w / 2 - 6), (y - h / 2) / (h / 2 - 6); r = math.hypot(u, v); t = math.atan2(v, u)
            if r > 1.0: 
                if r < 1.05 and int(t * 40) % 2: a[y, x] = dk + (255,)
                continue
            star = .30 + .16 * math.cos(5 * (t + math.pi / 2)) + .05 * math.cos(10 * (t + math.pi / 2)); c = coral if r < star else dk if r < star + .022 else cream if r < .58 else teal if r < .66 else straw if r < .82 else teal if r < .86 else cream if r < .95 else dk
            if .66 <= r < .82 and int((t + math.pi) * 24 / math.pi) % 2 and .70 < r < .78: c = coral
            k = 1 - .07 * (int(r * 46) % 2) - (.05 if (x // 2 + y // 2) % 2 else 0); a[y, x] = tuple(int(q * k) for q in c) + (255,)
    return Image.fromarray(a)
def sign():   # the board of what the village lacks: thatch roof, blank papers
    im = new(190, 200); d = ImageDraw.Draw(im)
    for x in (30, 160): post(d, x, 60, 134, 14)
    rect(d, 16, 64, 158, 92, OUT); rect(d, 21, 69, 148, 82, W2); rect(d, 21, 69, 148, 5, W4)
    for y in (95, 122): rect(d, 21, y, 148, 2, W0)
    for x, y, w, h, c in ((32, 80, 40, 48, (250, 240, 214)), (80, 76, 34, 40, (255, 226, 150)), (122, 84, 38, 50, (250, 240, 214)), (82, 122, 34, 24, (190, 230, 222))):
        rect(d, x - 2, y - 2, w + 4, h + 4, W0); rect(d, x, y, w, h, flag(c)); rect(d, x + w // 2 - 3, y - 3, 6, 6, (214, 74, 66, 255))
        for i in range(y + 10, y + h - 6, 8): rect(d, x + 6, i, w - 12 - (i % 3) * 4, 2, (176, 146, 110, 255))
    t = pic('d_haystack'); t = t.crop((0, int(t.height * .52), t.width, t.height)); t = fit(t, 190, 62); put(im, t, 0, 12); rect(d, 34, 8, 122, 10, OUT); rect(d, 36, 10, 118, 6, W3); return im

def shell():   # the lamp of whoever helped: a great shell on a piece of driftwood, lit from inside
    im = new(120, 150); d = ImageDraw.Draw(im); d.ellipse((18, 122, 102, 146), fill=OUT); d.ellipse((22, 125, 98, 142), fill=(150, 108, 74, 255)); d.ellipse((28, 126, 92, 135), fill=(190, 146, 104, 255))
    for a, b in (((40, 132), (54, 96)), ((80, 132), (66, 96)), ((60, 134), (60, 92))): d.line((*a, *b), fill=OUT, width=15); d.line((*a, *b), fill=(214, 186, 150, 255), width=9)
    d.ellipse((8, 84, 112, 112), fill=OUT); d.ellipse((12, 87, 108, 108), fill=(226, 150, 120, 255)); d.ellipse((18, 88, 102, 102), fill=(255, 226, 196, 255))
    cx, cy, n = 60, 96, 9; pts = [(cx + math.cos(math.pi + i * math.pi / 60) * (50 + 3 * math.cos(i * math.pi * n / 30)), cy + math.sin(math.pi + i * math.pi / 60) * (80 + 4 * math.cos(i * math.pi * n / 30))) for i in range(61)]
    d.polygon(pts, fill=OUT); pts2 = [(cx + (x - cx) * .93, cy + (y - cy) * .95) for x, y in pts]; d.polygon(pts2, fill=(246, 172, 132, 255))
    for i in range(n): 
        a = math.pi + (i + .5) * math.pi / n; b = math.pi / n * .34; d.polygon([(cx, cy), (cx + math.cos(a - b) * 46, cy + math.sin(a - b) * 74), (cx + math.cos(a + b) * 46, cy + math.sin(a + b) * 74)], fill=(255, 214, 172, 255) if i % 2 else (255, 196, 158, 255))
    d.ellipse((44, 62, 76, 94), fill=(255, 190, 96, 255)); d.ellipse((47, 65, 73, 91), fill=(255, 236, 168, 255)); d.ellipse((52, 69, 64, 80), fill=(255, 253, 236, 255)); return im

def sides():   # the same piece seen from its end
    R = {}; im = new(74, 130); d = ImageDraw.Draw(im)   # rack: one pair of legs, the two bars end on, a fish in front of the others
    for x0, x1 in ((8, 37), (66, 37)): d.line((x0, 126, x1, 10), fill=OUT, width=12); d.line((x0, 124, x1, 12), fill=W2, width=6)
    for y, n in ((16, 'mackerel'), (62, 'bream')):
        for k in (-7, 5): f = fit(Image.open(f'{A}fish/s/{n}.webp').convert('RGBA'), 40).rotate(-90, expand=True, resample=Image.NEAREST); f = turn(f, 0, 1, .09, .75, .95 if k > 0 else .8, 0); f = f.resize((max(8, f.width * 2 // 3), f.height), Image.NEAREST); put(im, f, 37 + k - f.width / 2, y + 4)
        rect(d, 28, y - 7, 18, 14, OUT); rect(d, 30, y - 5, 14, 10, W3); rect(d, 33, y - 3, 8, 6, W4)
    R['rack'] = im
    im = new(70, 150); d = ImageDraw.Draw(im); post(d, 35, 10, 136, 10)   # washing: the near post, the cloths one behind the other
    for x, c, h in ((44, (222, 104, 100), 60), (36, (84, 176, 178), 66), (26, (240, 232, 210), 54)): rect(d, x - 11, 30, 16, h + 4, OUT); rect(d, x - 9, 32, 12, h, flag(c)); rect(d, x - 9, 32, 3, h, flag(tuple(min(255, int(q * 1.12)) for q in c))); rect(d, x - 9, 32 + h - 10, 12, 3, flag(tuple(int(q * .72) for q in c)))
    rect(d, 31, 14, 9, 12, W4); R['wash'] = im
    im = new(84, 200); d = ImageDraw.Draw(im); post(d, 42, 60, 134, 16); rect(d, 32, 66, 21, 88, OUT); rect(d, 35, 69, 15, 82, W2); rect(d, 35, 69, 4, 82, W4)
    t = pic('d_haystack'); t = t.crop((0, int(t.height * .52), t.width, t.height)); t = fit(t, 84, 62).resize((84, 62), Image.NEAREST); put(im, t, 0, 12); rect(d, 34, 8, 17, 10, OUT); rect(d, 36, 10, 13, 6, W3); R['board'] = im
    return R

def works():   # the four pieces that work for a home (part 3): a laid tray, a drying table, a tub of fish, what the tide brought
    R = {}; F = lambda n, h: fit(Image.open(f'{A}fish/s/{n}.webp').convert('RGBA'), h); dish = lambda n, w: pic(n, w)
    im = new(190, 130); d = ImageDraw.Draw(im)   # meal: a round tray on three feet
    for x in (34, 95, 156): rect(d, x - 9, 88, 18, 38, OUT); rect(d, x - 6, 88, 12, 35, W2); rect(d, x - 6, 88, 4, 35, W4)
    d.ellipse((4, 24, 186, 114), fill=OUT); d.ellipse((8, 34, 182, 110), fill=W1); d.ellipse((8, 26, 182, 102), fill=W3); d.ellipse((16, 31, 174, 96), fill=W4); d.ellipse((22, 35, 168, 92), fill=(206, 148, 92, 255))
    for n, w, x, y in (('dish/fish_congee', 58, 66, 12), ('it/tomyum', 54, 18, 34), ('it/grilled_fish', 56, 116, 34), ('it/fried_rice', 54, 68, 48)): put(im, dish(n, w), x, y)
    R['meal'] = im
    im = new(210, 140); d = ImageDraw.Draw(im)   # dry: a slanted table of bamboo, fish laid out in the sun
    for x in (22, 188): rect(d, x - 8, 60, 16, 76, OUT); rect(d, x - 5, 60, 10, 73, W2); rect(d, x - 5, 60, 3, 73, W4)
    d.polygon([(22, 10), (188, 10), (206, 96), (4, 96)], fill=OUT); d.polygon([(26, 14), (184, 14), (200, 88), (10, 88)], fill=(214, 176, 112, 255))
    for k in range(1, 9): y = 14 + k * 8.2; x = 16 * k / 9; d.line((26 - x, y, 184 + x, y), fill=(172, 128, 76, 255), width=2)
    for x in (62, 105, 148): d.line((x, 14, x + (x - 105) * .16, 88), fill=(150, 104, 62, 255), width=4)
    rect(d, 4, 88, 203, 12, OUT); rect(d, 7, 90, 197, 7, W3); rect(d, 7, 90, 197, 2, W4)
    for i, (n, x, y) in enumerate((('mackerel', 30, 15), ('bream', 83, 13), ('cod', 133, 15), ('bream', 20, 48), ('mackerel', 80, 50), ('cod', 138, 50))): f = turn(F(n, 44), 0, 1, .085, .8, .95, 0); put(im, f, x, y)
    R['dry'] = im
    im = new(190, 142); d = ImageDraw.Draw(im)   # pen: half a barrel of sea water, fish going round, a net on floats
    d.polygon([(6, 46), (184, 46), (168, 128), (22, 128)], fill=OUT); d.ellipse((22, 108, 168, 140), fill=OUT); d.polygon([(11, 48), (179, 48), (164, 126), (26, 126)], fill=W2); d.ellipse((26, 110, 164, 136), fill=W2)
    for i, x in enumerate(range(20, 176, 20)): c = 95; d.line((x, 56, c + (x - c) * .84, 132), fill=W1, width=3); d.line((x + 3, 56, c + (x + 3 - c) * .84, 130), fill=W3, width=3)
    for y in (82, 112): d.arc((10 + (y - 60) // 5, y - 26, 180 - (y - 60) // 5, y + 14), 8, 172, fill=OUT, width=11); d.arc((12 + (y - 60) // 5, y - 25, 178 - (y - 60) // 5, y + 12), 8, 172, fill=(150, 148, 150, 255), width=6)
    d.ellipse((4, 12, 186, 78), fill=OUT); d.ellipse((8, 15, 182, 74), fill=W4); d.ellipse((18, 21, 172, 70), fill=OUT); d.ellipse((21, 24, 169, 68), fill=(38, 128, 150, 255)); d.ellipse((30, 28, 160, 58), fill=(70, 170, 184, 255))
    for n, x, y, m in (('bream', 42, 26, 0), ('mackerel', 92, 24, 1), ('snapper', 84, 42, 0)): f = F(n, 24); put(im, f.transpose(Image.FLIP_LEFT_RIGHT) if m else f, x, y)
    for x, y, w in ((40, 50, 22), (118, 34, 26), (74, 30, 14)): rect(d, x, y, w, 2, (200, 240, 238, 255))
    for a in range(0, 360, 30): x, y = 95 + 84 * math.cos(math.radians(a)), 45 + 29 * math.sin(math.radians(a)); d.ellipse((x - 7, y - 6, x + 7, y + 6), fill=OUT); d.ellipse((x - 5, y - 4, x + 5, y + 4), fill=(226, 104, 84, 255) if a % 60 else (246, 239, 217, 255))
    R['pen'] = im
    im = new(150, 130); d = ImageDraw.Draw(im)   # tide: a wide basket with what the sea left in it
    for p, w, x, y in (('firewood', 74, 8, 8), ('d_shells', 70, 62, 14)): put(im, pic(p, w), x, y)
    d.rectangle((98, 2, 112, 20), fill=OUT); d.rectangle((94, 18, 116, 58), fill=OUT); d.rectangle((101, 8, 109, 20), fill=(146, 206, 190, 255)); d.rectangle((97, 21, 113, 58), fill=(112, 184, 170, 255)); d.rectangle((99, 23, 102, 52), fill=(214, 244, 234, 255)); d.rectangle((100, 0, 110, 6), fill=W3); d.rectangle((104, 30, 111, 50), fill=(246, 232, 196, 255))
    d.polygon([(4, 54), (146, 54), (128, 126), (22, 126)], fill=OUT); d.polygon([(9, 58), (141, 58), (124, 122), (26, 122)], fill=(206, 160, 100, 255))
    for k, y in enumerate(range(60, 120, 12)):
        for i, x in enumerate(range(12 + k * 3, 138 - k * 3, 12)): rect(d, x, y, 10, 10, (222, 180, 118, 255) if (i + k) % 2 else (172, 124, 74, 255))
    rect(d, 2, 50, 146, 11, OUT); rect(d, 5, 52, 140, 6, (236, 196, 134, 255))
    d.line([(20, 52), (14, 70), (22, 84), (15, 100)], fill=(38, 84, 62, 255), width=9, joint='curve'); d.line([(20, 52), (14, 70), (22, 84), (15, 100)], fill=(82, 158, 98, 255), width=4, joint='curve')
    R['tide'] = im
    return R

def dryfish(n):   # the thing in the bag: a fish dried in the sun, a twine round its tail
    im = Image.open(f'{A}fish/s/bream.webp').convert('RGBA'); im = im.crop(im.getbbox()); im = turn(fit(im, 86), 0, 1, .075, 1.5, .98, 0).rotate(28, expand=True, resample=Image.NEAREST); o = new(n, n); im = im.crop(im.getbbox()); im = im if max(im.size) <= n - 8 else im.resize([round(v * (n - 8) / max(im.size)) for v in im.size], Image.NEAREST); foot(o, im, n / 2, n / 2 + im.height / 2); al = np.array(o)[..., 3] > 110; big = al.copy()
    for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2), (1, 1), (-1, 1), (1, -1), (-1, -1)): big |= np.roll(al, (dy, dx), (0, 1))
    b = np.array(o); b[big & ~al] = OUT; b[~big] = 0; return Image.fromarray(b)

def cowrie():   # เบี้ย: what the sea folk count with
    im = new(48, 48); d = ImageDraw.Draw(im); d.ellipse((6, 3, 41, 45), fill=OUT); d.ellipse((8, 5, 39, 43), fill=(232, 196, 150, 255)); d.ellipse((9, 5, 35, 40), fill=(250, 232, 200, 255)); d.ellipse((12, 8, 24, 24), fill=(255, 250, 236, 255))
    for x, y in ((31, 14), (34, 22), (32, 31), (13, 31), (17, 37)): rect(d, x - 2, y - 2, 4, 4, (206, 150, 100, 255))
    d.ellipse((19, 9, 29, 40), fill=(150, 96, 70, 255)); d.ellipse((21, 11, 27, 38), fill=(92, 54, 44, 255))
    for y in range(13, 37, 4): rect(d, 19, y, 3, 2, (255, 244, 222, 255)); rect(d, 26, y, 3, 2, (255, 244, 222, 255))
    return im

def snow(im, deep=9):   # lies where the sky sees it: the upper edge of everything, never on the water's foam
    a = np.array(im); op = a[..., 3] > 200; h, w = op.shape; rnd = np.random.RandomState(3); wave = np.convolve(rnd.rand(w + 24), np.ones(12) / 12, 'same')[12:12 + w]
    gap = np.full(w, 99)
    for y in range(h):
        for x in range(w):
            if not op[y, x]: gap[x] += 1; continue
            if gap[x] >= 26 and y < h * .8:
                n = int(deep * (.5 + wave[x])); 
                if y and 0 < x < w - 1 and op[y - 1, x - 1] and op[y - 1, x + 1]: n = 0
                for i in range(n):
                    if y + i < h and op[y + i, x]: a[y + i, x, :3] = (250, 252, 255) if i < n - 3 else (196, 214, 236)
            gap[x] = 0
    return Image.fromarray(a)

def photo():   # the picture from the shut house: brown with age, in a driftwood frame that stands by itself
    im = new(120, 112); d = ImageDraw.Draw(im); d.polygon([(70, 30), (110, 106), (96, 106), (60, 40)], fill=OUT); d.polygon([(70, 36), (104, 103), (98, 103), (64, 42)], fill=W1)
    rect(d, 6, 8, 100, 96, OUT); rect(d, 9, 11, 94, 90, W3); rect(d, 9, 11, 94, 4, W4); rect(d, 9, 96, 94, 5, W1); rect(d, 17, 19, 78, 74, OUT); rect(d, 19, 21, 74, 70, (244, 226, 184, 255)); rect(d, 23, 25, 66, 30, (226, 188, 136, 255)); rect(d, 23, 55, 66, 10, (150, 140, 112, 255)); rect(d, 23, 65, 66, 18, (152, 104, 70, 255))
    for x, h, c in ((29, 26, (96, 66, 48)), (41, 24, (134, 92, 62)), (53, 27, (86, 60, 46)), (65, 25, (120, 84, 58)), (77, 18, (164, 122, 78))): rect(d, x - 1, 79 - h, 10, h, OUT); rect(d, x, 80 - h + 8, 8, h - 9, flag(c)); rect(d, x, 80 - h, 8, 8, (232, 188, 146, 255)); rect(d, x, 80 - h, 8, 3, (70, 46, 36, 255))
    for x, y in ((12, 14), (98, 14), (12, 94), (98, 94)): d.ellipse((x - 6, y - 6, x + 6, y + 6), fill=OUT); d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=(246, 196, 160, 255))
    return im
def main():
    S = build(); J, x, y, rowh, W = {}, 2, 2, 0, 1900; P = []
    for k, (im, f) in sorted(S.items(), key=lambda e: -e[1][0].height):
        b = im.getbbox(); f -= im.height - b[3]; im = im.crop(b)
        if x + im.width > W: x = 2; y += rowh + 2; rowh = 0
        J[k] = [x, y, im.width, im.height, max(0, f)]; P.append((k, im, x, y)); x += im.width + 2; rowh = max(rowh, im.height)
    H = y + rowh + 2; flat = {'rug', 'lan0', 'lan1', 'lan2', 'phaiboat'}
    for out, sn in ((A + 'sea.webp', 0), (A + 'season/w/sea.webp', 1)):
        sh = new(W, H)
        for k, im, px, py in P: put(sh, im if not sn or k in flat else snow(im), px, py)
        sh.save(out, quality=88, method=6, exact=False, alpha_quality=100)
        if not sn and len(sys.argv) > 1: bg = Image.new('RGBA', (W, H), (40, 112, 140, 255)); bg.alpha_composite(sh); bg.save(sys.argv[1])
        if sn and len(sys.argv) > 2: bg = Image.new('RGBA', (W, H), (40, 112, 140, 255)); bg.alpha_composite(sh); bg.save(sys.argv[2])
    # pieces for a player's home: own pictures, sizes in atlas.json `furn` (like the pieces of the shop). _s = seen from the side; those that look the same from all sides have one
    t = open(A + 'atlas.json').read(); D = json.loads(t); G = {p[0]: p[1] for p in P}; G.update({k + '_s': im for k, im in sides().items()}); G['cowrie'] = cowrie(); G.update(works()); G['photo'] = photo()
    for k, q in (('shell', .42), ('rack', .5), ('rack_s', .5), ('wash', .42), ('wash_s', .42), ('board', .46), ('board_s', .46), ('traps', .5), ('basket', .5), ('lamp', .5), ('pot', .46), ('rug', .36), ('meal', .46), ('dry', .46), ('pen', .5), ('tide', .46), ('photo', .46)):
        im = G[k].crop(G[k].getbbox()); im.save(A + f'bld/sv_{k}.webp', lossless=True); D['furn']['sv_' + k] = [round(im.width * q), round(im.height * q)]
    u = json.dumps(D, separators=(',', ':') if '": ' not in t[:200] else None, ensure_ascii=False)
    if u != t: open(A + 'atlas.json', 'w').write(u)
    G['cowrie'].save(A + 'bld/sv_cowrie.webp', lossless=True); dryfish(96).save(A + 'items2/dryfish.webp', lossless=True)
    json.dump({'k': 2, 's': J}, open(A + 'sea.json', 'w'), separators=(',', ':')); print(len(J), 'pictures', W, H)
if __name__ == '__main__': main()
