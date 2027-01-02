#!/usr/bin/env python3
"""The furniture shop redrawn, every piece seen from the front, the side and the back (docs/design/furniture_prompts.md) -> public/assets/bld/<sprite>.webp, 3 x its size in a room.
    git fetch origin codex/furniture && git archive FETCH_HEAD tools/sheets/new | tar -x     the sheets fu_NNN.png (not in git here: 45 MB; they stay on that branch)
    python3 tools/cut_furniture.py 57 90      only these sheets (what is in the game already stays as it is); without numbers every sheet that is there. Then bump FURN_V in public/atlaspics.js
    python3 tools/cut_furniture.py look F k …     only a picture of these pieces, before -> after the mending
Front as big as the piece always was, side and back in the same scale. Sizes -> atlas.json `furn` (the atlas keeps the old small pictures, never shown).
Pieces that could not turn before get <sprite>_s and <sprite>_b: their keys go into TURN_NEW in server/furnrot.js (printed at the end).
MEND: what the sheets got wrong is put right here (wood of another red, a view of another size, a rug that was not turned)."""
import json, os, subprocess, sys
import numpy as np
from multiprocessing import Pool
from PIL import Image, ImageDraw
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = R + '/public/assets/'; SH = R + '/tools/sheets/new/'; UP = 3
sys.path.insert(0, R + '/tools')
from pixel_set import lab
D = json.load(open(R + '/tools/furn_sheets.json')); AT = {k: n for n in D for k in D[n][2]}

def crop(im): return im.crop(im.getchannel('A').point(lambda a: 255 * (a > 60)).getbbox())
def views(k):
    n = AT[k]; im = Image.open(SH + n + '.png').convert('RGBA'); c, r, P = D[n]; i = P.index(k); cw, ch = im.width // c, im.height // r; x, y = i % (c // 3) * 3 * cw, i // (c // 3) * ch
    return [crop(im.crop((x + j * cw, y, x + (j + 1) * cw, y + ch))) for j in range(3)]

def wood(p, ref, box=None, rbox=None, warm=True):   # p gets the colours of ref: as light and dark as there, tone for tone. box = only there (left, top, right, foot; parts of the picture)
    a, b = np.asarray(p).copy(), np.asarray(ref)
    def sel(q, bx):
        h, w = q.shape[:2]; m = q[..., 3] > 128; rgb = q[..., :3].astype(int); k = np.zeros((h, w), bool); x0, y0, x1, y1 = bx or (0, 0, 1, 1); k[round(y0 * h):round(y1 * h), round(x0 * w):round(x1 * w)] = True; m &= k
        return m & (rgb[..., 0] - rgb[..., 2] > 24) & (rgb[..., 0] > rgb[..., 1]) if warm else m
    m, n = sel(a, box), sel(b, rbox); L, M = lab(a[m][:, :3])[:, 0], lab(b[n][:, :3])[:, 0]; u, v = np.median(L), np.median(M); q = np.where(L < u, L * v / u, v + L - u)   # its middle tone becomes the one of ref, darks stay dark; no stretching, so flat wood stays flat
    s = b[n][:, :3].astype(float); g = np.linspace(M.min(), M.max(), 24); t = [(c, np.median(s[abs(M - c) < .035], 0)) for c in g if (abs(M - c) < .035).sum() > 20]; x, ramp = np.array([c for c, _ in t]), np.array([c for _, c in t])
    a[m, :3] = np.dstack([np.interp(q, x, ramp[:, i]) for i in range(3)])[0].round(); return Image.fromarray(a)
def scale(p, x, y=None): return p.resize((round(p.width * x), round(p.height * (y or x))), Image.LANCZOS)
def cols(p, *L):   # the picture made narrower: only these stretches of columns
    o = Image.new('RGBA', (sum(b - a for a, b in L), p.height)); x = 0
    for a, b in L: o.paste(p.crop((a, 0, b, p.height)), (x, 0)); x += b - a
    return o
