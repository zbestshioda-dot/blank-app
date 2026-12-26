"""Cut the four sheets of tools/sheets/town_prompts_5.md, with the town's edge, the way tools/cut_town5.py does.
    python3 tools/cut_town6.py            koi, ducks, turtle, reeds, beach pieces -> the world atlas   (then bump AV in public/game.js)
    python3 tools/cut_town6.py look DIR   (only writes the pieces to DIR/pieces.png)
    python3 tools/cut_town6.py icons      place icons -> assets/icons.webp + .json   (then bump ?v= in public/css/, atlaspics.js, game.js)
The pool, the bumper arena and the football goal belong to their own sheets: `cut_town3.py rides` and `cut_town3.py football` take them from here.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_town3 import A, LINE, PX, T, cells, edge, lift, piece, shrink
import cut_town4
from cut_town4 import lift_pink, world

EMOJI = '💒 🔨 🚌 🏙️ 🔪 🍽️ 🪜 🔮  🧸 🎰 🎡 🃏 🎲 🕹️ 🏎️ 🏀  💃 🏒 📚 🍸 🎤 🛗 🏴 🎠  🎢 🏊 🍿 🎈 🛕 🎋 ⚱️ 🐔  🐷 🐄 🏮 🏚️ ☠️ 🏗️ ⛽ 🎄'.split()
SAME = {'🐓': '🐔', '🐮': '🐄', '🐖': '🐷', '🐽': '🐷', '🍴': '🍽️', '🚎': '🚌', '🚍': '🚌', '🎙️': '🎤'}   # drawn with the same picture

def icons(look=None):
    cell = lambda i: (80 + i % 8 * 300, 58 + i // 8 * 300, 380 + i % 8 * 300, 358 + i // 8 * 300)   # the picture's own grid: it does not start at the edge
    px, _ = lift_pink('place_icons.jpg', [cell(i) for i in (7, 18, 32, 33)]); px = px[58:1558, 80:2480]; B = cells(px, 8, 5)   # really pink or violet: the crystal ball, a book, the pig, the cow's nose
    JF, WF = (os.path.join(A, 'icons.' + e) for e in ('json', 'webp')); J = json.load(open(JF)); M = J['map']; C, cols = J['cell'], J['cols']; old = Image.open(WF).convert('RGBA')
    first = M.get(EMOJI[0], max(M.values()) + 1); J['rows'] = -(-(first + len(EMOJI)) // cols); sh = Image.new('RGBA', (cols * C, J['rows'] * C)); sh.paste(old, (0, 0))
    for i, (em, b) in enumerate(zip(EMOJI, B)):
        p = px[b[1]:b[3], b[0]:b[2]]; k = (C - 4) / max(p.shape[:2]); q = shrink(p, max(1, round(p.shape[1] * k)), max(1, round(p.shape[0] * k))); q[..., 3] = np.clip((q[..., 3] - 60) * 1.7, 0, 255); q[q[..., 3] == 0] = 0
        im = Image.fromarray(q.astype(np.uint8)); c = Image.new('RGBA', (C, C)); c.paste(im, ((C - im.width) // 2, (C - im.height) // 2)); n = first + i; sh.paste(c, (n % cols * C, n // cols * C)); M[em] = n
    for a, b in SAME.items(): M.setdefault(a, M[b])
    if look: bg = Image.new('RGBA', sh.size, (120, 90, 60, 255)); bg.alpha_composite(sh); bg.crop((0, 11 * C, sh.width, sh.height)).resize((sh.width * 2, (J['rows'] - 11) * C * 2), Image.NEAREST).save(os.path.join(look, 'icons6.png')); return
    sh.save(WF, 'WEBP', quality=92, method=6); json.dump(J, open(JF, 'w'), ensure_ascii=False, separators=(',', ':')); print('icons', first, '-', first + len(EMOJI) - 1, sh.size, os.path.getsize(WF))

def clean(p, hi, lo=0, blue=.8, m=None):
    """the backdrop's glow out of a thin rim: green is the only channel it left alone, so red and blue are held to what the thing itself can be (hi, lo: red a green)"""
    r, g, u = (p[..., i] for i in range(3)); m = np.ones(r.shape, bool) if m is None else m
    p[..., 0] = np.where(m, np.clip(r, g * lo, g * hi + 6), r); p[..., 2] = np.where(m, np.minimum(u, g * blue), u); return p

