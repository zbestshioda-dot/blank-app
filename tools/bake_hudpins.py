#!/usr/bin/env python3
"""📌 HUD buttons as enamel pins: draws the brass rims and cuts the icons → public/assets/ui/pin*.webp, pi_*.webp

pin.webp / pinbig.webp = 2 frames side by side: up (thick lower lip) | pressed (sunk, no lip).
The middle is see-through: only light, rays and shade are painted there, the enamel colour under it is CSS (--e1 / --e2, "HUD pins" block in style.css).
pinbig wears a row of gold beads (ลายไข่ปลา of Thai gold work). Icons are cut to their edges, so they can be shown large.
Run: python3 tools/bake_hudpins.py   (then bump ?v= in the CSS block)
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets')
OUT = os.path.join(A, 'ui')
INK = np.array([31, 15, 6.])


def hexc(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def ramp(t, stops):
    t = np.clip(t, 0, 1)[..., None]; out = np.zeros(t.shape[:-1] + (3,))
    for (a, ca), (b, cb) in zip(stops, stops[1:]):
        k = np.clip((t - a) / (b - a), 0, 1); m = (t >= a) & (t <= b); out = np.where(m, hexc(ca) * (1 - k) + hexc(cb) * k, out)
    return out


BRASS = [(0, '#6d4214'), (.28, '#a96d1f'), (.52, '#dda23c'), (.74, '#f6cf72'), (1, '#fff4c4')]


def over(dst, col, a):
    """paint colour `col` with coverage `a` over the RGBA float picture `dst`"""
    a = np.clip(a, 0, 1); da = dst[..., 3]; oa = a + da * (1 - a)
    col = np.broadcast_to(np.asarray(col, float), dst.shape[:2] + (3,))
    rgb = (col * a[..., None] + dst[..., :3] * (da * (1 - a))[..., None]) / np.maximum(oa, 1e-6)[..., None]
    dst[..., :3] = rgb; dst[..., 3] = oa


def pin(n, press=False, beads=0, ring=.082, rays=14):
    y, x = np.mgrid[0:n, 0:n]; x = (x + .5) / n; y = (y + .5) / n; img = np.zeros((n, n, 4))
    R, lip = .455, .05; cy = .468 + (lip * .82 if press else 0); aa = 1.1 / n
    d = lambda cx, c: np.hypot(x - cx, y - c)
    disc = lambda r, rad: np.clip((rad - r) / aa + .5, 0, 1)
    ss = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
    over(img, INK, .42 * ss((R + .035 - d(.5, .468 + lip + .008)) / .06))   # soft shadow on the ground
    if not press:
        c2 = cy + lip; over(img, INK, disc(d(.5, c2), R))
        over(img, ramp(.18 + .30 * (1 - np.abs(x - .5) * 2) + .16 * ss((y - .9) / .06), BRASS), disc(d(.5, c2), R - .014))
    r = d(.5, cy); th = np.arctan2(y - cy, x - .5); over(img, INK, disc(r, R))
    o, i = R - .014, R - .014 - ring; m = (o + i) / 2; w = (r - i) / ring   # 0 inner edge … 1 outer edge
    light = .5 + .34 * np.cos(th + 2.05) + .16 * np.cos(2 * (th + 2.05))    # light from the upper left, a second glint lower right
    bev = .20 * np.sin(np.clip(w, 0, 1) * np.pi) + .10 * (w - .5)
    if beads:
        k = np.round(th / (2 * np.pi) * beads) * 2 * np.pi / beads; bx, by = .5 + m * np.cos(k), cy + m * np.sin(k); br = ring * .33
        q = np.hypot(x - bx, y - by) / br; hi = np.hypot(x - bx + br * .35, y - by + br * .4) / br
        groove = disc(np.abs(r - m), ring * .40); light = light * (1 - .55 * groove) + .02
        ringc = ramp(light + bev * (1 - groove), BRASS); ringc = np.where((q < 1)[..., None], ramp(.98 - .62 * hi, BRASS), ringc)
    else: ringc = ramp(light + bev, BRASS)
    over(img, ringc, disc(r, o))
    f = i - .012; over(img, INK, disc(r, i))
    face = disc(r, f); img[..., 3] = np.where(r < f + aa, img[..., 3] * (1 - face), img[..., 3])   # the hole
    z = np.zeros((n, n, 4)); t = r / f
    over(z, [40, 16, 4], .34 * ss((t - .52) / .48))                                                  # darker to the edge
    wedge = np.clip(np.cos(th * rays / 2 * 1.0) * 6 + .5, 0, 1) if rays % 2 == 0 else 0
    over(z, [255, 255, 255], .15 * wedge * ss((t - .12) / .4))                                       # engraved sun rays under the enamel
    over(z, [255, 255, 255], .34 * ss((.62 - t) / .62))                                              # lit middle
    over(z, [255, 255, 255], (.18 if press else .34) * ss((d(.5, cy - .035) - f + .035) / .03) * (y > cy))   # light caught at the lower rim
    over(z, [30, 10, 0], (.55 if press else .36) * ss((d(.5, cy + (.05 if press else .032)) - f + .02) / .05) * (y < cy))   # the rim's shade on the enamel
    gx, gy = (x - .5) / (f * .74), (y - (cy - f * .50)) / (f * .33); g = 1 - np.hypot(gx, gy)
    over(z, [255, 255, 255], (.16 if press else .50) * ss(g / .16) * np.clip(1.05 - (gy + 1) / 2 * .95, 0, 1))              # gloss
    z[..., 3] *= face
    a = z[..., 3]; b = img[..., 3]; oa = a + b * (1 - a)
    img[..., :3] = (z[..., :3] * a[..., None] + img[..., :3] * (b * (1 - a))[..., None]) / np.maximum(oa, 1e-6)[..., None]; img[..., 3] = oa
    img[..., 3] *= 255
    return Image.fromarray(np.clip(img, 0, 255).astype('uint8'), 'RGBA')


def two(n, name, **k):
    W = Image.new('RGBA', (n * 2, n)); W.paste(pin(n, **k), (0, 0)); W.paste(pin(n, press=True, **k), (n, 0)); save(W, name)


def save(im, name):
    p = os.path.join(OUT, name + '.webp'); im.save(p, 'WEBP', quality=90, method=6, alpha_quality=95); print(name, im.size, os.path.getsize(p))


def outline(im, px=4, col=(31, 15, 6)):
    a = im.getchannel('A').point(lambda v: 255 if v > 90 else 0)
    big = a.filter(ImageFilter.MaxFilter(px * 2 + 1)).filter(ImageFilter.GaussianBlur(.8)); o = Image.new('RGBA', im.size, col + (0,)); o.putalpha(big); o.alpha_composite(im); return o


def cut_tile(im):
    """an icon with a dark outline on a bright tile → only the icon: everything outside the dark outline goes"""
    n = im.width; p = np.asarray(im.convert('RGB')).astype(int); dark = p.sum(2) < 190
    seen = np.zeros((n, n), bool); st = [(0, 0), (n - 1, 0), (0, n - 1), (n - 1, n - 1), (n // 2, 0), (0, n // 2), (n - 1, n // 2), (n // 2, n - 1)]
    while st:
        x, y = st.pop()
        if x < 0 or y < 0 or x >= n or y >= n or seen[y, x] or dark[y, x]: continue
        seen[y, x] = True; st += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    a = Image.fromarray(np.where(seen, 0, 255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.7)); o = im.convert('RGBA'); o.putalpha(a); return o


def icon(name, src, n=120, line=0, tile=False, rot=0):
    im = Image.open(os.path.join(A, src)).convert('RGBA') if isinstance(src, str) else src
    if tile: im = cut_tile(im)
    if line: c = Image.new('RGBA', (im.width + line * 4, im.height + line * 4)); c.paste(im, (line * 2, line * 2)); im = outline(c, line)
    if rot: im = im.rotate(rot, Image.BICUBIC, expand=True)
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 70 else 0).getbbox()); s = (n - 8) / max(im.size); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    c = Image.new('RGBA', (n, n)); c.paste(im, ((n - im.width) // 2, (n - 6 - im.height) // 2 + 1)); sh = Image.new('RGBA', (n, n), (24, 10, 2, 0)); sh.putalpha(c.getchannel('A').filter(ImageFilter.GaussianBlur(1.6)).point(lambda v: int(v * .5)))
    o = Image.new('RGBA', (n, n)); o.paste(sh, (0, 4), sh); o.alpha_composite(c); save(o, 'pi_' + name)


def gold(src):
    """the golden wings out of the old dark fly button"""
    im = Image.open(os.path.join(A, src)).convert('RGBA'); p = np.asarray(im).astype(int); a = np.clip((p[..., 0] - p[..., 2] - 24) * 5, 0, 255); n = im.width; y, x = np.mgrid[0:n, 0:n]
    a[np.hypot(x - n / 2, y - n / 2) > n * .36] = 0; o = im.copy(); o.putalpha(Image.fromarray(a.astype('uint8'))); return o.crop((n // 5, n // 5, n - n // 5, n - n // 5)).resize((180, 180), Image.LANCZOS)


def drawn(kind):
    S = 480; im = Image.new('RGBA', (S, S)); d = ImageDraw.Draw(im); ink = (31, 15, 6, 255)
    if kind == 'dots':
        for k in (-1, 0, 1):
            for r, c in ((66, ink), (50, (255, 246, 224, 255))): d.ellipse([S / 2 + k * 140 - r, S / 2 - r, S / 2 + k * 140 + r, S / 2 + r], fill=c)
    if kind == 'ok':
        for w, c in ((150, ink), (104, (124, 200, 74, 255))):
            P = [(100, 250), (205, 350), (385, 135)]; d.line(P, fill=c, width=w, joint='curve')
            for x, y in P: d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=c)
    return im.resize((160, 160), Image.LANCZOS)


def stick(n=300):
    """the walking stick's ground: a thin brass ring round dark glass, four arrows"""
    y, x = np.mgrid[0:n, 0:n]; x = (x + .5) / n - .5; y = (y + .5) / n - .5; r = np.hypot(x, y); th = np.arctan2(y, x); aa = 1.2 / n; img = np.zeros((n, n, 4)); D = lambda q, rad: np.clip((rad - q) / aa + .5, 0, 1)
    over(img, INK, .55 * D(r, .497)); over(img, ramp(.5 + .4 * np.cos(th + 2.05), BRASS), .95 * D(r, .487)); over(img, INK, D(r, .462))
    hole = D(r, .450); img[..., 3] = np.where(r < .46, img[..., 3] * (1 - hole), img[..., 3])
    z = np.zeros((n, n, 4)); over(z, [38, 22, 10], .30 + .22 * np.clip((r - .2) / .25, 0, 1))
    for ax, ay in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        u = x * ax + y * ay; v = np.abs(x * ay + y * ax); q = (u - .315) / .075; tri = np.clip((np.minimum(1 - q, np.minimum(q, 9)) * 0 + ((1 - q) * .078 - v)) / aa + .5, 0, 1) * (q > 0)
        over(z, [30, 14, 4], .55 * np.clip((((1 - (u - .303) / .099)) * .100 - v) / aa + .5, 0, 1) * (u > .303)); over(z, [255, 236, 190], .92 * tri)
    z[..., 3] *= hole; a = z[..., 3]; b = img[..., 3]; oa = a + b * (1 - a); img[..., :3] = (z[..., :3] * a[..., None] + img[..., :3] * (b * (1 - a))[..., None]) / np.maximum(oa, 1e-6)[..., None]; img[..., 3] = oa * 255
    save(Image.fromarray(np.clip(img, 0, 255).astype('uint8'), 'RGBA'), 'pinstick')


