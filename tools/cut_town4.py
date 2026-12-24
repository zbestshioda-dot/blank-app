"""Cut the second half of the 22 Dec sheets (4-11 of tools/sheets/town_prompts_3.md) into the world atlas, with the town's edge
(2 px dark brown at 48 px a tile, as tools/cut_town3.py). Every piece gets a slot of its own size in one free block of the atlas, so
the tiles below are the size it is drawn at (a person is ~1.55 tiles tall). Starts from the committed atlas: running it again costs no quality.
    python3 tools/cut_town4.py            (then bump AV in public/game.js)
    python3 tools/cut_town4.py look DIR   (only writes the pieces to DIR/pieces.png)
    python3 tools/cut_town4.py stalls     -> assets/stalls.webp (the four market stalls players open)
"""
import io, json, multiprocessing, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_town3 import A, LINE, PX, R, T, cells, edge, key, lift, piece, shrink
X0, Y0, MAXW = 3552, 2896, 4600   # the free block

def lift_pink(name, boxes, rim=5):
    """lift() for a sheet where some things really are pink: inside those cells only the rim next to the backdrop is cleaned"""
    px, mix = lift(name, 'm'); im, bg, back, _ = key(name, 'm'); near = ndimage.binary_dilation(back | (mix > .8), iterations=rim)
    for x0, y0, x1, y1 in boxes:
        c = np.zeros(back.shape, bool); c[y0:y1, x0:x1] = True; c &= ~near; px[c, :3] = im[c]; px[c, 3] = 255
    return px, mix

def joined(p, w, h, axis):
    """one period of something laid end to end: no edge where the next piece joins"""
    q = shrink(p, w, h); s = np.concatenate([q] * 3, axis); e = np.asarray(edge(s, crop=False)); n = q.shape[axis]
    return Image.fromarray(e[:, n:2 * n] if axis else e[n:2 * n])   # from the line before the post on: the piece laid next brings its own

def ranch():
    px, _ = lift('ranch2.jpg', 'm'); B = cells(px, 4, 4); o = {}
    for i, n, w, k in [(0, 'rb_coop', 2.6, {}), (1, 'rb_sty', 4, {}), (2, 'rb_barn', 4.4, {}), (8, 'rp_eggs', .68, {}), (9, 'rp_trough', 1.7, {}), (10, 'rp_bucket', .6, {'thin': True}), (11, 'rp_milkcan', .54, {}),
                       (12, 'rp_hay', 1.4, {}), (13, 'rp_water', 1.45, {}), (14, 'wheelbarrow', 1.6, {}), (15, 'rp_sign', 1.7, {})]: o[n] = piece(px, B[i], w, **k)
    x0, y0, x1, y1 = B[4]; p = px[y0:y1, x0:x1]; o['rf_h'] = joined(p[:, :307], 72, 46, 1); o['rf_end'] = edge(shrink(np.concatenate([p[:, :19], p[:, 18::-1]], 1), 10, 46))   # the fence: post + rails, 1.5 tiles; its last post
    x0, y0, x1, y1 = B[3]; o['rf_post'] = joined(px[229:403, x0:x1], 12, 48, 0)   # the same fence seen along its length, one post a tile
    x0, y0, x1, y1 = B[5]; p = px[y0:y1, x0:x1]; s = 54 / p.shape[0]; f = lambda a, b, w: shrink(p[:, a:b], w, 54); q = [f(0, 76, 18), f(76, 185, 46), f(185, 239, 13), f(239, 349, 46), f(349, p.shape[1], 18)]
    o['rf_gate'] = edge(np.concatenate(q, 1))   # its leaves made longer: the way in is three tiles
    for i, n in ((6, 'rf_open_l'), (7, 'rf_open_r')): x0, y0, x1, y1 = B[i]; o[n] = edge(shrink(px[y0:y1, x0:x1], round((x1 - x0) * s), round((y1 - y0) * s)))
    return o

def town():
    P = [(1024, 1536, 1536, 2048), (1536, 1536, 2048, 2048)]; px, mix = lift_pink('town_small.jpg', P); im, *_ = key('town_small.jpg', 'm'); B = cells(px, 4, 4); o = {}
    x0, y0, x1, y1 = 156, 706, 258, 800; g = im[y0:y1, x0:x1]; m = np.clip((np.minimum(g[..., 0], g[..., 2]) - g[..., 1]) / 255, 0, 1); pane = ndimage.binary_opening(m > .12, iterations=2); s = g[..., 1] - np.median(g[..., 1][pane]) if pane.any() else 0
    px[y0:y1, x0:x1][pane] = np.dstack([np.clip(np.array([196, 212, 206]) + (s * .35)[..., None], 0, 255), np.full(m.shape, 255.)])[pane]   # the popcorn glass: the backdrop shone through it
    for i, n, w, k in [(0, 'signpost', 1, {}), (1, 'o_signboard', 2.45, {}), (2, 'o_phonebooth', 1.1, {}), (3, 'postbox', .66, {}), (4, 'kiosk', 2.15, {}), (5, 'x_cafeset', 2.88, {'thin': True}), (6, 'o_parasol', 2.1, {}), (7, 'x_workbench', 2.25, {}),
                       (8, 'x_toolbox', 1.65, {}), (9, 'o_cave', 4.2, {}), (10, 'xb_lighthouse', .7, {}), (10, 'd_lighthouse', 2.4, {'thin': True}), (11, 'tx_gate', 3.15, {}), (12, 'rock', 1, {}), (13, 'tuft', .7, {'thin': True}), (14, 'w_lotus', 1.5, {}), (15, 'w_lotus2', .95, {})]: o[n] = piece(px, B[i], w, **k)
    return o