def flip(p): return p.transpose(Image.FLIP_LEFT_RIGHT)
def wipe(p, keep): a = np.asarray(p).copy(); Y, X = np.mgrid[:p.height, :p.width]; a[~keep(X, Y), 3] = 0; return Image.fromarray(a)
def grey(p): a = np.asarray(p).copy(); q = a[..., :3].astype(float); m = (np.minimum(q[..., 0], q[..., 2]) > q[..., 1] + 6) & (q[..., 2] > q[..., 0] - 14); l = (q @ [.3, .59, .11])[..., None]; a[..., :3] = np.where(m[..., None], l + (q - l) * .2, q); return Image.fromarray(a)

def jtab(v): return [v[0], wipe(v[2], lambda X, Y: (((X - 127) / 84) ** 2 + ((Y - 83) / 52) ** 2 < 1) | (Y < 70) & (abs(X - 129) < 46) | (Y > 159) & (abs(X - 129) < 46) | (Y > 110) & (Y < 166) & ((abs(X - 77) < 13.5) | (abs(X - 183) < 13.5))), flip(v[0])]
def vanity(v): v[2] = wipe(v[2], lambda X, Y: ~((Y > 219) & (X > 58) & (X < 176))); return v
def turned(v): return [v[0], v[0].rotate(-90, expand=True), v[0].rotate(180)]
def tint(p, sel, gain): a = np.asarray(p).copy(); q = a[..., :3].astype(float); m = sel(q[..., 0], q[..., 1], q[..., 2]) & (a[..., 3] > 0); a[..., :3] = np.where(m[..., None], (q * gain).clip(0, 255), q); return Image.fromarray(a)
def planks(p, x0, y0, x1, y1, col, n, top=None):   # boards seen from behind, laid over what stood in front. top = they start this far under the piece's own upper edge (a rounded back)
    a = np.asarray(p).copy(); w = (x1 - x0) / n; c = np.array(col)
    for x in range(x0, x1):
        y = y0 if top is None else int(np.argmax(a[:, x, 3] > 128)) + top; f = (x - x0) % w; side = x < x0 + 4 or x >= x1 - 4
        a[y:y1, x, :3] = (50, 20, 24) if side and y0 <= y1 else c * (.72 if f < 3 else 1.14 if f < 6 else 1); a[y:y1, x, 3] = 255; a[y1 - 4:y1, x, :3] = (50, 20, 24)
        if not side: a[y:y + 4, x, :3] = (c * 1.3).clip(0, 255)
    return Image.fromarray(a)