def rim(p, n=5): return ndimage.binary_dilation(p[..., 3] < 128, iterations=n) & (p[..., 3] > 0)

def laced(p, tiles, it, soft=1.5):
    """a net in a frame: the frame gets the town's edge, the cords stay thin and light"""
    s = p[..., 3] > 128; frame = ndimage.binary_dilation(ndimage.binary_opening(s, np.ones((3, 3)), iterations=it)) & s; w = round(tiles * T) - 2 * PX; h = round(p.shape[0] * w / p.shape[1])
    f, n = p.copy(), p.copy(); f[~frame] = 0; n[frame] = 0; o = edge(shrink(f, w, h), crop=False); q = np.zeros((h + 2 * PX, w + 2 * PX, 4)); q[PX:-PX, PX:-PX] = shrink(n, w, h); q[..., 3] = np.clip(q[..., 3] * soft, 0, 255); q[q[..., 3] < 20] = 0
    c = Image.fromarray(q.astype(np.uint8)); c.alpha_composite(o); return c.crop(c.getbbox())

def park():
    """the pool (11 x 6 tiles) and the bumper arena (10 x 6), for the rides sheet. The arena came one block too low, with two red blocks side by side: a cream one goes in between, its floor drawn out with it"""
    px, _ = lift('park_floor.jpg', 'm'); B = cells(px, 1, 2); x0, y0, x1, y1 = B[1]; p = px[y0:y1, x0:x1]; k = 2048 / 1932; at = lambda v: round(v * k) - y0; X = lambda v: round(v * k) - x0
    top, cut, c0, c1, low = at(1219), at(1561.5), at(1376.5), at(1468.5), at(1744); n = c1 - c0; H, W, _ = p.shape; L, Q = X(357.5), X(1576)   # floor from L to Q, side walls from `top` to `low`
    o = np.zeros((H + n, W, 4)); o[:cut] = p[:cut]; o[cut:cut + n] = p[c0:c1]; o[cut + n:] = p[cut:]; f0, f1 = at(1209), at(1751); fl = p[f0:f1, L:Q]; o[f0:f1 + n, L:Q] = shrink(fl, Q - L, f1 - f0 + n)
    lamp = at(1117)   # the lamps of the far corners stand above the arena
    w, h = 10 * T - 2 * PX, 6 * T - 2 * PX; a = edge(shrink(o, w, round((H + n) * h / (H + n - lamp)))); b = B[0]; q = px[b[1]:b[3], b[0]:b[2]]; rim0 = np.where((q[..., 3] > 128).mean(1) > .9)[0][0]
    return {'pool': edge(shrink(q, 11 * T - 2 * PX, round(q.shape[0] * h / (q.shape[0] - rim0)))), 'bumper': a}