def beach():
    px, _ = lift('deco_beach.jpg', 'm'); B = cells(px, 4, 2)
    return {n: piece(px, b, w, thin=t) for b, (n, w, t) in zip(B, [('d_longtail', 4.3, 0), ('d_swan', 2.4, 0), ('d_rowboat', 2.5, 0), ('d_guard', 1.95, 1), ('d_ringpost', .95, 0), ('d_sandcastle', 1.4, 0), ('d_shells', .85, 1), ('d_driftwood', 1.8, 0)])}

def park():
    px, _ = lift_pink('deco_park.jpg', [(0, 644, 644, 1288)]); B = cells(px, 4, 2)
    x0, y0, x1, y1 = B[6]; p = px[y0:y1, x0:x1]; cream = (p[..., :3] > (215, 200, 165)).all(-1) & (p[..., 3] > 128); cream = ndimage.binary_opening(cream, iterations=3); ys, xs = np.where(cream)   # the street clock: its painted hands out, the game draws the real time (public/drawing.js)
    cx, cy, r = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, (xs.max() - xs.min()) / 2; yy, xx = np.mgrid[:p.shape[0], :p.shape[1]]; d = np.hypot(xx - cx, yy - cy) / r
    ring = lambda a, b: np.median(p[(d > a) & (d < b) & cream][:, :3], 0); p[d < .75, :3] = ring(.3, .75); s = 1.05 * T / p.shape[1]; print('clock face: r %.3f, %.3f above the foot, %.3f from the middle (tiles)' % (r * s / T, (p.shape[0] - cy) * s / T, (cx - p.shape[1] / 2) * s / T))
    o = {n: piece(px, b, w, thin=t) for b, (n, w, t) in zip(B, [('d_hedge_h', 2.1, 0), ('d_hedge_v', .64, 0), ('d_planter', 2.3, 0), ('d_flagpole', 3, 0), ('d_jar', 1.1, 0), ('d_bamboo', 3, 1), ('d_clock', 1.05, 0), ('d_topiary', 2.6, 0)])}
    f = o['d_flagpole']; a = np.asarray(f)[-12:, :, 3] > 0; xs = np.where(a.any(0))[0]; m = round((xs.min() + xs.max()) / 2); c = Image.new('RGBA', (2 * (f.width - m), f.height)); c.paste(f, (c.width // 2 - m, 0)); o['d_flagpole'] = c   # its foot in the middle: that is the point it stands on
    return o

def play():
    px, _ = lift('deco_play.jpg', 'm'); B = cells(px, 3, 2)
    return {n: piece(px, b, w, thin=t) for b, (n, w, t) in zip(B, [('d_slide', 2.9, 0), ('d_swing', 3.3, 1), ('d_seesaw', 2.6, 0), ('d_springer', 1.05, 0), ('d_dome', 2.8, 1), ('d_sandbox', 2.6, 0)])}

def temple_farm():
    px, _ = lift('deco_temple_farm.jpg', 'm'); B = cells(px, 4, 2)
    return {n: piece(px, b, w, thin=t) for b, (n, w, t) in zip(B, [('d_urn', 1.25, 0), ('d_singha_r', 1.4, 0), ('d_singha_l', 1.4, 0), ('d_candles', 1.75, 1), ('d_haystack', 2.2, 0), ('d_windpump', 2.9, 1), ('d_cabbage', 2.4, 0), ('d_corn', 2.4, 1)])}

def ball_house():
    px, _ = lift('rides_small.jpg', 'm'); return {'b_playland_f': piece(px, cells(px, 4, 2)[7], 4.8)}

def stalls():
    """the market stalls players open: classic, gold, sakura, neon side by side in equal frames, 3 tiles wide, 96 px a tile (public/townart.js, public/stallview.js)"""
    T, PX = globals()['T'] * 2, globals()['PX'] * 2
    px, _ = lift_pink('stalls4.jpg', [(0, 1024, 1024, 2048), (1024, 1024, 2048, 2048)], 2); B = cells(px, 2, 2); x0 = min(b[0] % 1024 for b in B); x1 = max(b[2] % 1024 for b in B); k = (3 * T - 2 * PX) / (x1 - x0)
    fh = round(max(b[3] - b[1] for b in B) * k) + 2 * PX; sh = Image.new('RGBA', (4 * 3 * T, fh))
    for i, b in enumerate(B):
        ox = i % 2 * 1024; p = px[b[1]:b[3], ox + x0:ox + x1]; q = shrink(p, 3 * T - 2 * PX, round(p.shape[0] * k)); ex = np.maximum(0, np.minimum(q[..., 0], q[..., 2]) - q[..., 1] - 40) * (i == 2); q[..., 0] -= ex * .3; q[..., 2] -= ex   # sakura: backdrop light on the outer petals
        q = edge(q, thin=i == 3, crop=False, s=2); sh.paste(q, (i * 3 * T, fh - q.height))
    sh.save(os.path.join(A, 'stalls.webp'), 'WEBP', quality=92, method=6); print('stalls.webp', sh.size, os.path.getsize(os.path.join(A, 'stalls.webp')), 'bytes')

def even(n): return n + n % 2
def write(n, suf, o, at, old, box):
    base = lambda n: Image.open(io.BytesIO(subprocess.run(['git', 'show', f'HEAD:public/assets/{n}.webp'], cwd=R, capture_output=True, check=True).stdout)).convert('RGBA')
    im, half = base(n), base(n + '_half'); im.paste((0, 0, 0, 0), box); W = dict(quality=80, alpha_quality=80, method=6)
    for x, y, w, h in old: im.paste((0, 0, 0, 0), (x, y, x + w, y + h))
    for k, p in o.items(): im.paste(p, tuple(at[k][:2])); p.save(os.path.join(A, 'bld', k + suf + '.webp'), 'WEBP', quality=90, method=6)   # phones draw from these
    for x0, y0, x1, y1 in [box] + [(x // 2 * 2, y // 2 * 2, even(x + w), even(y + h)) for x, y, w, h in old]: half.paste(im.crop((x0, y0, x1, y1)).resize(((x1 - x0) // 2, (y1 - y0) // 2), Image.LANCZOS), (x0 // 2, y0 // 2))
    im.save(os.path.join(A, n + '.webp'), 'WEBP', quality=90, alpha_quality=90, method=6); half.save(os.path.join(A, n + '_half.webp'), 'WEBP', **W)   # 90: every save costs the whole sheet a little

def world(look=None, sets=(ranch, town, beach, park, play, temple_farm, ball_house), X0=X0, Y0=Y0):   # (tools/cut_town5.py packs its own sets with this)
    o = {}
    for f in sets: o.update(f())
    at, x, y, rh = {}, 0, 0, 0   # shelf pack on even pixels: the half atlas for phones lines up
    for n, p in sorted(o.items(), key=lambda q: (-q[1].height, q[0])):
        if x + p.width > MAXW: x, y, rh = 0, y + even(rh) + 2, 0
        at[n] = [X0 + x, Y0 + y, p.width, p.height]; x += even(p.width) + 2; rh = max(rh, p.height)
    if look:
        W = max(a[0] + a[2] for a in at.values()) - X0; w = 1500; rows, x, y, rh = [], 0, 0, 0
        for n in sorted(o, key=lambda n: -o[n].height):
            p = o[n]
            if x + p.width > w: x, y, rh = 0, y + rh + 8, 0
            rows.append((p, x, y)); x += p.width + 8; rh = max(rh, p.height)
        c = Image.new('RGBA', (w, y + rh), (134, 164, 82, 255)); [c.paste(p, (a, b), p) for p, a, b in rows]; c.save(os.path.join(look, 'pieces.png')); print(c.size, {n: (round(p.width / T, 2), round(p.height / T, 2)) for n, p in o.items()}); return
    JF = os.path.join(A, 'atlas.json'); J = json.load(open(JF)); S = J['sprites']; box = (X0, Y0, X0 + even(max(a[0] + a[2] for a in at.values()) - X0), Y0 + even(max(a[1] + a[3] for a in at.values()) - Y0))
    for n, s in S.items(): assert n in o or not (s[0] < box[2] and s[0] + s[2] > box[0] and s[1] < box[3] and s[1] + s[3] > box[1]), f'{n} is in the block'
    old = [tuple(S[n]) for n in o if n in S and tuple(S[n]) != tuple(at[n])]
    with multiprocessing.get_context('fork').Pool(2) as pool: pool.starmap(write, [(n, suf, o, at, old, box) for n, suf in (('atlas', ''), ('atlas_snow', '_s'))])
    S.update(at); json.dump(J, open(JF, 'w'), separators=(',', ':')); print('ok', len(o), 'pieces', box)

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['look']: world(a[1])
    elif a: globals()[a[0]]()
    else: world()