def desk(v): q = planks(flip(v[0]), 18, 97, 270, 190, (139, 62, 56), 6, 7); a = np.asarray(q).copy(); a[204:264, 32:106, :3] = (126, 52, 50); return [v[0], v[1], Image.fromarray(a)]
def tub(v, n): return [v[0], cols(v[0], (0, n), (v[0].width - n, v[0].width)), v[2]]
BLUE = lambda r, g, b: (b > g + 8) & (r + g + b > 210)
MEND = {
    'f4wdsk': desk, 'g4nflo': lambda v: [v[0], v[1], planks(flip(v[0]), 4, 50, 250, 222, (176, 100, 58), 8)], 'rtub': lambda v: tub(v, 88), 'g4bclw': lambda v: tub(v, 86),
    'g4bsho': lambda v: [v[0], v[1], tint(tint(v[2], lambda r, g, b: (r > g + 40) & (b > g + 40), (.36, .7, .33)), BLUE, (.84, 1.04, 1.04))], 'g4pcla': lambda v: [v[0], v[1], scale(v[2], 1.5, 1)],
    'g4wdry': lambda v: [v[2], wood(v[1], v[2]), flip(v[2])], 'g4xtwl': lambda v: [v[0], tint(tint(v[1], lambda r, g, b: (r > g + 30) & (g < 140), (.84, 1.06, .66)), lambda r, g, b: (r > g + 12) & (g >= 148), (.97, 1.18, 1.14)), v[2]], 'g4xcrt': lambda v: [v[0], wood(v[1], v[0]), v[2]], 'dayrack': lambda v: [grey(p) for p in v],
    **{k: lambda v: [v[0], flip(v[1]), v[2]] for k in 'g4xcab daysink g4ssnk gbean f4dlam'.split()},
    'f4wcau': lambda v: [v[0], scale(v[1], .86), scale(v[2], .94)], 'f4tsnes': lambda v: [v[0], scale(v[1], .7), scale(v[2], .7)],
    'f4dglo': lambda v: [v[0], tint(v[1], lambda r, g, b: (g > r + 8) & (g > b + 8), (.6, .88, 1.7)), v[2]],
    'g4sarc': lambda v: [v[0], tint(v[1], lambda r, g, b: (b > g + 25) & (b > r + 25), (.5, .86, .93)), v[2]], 'h4warc': lambda v: [v[0], v[1], flip(v[0])],
    'xmushroom': lambda v: [v[0], wood(v[1], v[0], (0, 0, 1, .55), (0, 0, 1, .55)), v[2]], 'xpatio': lambda v: [v[0], wood(wood(v[1], v[0], (0, 0, 1, .42), (0, 0, 1, .42)), v[0], (0, .42, 1, 1), (0, .42, 1, 1)), v[2]],
    'f4tsd': lambda v: [v[0], wood(v[1], v[0]), v[2]], 'f4pbar': lambda v: [v[0], wood(wood(v[1], v[0], (0, 0, .48, .5), (0, 0, 1, .42)), v[0], (0, .5, 1, 1), (0, .45, 1, 1)), v[2]],
    'f4vgls': lambda v: [v[0], wood(v[1], v[2]), v[2]], 'f4vsid': lambda v: [v[0], wood(v[1], v[2]), v[2]], 'f4wor': lambda v: [v[0], v[1], wood(v[2], v[1])],
    'g4qcrt': lambda v: [v[0], grey(wood(wood(v[1], v[0], (0, 0, 1, .27), (0, 0, 1, .3)), v[0], (0, .27, 1, 1), (0, .3, 1, 1))), v[2]],
    'g4kcof': lambda v: [v[0], v[1], wood(v[2], v[1], (0, .52, 1, 1), (0, .45, 1, 1))], 'g4kmarb': lambda v: [v[0], v[1], wood(v[2], v[0], (0, .22, 1, 1), (0, .43, 1, 1), False)],
    'kcounter': lambda v: [v[0], scale(wood(v[1], v[0], (0, .39, 1, 1), (0, .44, 1, 1), False), 1.1), v[2]],
    'f4jtab': jtab, 'luxvanity': vanity, 'lconsole': lambda v: [v[0], cols(v[2], (0, 75), (v[2].width - 75, v[2].width)), v[2]], 'lsofa': lambda v: [v[0], scale(v[1], v[0].height / v[1].height), v[2]],
    'g4kcrt': lambda v: [v[0], cols(v[0], (24, 132), (188, v[0].width)), v[2]], 'g4qtab': lambda v: [v[0], v[1], flip(v[0])], 'xmirror': lambda v: [v[0], flip(v[1]), v[2]],
    'rugb': lambda v: [v[0], rect(v[0]).rotate(-90, expand=True), flip(v[0])], 'jacuzzi': lambda v: [v[0], v[1], flip(v[0])], 'jpond': lambda v: [v[0]] + [scale(p, v[0].width / p.width) for p in v[1:]], 'wpillar': lambda v: [pink(p) for p in v],
    'wglass': lambda v: [tint(p, lambda r, g, b: (b > 200) & (g > 180) & (r < 142), (1.32, .95, .93)) for p in v],
    'wcream': lambda v: [v[0], tint(v[1], lambda r, g, b: g > b + 30, (1.03, .99, 1.1)), v[2]],
    **{k: turned for k in 'lrugrd lruggr lrugor f4urr f4urg f4uro'.split()}}
WIDE = set('lsofab lsofa lsofao f4sgre f4sbro f4scre f4sbur g4dlap g4dwrk g4qbth g4ffil g4sgrn g4ssnk g4svan f4rchs'.split())   # seen from the back they came out wider than from the front
SIDE = set('xebike xtreadmill xmoto xoslide xobird f4wtel'.split())   # they used to be shown from the side: as tall as that was