def goal():
    """the left goal, 3 tiles of goal line. The painted one stands askew (its far post further right), so it is laid out again straight along the line in its own colours, as the Ferris wheel was:
    5 px posts and bars with the town's edge, 1 px cords. The middle of the posts is 4.5 px from the right edge, the near post's foot 2 px above the bottom (public/football.js)"""
    px, _ = lift('sport_beach.jpg', 'm'); w = px[310:520, 383:399, :3].reshape(-1, 3); lum = w.sum(1); tone = lambda q: tuple(int(v) for v in np.median(w[np.abs(lum - np.percentile(lum, q)) < 12], 0))   # the near post: its light, its body, its shade
    lit, mid, dim = (*tone(92), 255), (*tone(50), 255), (*tone(6), 255); L, H, D, D1 = 3 * T, round(1.8 * T), round(1.3 * T), round(.62 * T); W, hgt = D + 9, L + H + 9; x0, b = W - 5, hgt - 5
    net, bars = Image.new('RGBA', (W, hgt)), Image.new('RGBA', (W, hgt)); dn, db = ImageDraw.Draw(net), ImageDraw.Draw(bars); P = lambda u, y, z=0: (x0 - u, b - (L - y) - z)   # u out behind the line, y along it (L = near), z up
    cord = (*lit[:3], 225); go = lambda p, q, t: (round(p[0] + (q[0] - p[0]) * t), round(p[1] + (q[1] - p[1]) * t))
    def cords(q0, q1, q2, q3, n, m): [dn.line([go(q0, q1, i / n), go(q3, q2, i / n)], fill=cord) for i in range(1, n)]; [dn.line([go(q0, q3, i / m), go(q1, q2, i / m)], fill=cord) for i in range(1, m)]
    cords(P(D, 0), P(D1, 0, H), P(D1, L, H), P(D, L), 4, 9); cords(P(D1, 0, H), P(0, 0, H), P(0, L, H), P(D1, L, H), 3, 15)
    for i in range(1, 9): dn.line([P(D + (D1 - D) * i // 9, L, H * i // 9), P(0, L, H * i // 9)], fill=cord)   # the near side: level cords from the leaning bar to the post, upright ones to the ground
    for i in range(1, 7): u = D * i // 7; dn.line([P(u, L, H if u <= D1 else H * (D - u) // (D - D1)), P(u, L)], fill=cord)
    def bar(p, q, c=mid):
        flat = abs(p[0] - q[0]) > abs(p[1] - q[1]); o = (0, 1) if flat else (1, 0); r = lambda k, wd, col: [db.line([(p[0] + o[0] * j, p[1] + o[1] * j), (q[0] + o[0] * j, q[1] + o[1] * j)], fill=col) for j in range(k, k + wd)]
        r(-2, 5, c); r(-2, 2, lit if c == mid else mid); r(2, 1, dim)
    for p, q, c in ((P(D, 0), P(D1, 0, H), dim), (P(D, 0), P(D, L), dim), (P(D1, 0, H), P(0, 0, H), mid), (P(D1, 0, H), P(D1, L, H), mid), (P(D, L), P(D1, L, H), mid), (P(D1, L, H), P(0, L, H), mid), (P(D, L), P(0, L), mid), (P(0, 0, H), P(0, L), mid)): bar(p, q, c)
    m = np.asarray(bars)[..., 3] > 0; body = Image.new('L', (W, hgt)); ImageDraw.Draw(body).polygon([P(D, 0), P(D1, 0, H), P(0, 0, H), P(0, L), P(D, L)], fill=255); one = ndimage.binary_dilation(m, np.ones((3, 3))); two = ndimage.binary_dilation(m, np.ones((3, 3)), iterations=2) & (np.asarray(body) == 0)
    e = np.zeros((hgt, W, 4), np.uint8); e[(one | two) & ~m] = (*LINE, 255); net.alpha_composite(Image.fromarray(e)); net.alpha_composite(bars); return net.crop(net.getbbox())

def water():
    """fish: seen through the water, so only a thin line (public/waterlife.js moves them, the ducks and the crabs too)"""
    px, _ = lift('water_life.jpg', 'm'); B = cells(px, 4, 2); o = {}
    x0, y0, x1, y1 = B[7]; p = px[y0:y1, x0:x1]; clean(p, 1.15, m=rim(p) & (p[..., 0] < p[..., 1] * 1.5) & (np.arange(y1 - y0)[:, None] > (y1 - y0) * .3)); clean(p, 2, blue=.75, m=rim(p))
    for b, n, w, thin in zip(B, ('w_koi1', 'w_koi2', 'w_koi3', 'w_koi4', 'w_duck', 'w_ducks', 'w_turtle', 'w_reeds'), (.95, .95, .95, 1.15, .85, 1.45, 1.3, 1.1), (1, 1, 1, 1, 0, 0, 0, 1)): o[n] = piece(px, b, w, thin=bool(thin))
    return o

def beach():
    px, _ = lift('sport_beach.jpg', 'm'); B = cells(px, 4, 2); cut = lambda i: px[B[i][1]:B[i][3], B[i][0]:B[i][2]]
    clean(cut(1), 1.5, blue=.78); clean(cut(4), 1.36, 1.08, .74); clean(cut(3), 1.5, blue=.8, m=rim(cut(3)) & (np.abs(cut(3)[..., 0] / np.maximum(cut(3)[..., 1], 1) - 1.4) < .7)); p = cut(6); clean(p, 1.5, m=rim(p, 3) & (p[..., 0] < 150))
    o = {n: piece(px, B[i], w, thin=bool(t)) for i, n, w, t in ((2, 'd_beachboat', 3.6, 0), (3, 'd_surf', 2.1, 0), (4, 'd_dunegrass', 1.3, 1), (5, 'd_coconut', 1.1, 1), (6, 'd_nets', 1.6, 1), (7, 'd_crab', .55, 0))}
    o['d_volley'] = laced(cut(1), 3.5, 6); return o

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['icons']: icons(*a[1:])
    else: cut_town4.MAXW = 990; world(a[1] if a[:1] == ['look'] else None, (water, beach), 2472, 2856)
