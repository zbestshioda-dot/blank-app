"""Cut the 22 Dec sheets (prompts in tools/sheets/town_prompts_3.md) into the game's own pictures, all with the town's edge:
the picture's own outline is peeled off and a 2 px dark-brown line at 48 px a tile goes round it (as in tools/bld_edge.py).
    python3 tools/cut_town3.py football   fb_set.jpg    -> assets/football.webp + .json
    python3 tools/cut_town3.py hq         gang_hq2.jpg  -> assets/gang_hq.webp   (magenta = the gang's colour, its shade kept: hqFrame in public/bigsign.js)
    python3 tools/cut_town3.py rides      rides_big.jpg -> assets/rides.webp + .json (+ rides_small.jpg: horses, cars, cabins, pool things)
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(R, 'public', 'assets'); SH = os.path.join(R, 'tools', 'sheets')
LINE, PX, T = (42, 29, 20), 2, 48   # edge colour, edge width, stored pixels a tile

def key(name, hue):
    """the sheet with its flat backdrop gone. hue 'm' magenta / 'c' cyan: how much of it is left in a soft edge pixel says its alpha"""
    im = np.asarray(Image.open(os.path.join(SH, name)).convert('RGB')).astype(float); H, W, _ = im.shape
    edge = np.concatenate([im[:4].reshape(-1, 3), im[-4:].reshape(-1, 3), im[:, :4].reshape(-1, 3), im[:, -4:].reshape(-1, 3)])
    bg = np.median(edge, 0); d = np.sqrt(((im - bg) ** 2).sum(2)); lab, n = ndimage.label(d < 60)
    ids = np.arange(1, n + 1); sz = ndimage.sum(np.ones_like(d), lab, ids); md = ndimage.mean(d, lab, ids)
    rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); back = np.isin(lab, rim[rim > 0]) | np.isin(lab, ids[(md < 34) & (sz > 6)])
    mix = (np.minimum(im[..., 0], im[..., 2]) - im[..., 1] if hue == 'm' else np.minimum(im[..., 1], im[..., 2]) - im[..., 0]) / (min(bg[0], bg[2]) - bg[1] if hue == 'm' else min(bg[1], bg[2]) - bg[0])
    return im, bg, back, np.clip(mix, 0, 1)

def lift(name, hue):
    """the whole sheet as float RGBA: backdrop out, its colour taken back out of the soft edge pixels"""
    im, bg, back, mix = key(name, hue); gone = back | (mix > .5); near = ndimage.binary_dilation(gone, iterations=4) & ~gone
    m = np.where(near, np.clip((mix - .03) / .97, 0, .95), 0); a = np.where(gone, 0., 1 - m)
    rgb = np.where(gone[..., None], 0, np.clip((im - bg * m[..., None]) / (1 - m[..., None]), 0, 255))
    if hue == 'm': ex = np.maximum(0, np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1] - 4); rgb[..., 0] -= ex; rgb[..., 2] -= ex   # nothing on these sheets is pink: what is left of it is backdrop light
    return np.dstack([rgb, a * 255]), mix

def cells(px, cols, rows):
    """bounding box of the object in every cell, reading order"""
    H, W, _ = px.shape; out = []
    for r in range(rows):
        for c in range(cols):
            y0, x0 = r * H // rows, c * W // cols; m = px[y0:(r + 1) * H // rows, x0:(c + 1) * W // cols, 3] > 128
            lab, n = ndimage.label(m, np.ones((3, 3))); sz = ndimage.sum(m, lab, range(1, n + 1)); ys, xs = np.where(np.isin(lab, [i + 1 for i, s in enumerate(sz) if s > 80]))
            out.append((x0 + xs.min(), y0 + ys.min(), x0 + xs.max() + 1, y0 + ys.max() + 1))
    return out

def shrink(p, w, h):
    """float RGBA to w x h, colours weighted by alpha (no backdrop creeps in)"""
    k = p[..., 3:] / 255; q = np.dstack([p[..., :3] * k, p[..., 3]]).astype(np.float32)
    q = np.dstack([np.asarray(Image.fromarray(q[..., i], 'F').resize((w, h), Image.BOX if p.shape[1] >= 2 * w else Image.LANCZOS)) for i in range(4)])
    return np.dstack([np.clip(q[..., :3] / np.maximum(q[..., 3:] / 255, 1e-3), 0, 255), np.clip(q[..., 3], 0, 255)])

def edge(q, peel=2, thin=False, crop=True, s=1):   # s: drawn s x bigger than the atlas, the line too
    PX = globals()['PX'] * s; peel *= s
    """hard outline: the picture's own dark rim off, the town's line on. thin: lattice work keeps its own rim, only recoloured"""
    h, w, _ = q.shape; a = np.zeros((h + 2 * PX, w + 2 * PX, 4)); a[PX:-PX, PX:-PX] = q; solid = a[..., 3] > 118; lum = a[..., :3].sum(-1)
    for _ in range(peel):
        ring = solid & ~ndimage.binary_erosion(solid, np.ones((3, 3))); dark = ring & (lum < 260)
        if not dark.any(): break
        if thin: a[dark, :3] = LINE; break
        solid &= ~dark
    out = np.where(solid[..., None], a, 0); out[..., 3] = np.where(solid, 255, 0)
    ring = ndimage.binary_dilation(solid, np.ones((3, 3)), iterations=1 if thin else PX) & ~solid; out[ring] = (*LINE, 255)
    out = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)); return out.crop(out.getbbox()) if crop else out

def piece(px, b, tiles, sy=1, **k):
    p = px[b[1]:b[3], b[0]:b[2]]; w = round(tiles * T) - 2 * PX; return edge(shrink(p, w, round(p.shape[0] * w / p.shape[1] * sy)), **k)

def pack(pieces, maxw):
    """shelf pack, 2 px gaps -> sheet, {name: [x, y, w, h]}"""
    x = y = rh = 0; at = {}
    for n, p in sorted(pieces.items(), key=lambda q: -q[1].height):
        if x + p.width > maxw: x, y, rh = 0, y + rh + 2, 0
        at[n] = [x, y, p.width, p.height]; x += p.width + 2; rh = max(rh, p.height)
    sh = Image.new('RGBA', (max(a[0] + a[2] for a in at.values()), y + rh)); [sh.paste(pieces[n], tuple(a[:2])) for n, a in at.items()]
    return sh, {n: at[n] for n in pieces}

def football():
    px, mix = lift('fb_set.jpg', 'm'); B = cells(px, 5, 2)
    N = [('stands', 6), ('score', 3.4), ('dugout', 4.4), ('light', 2.2), ('flag', .8), ('ball', .55), ('cones', 1.6), ('cooler', 1), ('kiosk', 3), ('trophy', 1.2)]   # tiles = drawn width in the game
    x0, y0, x1, y1 = B[2]; g = px[y0:y1, x0:x1]; m = mix[y0:y1, x0:x1]; glass = (m > .07) & (g[..., 3] > 128) & (g[..., :3].sum(-1) > 380)   # the dugout's panes: the backdrop shone through them
    glass = ndimage.binary_opening(glass, iterations=3); lum = g[..., :3].mean(-1); s = lum - lum[glass].mean()
    g[glass] = np.dstack([np.clip(np.array([188, 208, 204]) + s[..., None] * .5, 0, 255), np.full(m.shape, 255.)])[glass]
    out = {}; meta = {}
    for (n, tw), b in zip(N, B): out[n] = piece(px, b, tw, thin=n in ('light', 'dugout', 'ball'))
    f = out['flag']; c = Image.new('RGBA', (f.width * 2 - 8, f.height)); c.paste(f, (f.width - 8, 0)); out['flag'] = c   # its pole in the middle: that is the point it stands on
    from cut_town6 import goal; out['goal'] = goal()
    sh, at = pack(out, 700); sh.save(os.path.join(A, 'football.webp'), 'WEBP', lossless=True, method=6)
    json.dump({'px': T, 'sprites': {n: [*at[n], round(out[n].width / T, 3)] for n in out}}, open(os.path.join(A, 'football.json'), 'w'), separators=(',', ':')); print('football.webp', sh.size, at)
    return out

def hq():
    """six bases, 3 x 2 equal frames, 96 px a tile (sharp, 24 Dec), walls ~6.4 tiles wide (door 1.35, as the shops). Flags and awning stay magenta,
    (v, 0, v): v 225 = the gang's own colour, lighter / darker = its folds"""
    im, bg, back, mix = key('gang_hq2.jpg', 'c'); px, _ = lift('gang_hq2.jpg', 'c'); mag = (np.minimum(im[..., 0], im[..., 2]) - im[..., 1]) / 250
    flat = ndimage.binary_opening(mag > .55, iterations=2); soft = (mag > .12) & ndimage.binary_dilation(flat, iterations=5) & ~flat; px[soft, :3] = LINE   # the pink fringe of the flags is their outline
    H, W, _ = px.shape; x0, x1, y0, y1 = 36, 798, 48, 788; PX = globals()['PX'] * 2; k = .904; fw, fh = round((x1 - x0) * k) + 2 * PX, round((y1 - y0) * k) + 2 * PX; sh = Image.new('RGBA', (fw * 3, fh * 2))
    for i in range(6):
        oy, ox = i // 3 * H // 2 + y0, i % 3 * W // 3 + x0; p = px[oy:oy + y1 - y0, ox:ox + x1 - x0]; f = flat[oy:oy + y1 - y0, ox:ox + x1 - x0].astype(float); q = p.copy(); q[f > 0, :3] = LINE; q[f > 0, 3] = 255
        s = q[..., 3] > 128; thin = s & ~ndimage.binary_dilation(ndimage.binary_opening(s, np.ones((3, 3)), iterations=3), iterations=4); thin[(y1 - y0) // 4:] = False; q[thin, 3] = 0   # the aerials: single lines, drawn as such
        wire = np.zeros((fh, fw)); wire[PX:-PX, PX:-PX] = shrink(np.dstack([np.zeros((*s.shape, 3)), ndimage.binary_dilation(thin, np.ones((3, 3))) * 255.]), fw - 2 * PX, fh - 2 * PX)[..., 3]
        a = np.zeros((fh, fw, 4)); a[PX:-PX, PX:-PX] = shrink(q, fw - 2 * PX, fh - 2 * PX); m = np.zeros((fh, fw), bool); m[PX:-PX, PX:-PX] = shrink(np.dstack([np.zeros((*f.shape, 3)), f * 255]), fw - 2 * PX, fh - 2 * PX)[..., 3] > 120
        lab, n = ndimage.label(m)
        for j in range(1, n + 1):
            g = lab == j; ys, xs = np.where(g); X0, X1, Y0, Y1 = xs.min(), xs.max(), ys.min(), ys.max(); u, t = (xs - X0) / max(1, X1 - X0), (ys - Y0) / max(1, Y1 - Y0)
            if X1 - X0 > 140:   # the awning: fanned stripes, a light top edge, a darker valance
                w = .5 + (u - .5) / (.93 + .07 * t); v = np.where(np.floor(w * 9).astype(int) % 2 == 0, 225, 198); v = np.where(ys <= Y0 + 3, 255, v); v = np.where(ys >= Y1 - 11, v - 30, v); v = np.where((ys >= Y1 - 13) & (ys < Y1 - 11), 150, v)
            else: v = 222 + 22 * np.sin(u * 7.2 + .6); v = np.where(t < .12, v + 10, v)   # a flag: two soft folds
            v = np.clip(np.round(v / 6) * 6, 150, 255); a[ys, xs] = np.stack([v, v * 0, v, v * 0 + 255], 1)
        out = np.asarray(edge(a[PX:-PX, PX:-PX], crop=False, s=2)).copy(); out[(wire > 95) & (out[..., 3] == 0)] = (*LINE, 255)
        mg = (out[..., 0] > 140) & (out[..., 2] > 140) & (out[..., 1] < 10); rgb = np.where((mg | (out[..., 3] == 0))[..., None], LINE, out[..., :3]).astype(np.uint8)   # 128 colours a base: half the download
        rgb = np.asarray(Image.fromarray(rgb).quantize(colors=128, method=Image.Quantize.MEDIANCUT, kmeans=2, dither=Image.Dither.NONE).convert('RGB')); out[..., :3] = np.where(mg[..., None], out[..., :3], rgb); out[out[..., 3] == 0] = 0
        sh.paste(Image.fromarray(out), (i % 3 * fw, i // 3 * fh))
    sh.save(os.path.join(A, 'gang_hq.webp'), 'WEBP', lossless=True, quality=100, method=6); print('gang_hq.webp', sh.size, 'frame', fw, fh)

def wheel(px):
    """the Ferris wheel turns in the game, so it is laid flat again from the picture's own colours: rim, spokes, ring read off along
    a radius (the painted one leans back and would wobble). 16 spokes, a brass pin at every second one where a cabin hangs"""
    cx, cy = 2080, 421; at = lambda a, r: px[np.round(cy + r * np.sin(np.radians(a))).astype(int), np.round(cx + r * np.cos(np.radians(a))).astype(int)]
    prof = lambda angs, r0, r1: np.median([at(a, np.arange(r0, r1)) for a in angs], 0)
    rim, ring, bar = prof((4, 6, -4, -6, 174, 176, 184, 186), 268, 312), prof((13, 15, 17, 43, 45, 47, 133, 135, 137), 146, 164), np.median(px[411:430, 2250:2330], 1); S = 2; n = 628 * S
    yy, xx = np.mgrid[:n, :n]; x, y = (xx + .5) / S - 314, (yy + .5) / S - 314; r = np.hypot(x, y); out = np.zeros((n, n, 4))
    def ringed(p, r0):
        m = (r >= r0) & (r < r0 + len(p)); out[m] = p[(r[m] - r0).astype(int)]; out[m, 3] = 255
    ringed(ring, 146)
    for i in range(16):
        c, s = np.cos(i * np.pi / 8), np.sin(i * np.pi / 8); u, v = x * c + y * s, y * c - x * s; m = (u > 20) & (u < 292) & (np.abs(v) < len(bar) / 2); out[m] = bar[(v[m] + len(bar) / 2).astype(int)]; out[m, 3] = 255
    ringed(rim, 268)
    for i in range(8):
        d = np.hypot(x - 298 * np.cos(i * np.pi / 4), y - 298 * np.sin(i * np.pi / 4)); out[d < 13] = (*LINE, 255); out[d < 9.5] = (196, 146, 66, 255); out[np.hypot(x - 298 * np.cos(i * np.pi / 4) + 2.5, y - 298 * np.sin(i * np.pi / 4) + 2.5) < 4] = (238, 204, 128, 255)
    m = r < 37; out[m] = px[np.round(cy + y[m]).astype(int), np.round(cx + x[m]).astype(int)]; out[m, 3] = 255
    return out

def seats():
    """what riders sit in (rides_small.jpg). A coaster car, a cabin and a bumper car also get '<name>_f': the same picture with only what is in front of the rider"""
    px, _ = lift('rides_small.jpg', 'm'); B = cells(px, 4, 2); out = {}; cut = lambda i: px[B[i][1]:B[i][3], B[i][0]:B[i][2]]
    for i, n, tw in ((0, 'car_horse', 1.62), (4, 'pool_umbrella', 2), (6, 'pool_ring', .8)): out[n] = piece(px, B[i], tw, thin=i == 0)
    c = cut(2); one = np.concatenate([c[:, :170], c[:, 342:]], 1); one[213:] = 0; one[213:, 60:120] = c[213:, 52:112]; one[213:, 225:291] = c[213:, 368:434]   # one seat of the two, on one pair of wheels: a rider a car
    front = {'coaster_car': [[(0, 62), (84, 62), (100, 80), (112, 125), (125, 150), (178, 150), (186, 130), (186, 60), (200, 14), (346, 14), (346, 254), (0, 254)]],
             'fer_gondola': [[(0, 0), (396, 0), (396, 168), (0, 168)], [(0, 168), (52, 168), (30, 300), (118, 300), (134, 455), (258, 455), (272, 300), (366, 300), (344, 168), (396, 168), (396, 499), (0, 499)]],
             'bump_car': [[(0, 200), (160, 213), (215, 232), (245, 262), (272, 312), (300, 328), (345, 300), (395, 240), (464, 235), (464, 464), (0, 464)]]}
    for n, p, tw, sy in (('coaster_car', one, 1.3, 1), ('fer_gondola', cut(1), 1.45, 1.15), ('bump_car', cut(3), 1.4, 1)):
        h, w, _ = p.shape; q = out[n] = edge(shrink(p, round(tw * T) - 2 * PX, round((tw * T - 2 * PX) * h / w * sy)), thin=n == 'fer_gondola', crop=False)
        m = Image.new('L', (w * 4, h * 4)); d = ImageDraw.Draw(m); [d.polygon([(x * 4, y * 4) for x, y in f], fill=255) for f in front[n]]; f = np.asarray(q).copy()
        f[np.asarray(m.resize((q.width - 2 * PX, q.height - 2 * PX), Image.BOX).crop((-PX, -PX, q.width - PX, q.height - PX))) < 128] = 0; out[n + '_f'] = Image.fromarray(f)
    return out

def rides():
    px, _ = lift('rides_big.jpg', 'm'); B = cells(px, 3, 2); out = {}
    for (n, tw), b in zip([('car_base', 6.6), ('car_roof', 7.2), (None, 0), ('fer_stand', 7.7), ('coaster', 11), ('park_gate', 7.2)], B):
        if n == 'park_gate':   # its iron leaves pushed further open: the way through is what the town walks
            p = px[b[1]:b[3], b[0]:b[2]]; W, y0, keep = p.shape[1], 182, 64
            for x0, x1 in ((212, 336), (W - 336, W - 212)):
                q = shrink(p[y0:, x0:x1].copy(), keep, p.shape[0] - y0); p[y0:, x0:x1] = 0; p[y0:, (x0 if x0 < W / 2 else x1 - keep):][:, :keep] = q
        if n: out[n] = piece(px, b, tw, 1.15 if n == 'fer_stand' else 1, thin=n in ('coaster', 'fer_stand'))
    w = wheel(px); out['fer_wheel'] = edge(shrink(w, 7 * T - 2 * PX, 7 * T - 2 * PX), thin=True)
    out.update(seats())
    from cut_town6 import park; out.update(park())
    sh, at = pack(out, 1010); sh.save(os.path.join(A, 'rides.webp'), 'WEBP', quality=92, method=6)
    json.dump({'w': sh.width, 'h': sh.height, 's': at}, open(os.path.join(A, 'rides.json'), 'w'), separators=(',', ':')); print('rides.webp', sh.size, at)

if __name__ == '__main__':
    for w in sys.argv[1:]: globals()[w]()