KEEP = set('gbush gbush2 gfgate gfbox ghay gtap gmailbox gstump grock ghedge ghedgef gfwhite gfbamboo gfbed gfbed2 glplanter gfount2 gsbench ghring gparasol ymill yglass gtree gtreeoak gsakura gtreew gpine gpalm gfiron ggrass gfount gpond gwell glamp glampb gpergola gfcart'.split())   # these stand all over the town (and have pictures for the seasons): the front stays, side and back take its colours
LEN = {**{f'divider{i}': (20, 158) for i in range(1, 31)}, 'whooks': (14, 54), 'bhammock': (32, 104)}   # the side picture is this big: as long on the floor as the front is wide
WALLS = set('wpink wcream wblue wgrey wwood wcornerl wcornerr wwin wpic wshelf wdoor wdoorg wdoorway wdoorl wrail wglass wlowg wlowc wsliding wcurtain wshoji wshelfdiv whalf'.split())   # front exactly as big as it was (rooms are full of them, side by side); turned = as long on the floor as it was wide
RUNS = dict(gfwhite=(9, .078, 1), gfbamboo=(8, .09, 1), gfiron=(15, .056, 1), ghedge=(5, 0, 1), ghedgef=(5, 0, 1))   # fences: posts seen one behind the other. how many, how wide one is in the front picture (0 = the side picture), made this narrow

def fit(p, w, h):   # as tall as h, then the plain wall beside the door or window gets longer
    p = p.resize((round(p.width * h / p.height), h), Image.LANCZOS); c = round(p.width * .1); g = w - p.width; a = g // 2; o = Image.new('RGBA', (w, h))
    o.paste(p.crop((0, 0, c, h)), (0, 0)); o.paste(p.crop((c, 0, c + 1, h)).resize((a, h)), (c, 0)); o.paste(p.crop((c, 0, p.width - c, h)), (c + a, 0)); x = p.width - c + a
    o.paste(p.crop((p.width - c - 1, 0, p.width - c, h)).resize((g - a, h)), (x, 0)); o.paste(p.crop((p.width - c, 0, p.width, h)), (x + g - a, 0)); return o
PINK = (245, 161, 214)
def pink(p):   # every pink wall in the pink of the plain one
    a = np.asarray(p).copy(); q = a[..., :3].astype(float); m = (q[..., 0] > 200) & (q[..., 2] > q[..., 1] + 14) & (q[..., 0] > q[..., 1] + 40) & (a[..., 3] > 0); c = np.median(q[m], 0); a[m, :3] = (q[m] * (np.array(PINK) / c)).clip(0, 255); return Image.fromarray(a)
def rect(p):   # a rug drawn narrower at the far end -> straight
    a = np.asarray(p); o = np.zeros_like(a)
    for y in range(p.height):
        x = np.nonzero(a[y, :, 3] > 128)[0]
        if len(x): o[y] = a[y, np.linspace(x[0], x[-1], p.width).round().astype(int)]
    return Image.fromarray(o)
