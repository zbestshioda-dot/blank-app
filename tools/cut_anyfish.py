"""The five dishes cooked from any common fish (28 Dec), put together from the dishes of tools/sheets/dec25/ so they look like the rest:
    python3 tools/cut_anyfish.py [DIR]     -> public/assets/dish/<id>.webp (with DIR: only a contact sheet there)
Points are pixels of a dish cut out of its sheet, before it is made small."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut_dec25 as C
SRC = {}
def src(k):
    if not SRC:
        for s in ('dish1', 'dish2', 'dish3', '7_sweets'):
            p = C.lift(s); H, W = p.shape[0] // 3, p.shape[1] // 4
            for i, n in enumerate(C.DISHES[s].split()):
                c = p[i // 4 * H:(i // 4 + 1) * H, i % 4 * W:(i % 4 + 1) * W]; ys, xs = np.nonzero(c[..., 3] > 0)
                SRC[n] = Image.fromarray(c[ys.min():ys.max() + 1, xs.min():xs.max() + 1].clip(0, 255).astype(np.uint8))
    return SRC[k].copy()
def poly(k, pts, keep=None):
    """a piece of a dish: inside the points, and only the colours `keep` says"""
    p = src(k); m = Image.new('L', p.size, 0); ImageDraw.Draw(m).polygon(pts, fill=255); a = np.asarray(p).copy(); a[..., 3] = np.minimum(a[..., 3], np.asarray(m))
    if keep: v = a[..., :3].astype(int); a[..., 3] = np.where(keep(v[..., 0], v[..., 1], v[..., 2]), a[..., 3], 0)
    q = Image.fromarray(a); return q.crop(q.getbbox())
def put(o, p, x, y, z=1, rot=0, sh=0):
    """lay a piece on the plate, its middle at x, y; sh = a soft shadow under it"""
    if z != 1: p = p.resize((round(p.width * z), round(p.height * z)), Image.NEAREST)
    if rot: p = p.rotate(rot, Image.NEAREST, expand=True)
    X, Y = round(x - p.width / 2), round(y - p.height / 2)
    if sh: d = Image.new('RGBA', p.size, (60, 30, 12, 0)); d.putalpha(p.getchannel('A').point(lambda v: 110 if v > 100 else 0)); o.alpha_composite(d, (X + 2, Y + sh))
    o.alpha_composite(p, (max(0, X), max(0, Y)))
FILLET = [(85, 145), (120, 92), (195, 84), (250, 100), (308, 128), (285, 195), (232, 214), (165, 190), (92, 172)]
MACK = [(82, 125), (96, 98), (130, 90), (180, 96), (235, 135), (285, 195), (322, 255), (335, 285), (300, 262), (240, 238), (185, 215), (120, 160)]
LEAF = lambda r, g, b: (g > r + 12) & (g > b + 12)
def rice(W, H, white=.45):
    """a heap of rice, from the grains beside the fried pork"""
    t = src('pork_garlic').crop((112, 216, 172, 246)); w, h = t.size; v = np.asarray(t).copy(); d = (v[..., 0].astype(int) - v[..., 2] > 48) | (v[..., :3].mean(2) < 150); v[d, :3] = (226, 214, 190); t = Image.fromarray(v); r = Image.new('RGBA', (W, H))
    for y in range(0, H, h - 4):
        for x in range(-(y // (h - 4) % 2) * 30, W, w - 4): r.paste(t if (x // 7 + y) % 2 else t.transpose(Image.FLIP_LEFT_RIGHT), (x, y))
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).ellipse((0, 0, W - 1, H - 1), fill=255); a = np.asarray(r).astype(float); a[..., :3] = a[..., :3] * (1 - white) + np.array((248, 240, 220)) * white; r = Image.fromarray(a.astype(np.uint8)); r.putalpha(m); return r
def congee():
    o = src('tomjued'); put(o, rice(330, 200), 209, 152)
    put(o, poly('carp_soup', FILLET), 150, 150, .72, 0, 6); put(o, poly('carp_soup', FILLET).transpose(Image.FLIP_LEFT_RIGHT), 265, 168, .66, 0, 6)
    put(o, poly('tomjued', [(125, 100), (262, 100), (262, 190), (125, 190)], LEAF), 208, 142, 1.05); put(o, poly('pork_garlic', [(190, 45), (285, 45), (285, 135), (190, 135)], LEAF), 212, 100, .8); return o
def garlic():
    o = src('pork_garlic'); put(o, rice(292, 176, .1), 208, 134)
    put(o, poly('mackerel_fry', MACK), 212, 128, 1.05, 8, 7); crumbs = lambda r, g, b: (r > 190) & (g > 110) & (b < 120) & (r > g + 25)
    put(o, poly('pork_garlic', [(150, 60), (330, 60), (330, 170), (150, 170)], crumbs), 235, 128, .8); put(o, poly('pork_garlic', [(190, 45), (285, 45), (285, 135), (190, 135)], LEAF), 245, 95, .9); return o
def balls():
    o = src('tongyod'); a = np.asarray(o).astype(float); v = a[..., :3]; hot = (v[..., 0] > v[..., 2] + 60) & (v[..., 0] > v[..., 1] + 8); g = v.mean(2, keepdims=True) / 255
    v[hot] = (np.array((96, 40, 10)) * (1 - g) + np.array((255, 186, 84)) * g)[hot] * .92 + v[hot] * .08; a[..., :3] = v; o = Image.fromarray(a.clip(0, 255).astype(np.uint8)); c = Image.new('RGBA', (430, 330)); c.alpha_composite(o, (0, 30))
    put(c, poly('squid_grill', [(332, 262), (478, 262), (478, 386), (332, 386)]), 352, 262, 1, 0, 0); put(c, poly('pork_garlic', [(190, 45), (285, 45), (285, 135), (190, 135)], LEAF), 160, 70, .8); return c
def yum():
    o = src('egg_yum'); put(o, poly('mackerel_fry', MACK), 215, 118, .95, 14, 7); put(o, poly('mackerel_fry', MACK), 235, 200, .95, 10, 7); put(o, poly('pork_garlic', [(190, 45), (285, 45), (285, 135), (190, 135)], LEAF), 262, 160, .9); return o
def sea():
    o = src('squid_grill'); red = lambda r, g, b: (r > g + 45) & (r > b + 35)
    put(o, poly('crab_rice', [(105, 130), (140, 60), (200, 15), (270, 0), (345, 10), (345, 75), (240, 110), (175, 150), (125, 180), (105, 160)], red), 150, 120, .95, 0, 7); put(o, poly('crab_rice', [(310, 205), (370, 150), (452, 150), (452, 235), (400, 285), (310, 285)], lambda r, g, b: (g > b + 25) & (g > r - 10)), 285, 60, .8); return o
OUT = {'fish_congee': congee, 'fish_garlic': garlic, 'fish_ball': balls, 'fish_yum': yum, 'sea_grill': sea}
def small(p):
    p = p.crop(p.getbbox()); k = 124 / max(p.size); a = np.asarray(p).astype(np.float32); q = np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3]]); w, h = round(p.width * k), round(p.height * k)
    q = np.dstack([np.asarray(Image.fromarray(q[..., j]).resize((w, h), Image.LANCZOS)) for j in range(4)]).clip(0, 255); q[..., :3] = (q[..., :3] / np.maximum(q[..., 3:] / 255, 1e-3)).clip(0, 255)
    c = Image.new('RGBA', (128, 128)); c.paste(Image.fromarray(q.astype(np.uint8)), ((128 - w) // 2, (128 - h) // 2)); return c
if __name__ == '__main__':
    F = {k: f() for k, f in OUT.items()}
    if len(sys.argv) > 1:
        o = Image.new('RGB', (5 * 400, 540), (250, 240, 220))
        for i, p in enumerate(F.values()): o.paste(p, (i * 400, 0), p) if p.width <= 400 else o.paste(p.resize((395, round(p.height * 395 / p.width))), (i * 400, 0), p.resize((395, round(p.height * 395 / p.width)))); s = small(p); o.paste(s, (i * 400 + 130, 405), s)
        o.save(os.path.join(sys.argv[1], 'anyfish.jpg'))
    else:
        for k, p in F.items(): small(p).save(os.path.join(C.DISH, k + '.webp'), 'WEBP', quality=88, method=6)