if __name__ == '__main__':
    for n, s, rot in (('hoe', 'farmtool/hoe_left.png', -40), ('can', 'farmtool/can_left.png', 0)): im = Image.open(os.path.join(A, s)).convert('RGBA'); icon(n, im.resize((im.width * 12, im.height * 12), Image.NEAREST), rot=rot)   # 🧰 toolbtn.js
    two(192, "pin", ring=.066); two(264, 'pinbig', beads=44, ring=.088, rays=18); stick()
    for n, s, k in (('bag', 'nlt/ic_bag_c.webp', {}), ('sleep', 'nlt/ic_sleep_c.webp', {}), ('smile', 'nlt/ic_emoji_c.webp', {}), ('ride', 'nlt/act/moto.webp', {}), ('camera', 'nlt/ic_camera_d.webp', {'line': 4}), ('sofa', 'nlt/act/sofa.webp', {}),
                    ('pot', 'nlt/act/pot.webp', {}), ('bowl', 'hud/bowl.webp', {'line': 4}), ('crown', 'nlt/ic_crown_c.webp', {}), ('run', 'nlt/act/run.webp', {}), ('walk', 'nlt/act/walk.webp', {}), ('fling', 'nlt/act/grab.webp', {}), ('chest', 'nlt/act/chest.webp', {}),
                    ('mail', 'nlt/ic_mail_c.webp', {}), ('eye', 'nlt/ic_eye_c.webp', {}), ('phone', 'nlt/ic_phone.webp', {'tile': True, 'rot': -7}), ('heart', 'hud/heart.webp', {'line': 4}), ('wing', gold('royal/b_fly_wings.webp'), {'line': 5}), ('dots', drawn('dots'), {}), ('ok', drawn('ok'), {})): icon(n, s, **k)