def wall(k, v, w0, h0):   # all three, UP x as big
    W, H = round(w0) * UP, round(h0) * UP; f, s, b = [pink(p) for p in v] if k == 'wwin' else v
    if k in ('wwin', 'wpic', 'wshelf', 'wdoor', 'wdoorg'): f, b = fit(f, W, H), fit(b, W, H)
    else: f, b = f.resize((W, H), Image.LANCZOS), b.resize((W, H), Image.LANCZOS)
    if k in ('wcornerl', 'wcornerr'):   # the four corners of a room
        if k == 'wcornerr': f = flip(views('wcornerl')[0].resize((W, H), Image.LANCZOS))
        f = pink(f); return [f, f.transpose(Image.FLIP_TOP_BOTTOM), flip(f)]
    L = W + round(.78 * H)
    if k in ('wdoor', 'wdoorg'):   # the door itself is a third of the piece: its edge in the middle of the sill
        d = s.crop((0, 0, round(s.width * (.43 if k == 'wdoorg' else 1)), s.height)); h = round(H * 1.45); d = d.resize((min(20 * UP, round(d.width * h / d.height)), h), Image.LANCZOS); foot = W // 2 + 22 * UP; up = max(0, h - foot); o = Image.new('RGBA', (d.width, W + up)); t = 5 * UP
        r = f.crop((2, H - 15, 3, H)).resize((t, 15)).rotate(90, expand=True).resize((t, W)); o.paste(r, ((d.width - t) // 2, up)); o.alpha_composite(d, (0, up + foot - h)); return [f, o, b]
    return [f, s.resize((min((15 if k == 'wglass' else 26) * UP, round(s.width * L / s.height)), L), Image.LANCZOS), b]
def half(f, x0, x1, c):   # one post: the top of it is its middle, the left half mirrored
    a = np.asarray(f)[:, round(x0 * f.width):round(x1 * f.width), 3] > 128; top = np.where(a.any(0), a.argmax(0), 9999); m = round(x0 * f.width + np.mean(np.nonzero(top == top.min())[0])); h = round(f.width * c / 2); l = f.crop((m - h, 0, m, f.height)); o = Image.new('RGBA', (2 * h, f.height)); o.paste(l); o.paste(flip(l), (h, 0)); return o
def run(k, v, z, y):
    n, c, x = RUNS[k]; a = {'gfwhite': (.13, .2), 'gfbamboo': (.05, .11)}.get(k, (.0, .06)); f = scale(v[0], z * UP, y * UP); p = scale(v[1], z * UP, y * UP) if not c else half(f, *a, c); p = scale(p, x, 1); st = round((f.width - (p.width if not c else 0)) / n); o = Image.new('RGBA', (p.width, p.height + st * (n - 1)))
    for i in range(n): o.alpha_composite(p, (0, st * i))
    return o
def gate(f, z, y): f = scale(f, z * UP, y * UP); p = half(f, .02, .2, .16); b = f.crop((round(f.width * .3), 0, round(f.width * .42), f.height)); d = f.width - p.width; o = Image.new('RGBA', (p.width, p.height + d)); o.alpha_composite(p); [o.alpha_composite(b, ((p.width - b.width) // 2, d * i // 6)) for i in range(1, 6)]; o.alpha_composite(p, (0, d)); return o
def tone(p, f, ref):   # p in the colours f has in the picture ref
    a = np.asarray(p).copy(); A, B = [(lambda q: q[q[..., 3] > 200][:, :3].astype(float))(np.asarray(x)) for x in (f, ref)]; m = a[..., 3] > 0; a[m, :3] = ((a[m][:, :3] - A.mean(0)) * (B.std(0) / A.std(0)).clip(.8, 1.2) + B.mean(0)).clip(0, 255); return Image.fromarray(a)
def save(p, n): q = np.asarray(p).copy(); q[..., 3] = np.where(q[..., 3] > 118, 255, 0); q[q[..., 3] == 0] = 0; Image.fromarray(q).save(A + f'bld/{n}.webp', 'WEBP', quality=90, method=6, alpha_quality=100); return [round(p.width / UP), round(p.height / UP)]

def piece(a):
    k, names, (w0, h0) = a; v = views(k); v = MEND[k](v) if k in MEND else v; v = [crop(p) for p in v]
    if k in WALLS:
        T = wall(k, v, w0, h0); out = {n: save(p, n) for p, n in zip(T, names)}; q = {'pw_railing': 'rail', 'pw_glass': 'glass'}.get(names[0], names[0][3:])
        if q in ('pink', 'cream', 'blue', 'grey', 'wood', 'rail', 'glass'): out['pv_' + q] = save(T[1].resize((18 * UP, 190 * UP), Image.LANCZOS), 'pv_' + q)   # the long wall that is sold as a piece of its own
        return out
    if k in KEEP:
        raw = Image.open(A + f'bld/{names[0]}.webp').convert('RGBA'); bx = raw.getchannel('A').point(lambda a: 255 * (a > 60)).getbbox(); old = raw.crop(bx); z = w0 / v[0].width; y = h0 / v[0].height; v = [v[0]] + [tone(p, v[0], old) for p in v[1:]]; T = [scale(p, z * UP, y * UP) for p in v]
        if k in RUNS: T[1] = run(k, [old.resize((v[0].width, v[0].height), Image.LANCZOS) if RUNS[k][1] else v[0], v[1]], z, y)
        if k == 'gfgate': T[1] = gate(old.resize((v[0].width, v[0].height), Image.LANCZOS), z, y)
        u = w0 * UP / old.width; t, b, l, r = [round(q * u) for q in (bx[1], raw.height - bx[3], bx[0], raw.width - bx[2])]   # the same clear edge as the front has (its season pictures fill the frame)
        def frame(p, l=0, r=0): o = Image.new('RGBA', (p.width + l + r, p.height + t + b)); o.paste(p, (l, t)); return o
        return {names[1]: save(frame(T[1]), names[1]), names[2]: save(frame(T[2], l, r), names[2])}
    if k in WIDE and v[2].width > v[0].width: v[2] = scale(v[2], v[0].width / v[2].width, 1)
    f = v[0]; z = (w0 * h0 / (f.width * f.height)) ** .5
    if not .75 < (f.width / f.height) / (w0 / h0) < 1.33: z = h0 / f.height   # it used to show another side: as tall as it was
    if k in SIDE: z = h0 / v[1].height
    size = {}
    for p, n in zip(v, names):
        w, h = max(1, round(p.width * z)), max(1, round(p.height * z)); q = np.asarray(p.convert('RGBa').resize((w * UP, h * UP), Image.LANCZOS).convert('RGBA')).copy(); q[..., 3] = np.where(q[..., 3] > 118, 255, 0); q[q[..., 3] == 0] = 0
        Image.fromarray(q).save(A + f'bld/{n}.webp', 'WEBP', quality=90, method=6, alpha_quality=100); size[n] = [w, h]
    if k in LEN: n = names[1]; size[n] = save(v[1].resize((LEN[k][0] * UP, LEN[k][1] * UP), Image.LANCZOS), n)
    return size

def main(lo=0, hi=999):
    F = json.loads(subprocess.check_output(['node', '-e', "const d=require('./server/data_furniture.js')().FURNITURE;console.log(JSON.stringify(Object.fromEntries(Object.entries(d).map(([k,f])=>[k,{spr:f.spr,rot:f.rot,r5:f.r5}]))))"], cwd=R)); J = json.load(open(A + 'atlas.json')); S = J['sprites']; T = []; new = []; al = Image.open(A + 'atlas.webp').convert('RGBA').getchannel('A')
    def seen(s):   # as big as it LOOKED: some old pictures stood in a much wider empty frame
        if s in J.get('furn', {}): return J['furn'][s]   # cut before
        x, y, w, h = S[s]; f = A + f'bld/{s}.webp'
        if os.path.exists(f): q = Image.open(f).convert('RGBA'); c = crop(q); return [c.width * w / q.width, c.height * h / q.height]
        b = al.crop((x, y, x + w, y + h)).point(lambda a: 255 * (a > 60)).getbbox(); return [b[2] - b[0], b[3] - b[1]] if b else [w, h]
    for n in D:
        if not (lo <= int(n[3:]) <= hi and os.path.exists(SH + n + '.png')): continue
        for k in D[n][2]:
            s = F[k]['spr']; r = list(F[k].get('rot') or [s, s + '_s']); r += [s + '_b'] * (len(r) < 3); T.append((k, r, seen(s))); new += [k] * bool(not F[k].get('rot') or F[k].get('r5'))
    new += [k for k, f in F.items() if k not in AT and f.get('spr') in {t[1][0] for t in T} and (not f.get('rot') or f.get('r5'))]   # the same picture under another name (cr_box, mtlamp)
    with Pool() as p: out = [x for d in p.imap(piece, T, 8) for x in d.items()]
    J['furn'] = {**J.get('furn', {}), **dict(out)}; json.dump(J, open(A + 'atlas.json', 'w'), separators=(',', ':')); print(len(T), 'pieces', len(out), 'pictures', sum(os.path.getsize(A + f'bld/{n}.webp') for n, _ in out) // 1024, 'KB'); print('turn for the first time:', ' '.join(new))

def look(f, ks):
    o = Image.new('RGB', (1900, 330 * -(-len(ks) // 2)), (228, 216, 192)); d = ImageDraw.Draw(o)
    for i, k in enumerate(ks):
        v = views(k); x, y = i % 2 * 950, i // 2 * 330; d.text((x + 4, y + 2), k, fill=(160, 0, 0))
        for j, p in enumerate(v + (MEND[k]([q.copy() for q in v]) if k in MEND else v)): z = min(1, 150 / p.width, 300 / p.height); p = scale(p, z); o.paste(p, (x + 6 + j * 157 + 6 * (j > 2), y + 322 - p.height), p)
    o.save(f)
if __name__ == '__main__': look(sys.argv[2], sys.argv[3:] or list(MEND)) if sys.argv[1:2] == ['look'] else main(*map(int, sys.argv[1:3]))
