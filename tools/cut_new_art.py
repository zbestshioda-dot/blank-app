#!/usr/bin/env python3
"""Codex's redrawn profile frames and pets (tools/sheets/new/{frames_N,pets_NN}.png, prompts docs/design/pets_frames_prompts.md) -> over their old places in public/assets/frames.webp + pets.webp.
    python3 tools/cut_new_art.py [frames] [pets] [petbig] [hens] [animals] [vehicles]     only the sheets that are there; the rest keep their old picture. Then bump ?v= of both files
Each frame keeps the place and the size of the old ring (players bought it by its number), each pet keeps its row and its size."""
import io, json, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import ref_art
R, A = ref_art.R, ref_art.A; C = 64
old = lambda f: io.BytesIO(subprocess.check_output(['git', 'show', '427feea:public/assets/' + f], cwd=R))   # always from the pictures before the redraw: nothing is packed twice
def cells(f, cols, rows):   # a piece belongs to the cell its middle is in
    a = np.asarray(Image.open(f).convert('RGBA')); h, w = a.shape[0] / rows, a.shape[1] / cols; m = a[..., 3] > 40; lab, n = nd.label(m, np.ones((3, 3))); i = range(1, n + 1)
    cy, cx = np.array(nd.center_of_mass(m, lab, i)).T; at = np.where(np.bincount(lab.ravel())[1:] > 20, cy // h * cols + cx // w, -1); own = np.concatenate(([-1], at))[lab]; out = []
    for r in range(rows):
        for c in range(cols):
            p = a.copy(); p[own != r * cols + c] = 0; im = Image.fromarray(p); out.append(im.crop(im.getbbox()) if im.getbbox() else None)
    return out
def size(im, w, h): return im.convert('RGBa').resize((max(1, round(w)), max(1, round(h))), Image.LANCZOS).convert('RGBA')
def solid(im): return np.asarray(im)[..., 3] > 128
def hole(im):   # the see-through part round the middle: [x, y, diameter] as parts of the cell
    lab, _ = nd.label(~solid(im)); n = im.width; c = n // 2; ys, xs = np.nonzero(lab == lab[c + n // 12, c]); assert xs.min() > 0 and ys.min() > 0, 'the ring is open'; return [round(float(v), 3) for v in ((xs.min() + xs.max() + 1) / 2 / n, (ys.min() + ys.max() + 1) / 2 / n, (xs.max() - xs.min() + ys.max() - ys.min() + 2) / 2 / n)]
def frames():
    J = json.load(old('frames.json')); S = Image.open(old('frames.webp')).convert('RGBA'); Z = J['cell']; done = []
    for n, (_, ids) in enumerate(ref_art.FRAMES, 1):
        f = f'{R}/tools/sheets/new/frames_{n}.png'; k = 3 if len(ids) > 1 else 1
        if not os.path.exists(f): continue
        for i, im in zip(ids, cells(f, k, k)):
            x, y = i % J['cols'] * Z, i // J['cols'] * Z; ys, xs = np.nonzero(solid(S.crop((x, y, x + Z, y + Z)))); w, h = xs.max() - xs.min() + 1, ys.max() - ys.min() + 1; z = min((Z - 2) / im.width, (Z - 2) / im.height, (w / im.width + h / im.height) / 2)
            q = size(im, im.width * z, im.height * z); o = Image.new('RGBA', (Z, Z)); px = min(max(round((xs.min() + xs.max() + 1 - q.width) / 2), 0), Z - q.width); py = min(max(ys.max() + 1 - q.height, 0), Z - q.height); o.paste(q, (px, py)); S.paste(o, (x, y)); J['holes'][i] = hole(o); done.append(i)
    S.save(A + 'frames.webp', 'WEBP', quality=90, alpha_quality=100, method=6); json.dump(J, open(A + 'frames.json', 'w'), separators=(',', ':')); print(len(done), 'frames', [J['holes'][i] for i in done])
HOLES = dict(spacecat=(178, 150, 242), galaxypanda=(124, 82, 226), starpanda=(124, 82, 226), nebulapanda=(124, 82, 226))   # the old pictures had see-through holes there, so Codex painted the cyan of the board: galaxy violet instead
TURN = dict(goldcapy=(9,), paintdal=(10, 11))   # steps Codex drew facing left: turned to the right like the rest
def recolour(im, c):
    a = np.asarray(im).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]; k = np.clip((np.minimum(g, b) - r - 70) / 60, 0, 1)[..., None]; v = (np.maximum(g, b) / 255)[..., None]
    return Image.fromarray(np.dstack([a[..., :3] * (1 - k) + np.array(c) * v * k, a[..., 3:]]).round().astype(np.uint8), 'RGBA')
def pets():
    J = json.load(old('pets.json')); S = Image.open(old('pets.webp')).convert('RGBA'); done = []
    L = [(n, ids, f'{R}/tools/sheets/new/pets_{n:02}.png') for n, (_, ids) in enumerate(ref_art.pets()[1], 1)]; L = [x for x in L if os.path.exists(x[2])]
    with Pool(4) as pool: GS = pool.starmap(cells, [(f, 8, 6) for _, _, f in L])
    for (n, ids, f), G in zip(L, GS):
        for i, k in enumerate(ids):
            P = [G[(i // 2 * 3 + v // 4) * 8 + i % 2 * 4 + v % 4] for v in range(12)]; assert all(P), (n, k, 'an empty cell'); y = J['pets'][k]['row'] * C
            P = [p.transpose(Image.FLIP_LEFT_RIGHT) if v in TURN.get(k, ()) else p for v, p in enumerate(P)]
            if k == 'croc': P[:4] = P[8:]   # its new front was a frog: it shows its side, like the old one did
            if k in HOLES: P = [recolour(p, HOLES[k]) for p in P]
            o = [S.crop((v * C, y, v * C + C, y + C)).getbbox() for v in range(12)]; area = lambda b: b[3] - b[1] if k == 'flamingo' else ((b[2] - b[0]) * (b[3] - b[1])) ** .5   # each way it faces keeps the size it had against the others
            zs = [np.median([area(b) for b in o[r:r + 4] if b]) / np.median([area((0, 0) + p.size) for p in P[r:r + 4]]) for r in (0, 4, 8)]; f = min([1.1] + [(C - 4) / (max(p.size) * zs[v // 4]) for v, p in enumerate(P)])
            S.paste((0, 0, 0, 0), (0, y, S.width, y + C))
            for v, p in enumerate(P): z = zs[v // 4] * f; q = size(p, p.width * z, p.height * z); S.alpha_composite(q, (v * C + (C - q.width) // 2, y + C - 2 - q.height))
            J['pets'][k]['n'] = [4, 4, 4]; done.append(k)
    S.save(A + 'pets.webp', 'WEBP', quality=80, alpha_quality=100, method=6); json.dump(J, open(A + 'pets.json', 'w'), separators=(',', ':')); print(len(done), 'pets', ' '.join(done))
def big1(a):   # one pet -> assets/petbig/<id>.webp: 5 cells of 112 (front standing, then 4 steps to the side), feet at the bottom
    from pixel_set import learn, reduce
    k, P, want = a; B = 112; m = 96 / max(P[0].size); area = lambda p: (p.width * p.height) ** .5; s = m * want / (np.median([area(p) for p in P[1:]]) / area(P[0])); s = min([s] + [(B - 2) / max(p.size) for p in P[1:]]); pal = learn(P, 48); o = Image.new('RGBA', (B * 5, B))
    for i, p in enumerate(P): z = s if i else m; q = reduce(p, (max(1, round(p.width * z)), max(1, round(p.height * z))), pal, 1); o.paste(q, (i * B + (B - q.width) // 2, B - q.height)); b = b if i else list(q.size)
    o.save(f'{A}petbig/{k}.webp', lossless=True, method=6); return k, b
def petbig():   # 🐾 the pet as shown in windows (shop, pets window): 96 px, 1 art pixel = 1 css pixel. pets.webp (64 px) is for walking in town. Size of the front in pets.json `b` (no `b` = no big picture yet: the game shows the small one)
    J = json.load(open(A + 'pets.json')); S = Image.open(A + 'pets.webp').convert('RGBA'); os.makedirs(A + 'petbig', exist_ok=True); T = []
    L = [(ids, f'{R}/tools/sheets/new/pets_{n:02}.png') for n, (_, ids) in enumerate(ref_art.pets()[1], 1)]; L = [x for x in L if os.path.exists(x[1])]
    with Pool(4) as pool:
        for (ids, f), G in zip(L, pool.starmap(cells, [(f, 8, 6) for _, f in L])):
            for i, k in enumerate(ids):
                at = lambda v: G[(i // 2 * 3 + v // 4) * 8 + i % 2 * 4 + v % 4]; side = [at(v).transpose(Image.FLIP_LEFT_RIGHT) if v in TURN.get(k, ()) else at(v) for v in range(8, 12)]; P = [side[1] if k == 'croc' else at(1)] + side; P = [recolour(p, HOLES[k]) for p in P] if k in HOLES else P
                y = J['pets'][k]['row'] * C; ar = lambda v: (lambda b: ((b[2] - b[0]) * (b[3] - b[1])) ** .5)(S.crop((v * C, y, v * C + C, y + C)).getbbox()); T.append((k, P, 1 if k == 'croc' else np.median([ar(v) for v in range(8, 12)]) / ar(1)))
        for k, b in pool.imap_unordered(big1, T): J['pets'][k]['b'] = b
    json.dump(J, open(A + 'pets.json', 'w'), separators=(',', ':')); print(len(T), 'big pets')
def hens():   # 5 x 3 cells of 144 x 168, feet at y 164
    f = R + '/tools/sheets/new/hens.png'
    if not os.path.exists(f): return
    G = cells(f, 5, 3); W, H = 144, 168; z = min(160 / max(p.height for p in G), 140 / max(p.width for p in G)); o = Image.new('RGBA', (W * 5, H * 3))
    for i, p in enumerate(G): q = size(p, p.width * z, p.height * z); o.paste(q, (i % 5 * W + (W - q.width) // 2, i // 5 * H + H - 4 - q.height))
    o.save(A + 'hens.webp', 'WEBP', quality=92, method=6); print('15 hens')
def animals():   # the town farm: 2.5x files of their own (atlas.json `hd`), in the shape of their place in the atlas, feet at the bottom
    f = R + '/tools/sheets/new/animals.png'
    if not os.path.exists(f): return
    J = json.load(open(A + 'atlas.json')); G = cells(f, 5, 4); at = {k: G[11 if k == 'chicken_peck' else i + (i > 10) * 4] for i, k in enumerate(ref_art.ANIMALS)}
    for kind in ('cow', 'pig', 'chicken'):
        L = {k: p for k, p in at.items() if k.startswith(kind)}; box = {k: [round(v * 2.5) for v in J['sprites']['an_' + k][2:]] for k in L}; z = {k: min(box[k][0] / p.width, box[k][1] / p.height) for k, p in L.items()}
        for k, p in L.items():
            W, H = box[k]; q = size(p, p.width * z[k], p.height * z[k]); o = Image.new('RGBA', (W, H)); o.paste(q, ((W - q.width) // 2, H - q.height))
            for s in ('', '_s'): o.save(f'{A}bld/an_{k}{s}.webp', 'WEBP', quality=92, method=6)
        print(kind, [round(v, 2) for v in z.values()])
    J['hd'] = sorted(set(J['hd']) | {'an_' + k for k in at}); json.dump(J, open(A + 'atlas.json', 'w'), separators=(',', ':'))
def ride1(a):   # one ride -> assets/bld/w_<key>_{s,f,b}.webp, 3 x its size in town; side as wide as the ride always was, front and back in the same scale (magic mounts: as big as their old front)
    k, P, B, old, key = a; z = old[0][0] / P[0].width; L = []
    if key == 'magenta': P = [unpink(p) for p in P]
    if B[0]:   # the roof in the same paint as the doors is painted with them; a second colour (the taxi's green, the tuk-tuk's roof) stays
        q = [np.asarray(p).astype(float) for p in P]; m = [np.asarray(b) for b in B]; mid = lambda c: np.median(np.concatenate([x[(y[..., c] > 0) & (y[..., 3] > 0)][:, :3] for x, y in zip(q, m)] + [np.zeros((1, 3))]), 0)
        if np.abs(mid(0) - mid(1)).max() < 42: B = [Image.fromarray(np.where((y[..., 3:] > 0), np.array([255, 0, 0, 255], np.uint8), y)) for y in m]
    for v, p, b, (w, h) in zip('sfb', P, B, old):
        zv = min(z, (w * h / (p.width * p.height)) ** .5) if v != 's' and k[0] == 'm' and k not in ('mini', 'mlimo', 'mclaren') else z
        W, H = round(p.width * zv), round(p.height * zv); q = size(p, W * 3, H * 3); q.save(f'{A}bld/w_{k}_{v}.webp', 'WEBP', quality=90, alpha_quality=100, method=6); L.append([W, H])
        if b is not None: b.resize((W * 3, H * 3), Image.BOX).save(f'{A}bld/w_{k}_{v}_p.webp', 'WEBP', lossless=True, method=6)
    return k, L
def unpink(p): a = np.asarray(p).astype(int).copy(); r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = (np.minimum(r, b) - g > 14) & (abs(r - b) < 70); a[m, 0] = a[m, 2] = g[m] + 6; return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')   # the sheet's pink between the spokes
def vehicles():   # 🚗 the 47 rides, sheets veh_NN.png + the parts maps veh_NN_parts.png (docs/design/vehicles_prompts.md). Sizes -> atlas.json `veh` (the atlas keeps the old small pictures, never shown). Then bump VEH_V
    import ref_veh; J = json.load(open(A + 'atlas.json')); S = J['sprites']; T = []; F = [(f'{R}/tools/sheets/new/veh_{n:02}.png', ids, c) for n, (c, ids) in enumerate(ref_veh.SHEETS, 1)]; F = [x for x in F if os.path.exists(x[0])]
    with Pool(4) as pool:
        for (f, ids, c), G in zip(F, pool.starmap(places, [(f, 3, 3) for f, _, _ in F])):
            m = f[:-4] + '_parts.png'; M = Image.open(m).convert('RGB') if os.path.exists(m) else None
            for i, k in enumerate(ids): P = G[i * 3:i * 3 + 3]; old = [S[f'w_{k}_{v}'][2:] for v in 'sfb']; T.append((k, [p for p, _ in P], [M and parts(M.crop(b)) for _, b in P], old, c))
        J['veh'] = dict(pool.map(ride1, T))
    json.dump(J, open(A + 'atlas.json', 'w'), separators=(',', ':')); print(len(T), 'rides')
def places(f, cols, rows):   # cells() + where each one was on the sheet
    a = np.asarray(Image.open(f).convert('RGBA')); h, w = a.shape[0] // rows, a.shape[1] // cols; out = []
    for p, i in zip(cells(f, cols, rows), range(cols * rows)):
        if p is None: out.append((None, None)); continue
        q = np.asarray(p); x0, y0 = None, None; c = Image.fromarray(a[i // cols * h:(i // cols + 1) * h, i % cols * w:(i % cols + 1) * w]); m = np.asarray(c)[..., 3] > 40; ys, xs = np.nonzero(m); b = Image.fromarray((m * 255).astype(np.uint8)).getbbox()
        full = c.getbbox(); out.append((p if p.size == (full[2] - full[0], full[3] - full[1]) else c.crop(full), (full[0] + i % cols * w, full[1] + i // cols * h, full[2] + i % cols * w, full[3] + i // cols * h)))
    return out
def parts(im):   # the paint mask: red = body, green = the second colour
    a = np.asarray(im).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]; red = (r > 150) & (g < 64) & (b < 64); org = (r > 180) & (g >= 64) & (g < 190) & (b < 64); o = np.zeros(a.shape[:2] + (4,), np.uint8); o[red] = (255, 0, 0, 255); o[org] = (0, 255, 0, 255); return Image.fromarray(o, 'RGBA')
if __name__ == '__main__': [globals()[k]() for k in ('frames', 'pets', 'petbig', 'hens', 'animals', 'vehicles') if k in sys.argv[1:] or not sys.argv[1:]]
