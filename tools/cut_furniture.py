#!/usr/bin/env python3
"""The furniture shop redrawn, every piece seen from the front, the side and the back (docs/design/furniture_prompts.md) -> public/assets/bld/<sprite>.webp, 3 x its size in a room.
    git fetch origin codex/furniture && git archive FETCH_HEAD tools/sheets/new | tar -x     the sheets fu_NNN.png (not in git here: 45 MB; they stay on that branch)
    python3 tools/cut_furniture.py            every sheet that is there; then bump FURN_V in public/atlaspics.js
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
MEND = {
    'f4tsd': lambda v: [v[0], wood(v[1], v[0]), v[2]], 'f4pbar': lambda v: [v[0], wood(wood(v[1], v[0], (0, 0, .48, .5), (0, 0, 1, .42)), v[0], (0, .5, 1, 1), (0, .45, 1, 1)), v[2]],
    'f4vgls': lambda v: [v[0], wood(v[1], v[2]), v[2]], 'f4vsid': lambda v: [v[0], wood(v[1], v[2]), v[2]], 'f4wor': lambda v: [v[0], v[1], wood(v[2], v[1])],
    'g4qcrt': lambda v: [v[0], grey(wood(wood(v[1], v[0], (0, 0, 1, .27), (0, 0, 1, .3)), v[0], (0, .27, 1, 1), (0, .3, 1, 1))), v[2]],
    'g4kcof': lambda v: [v[0], v[1], wood(v[2], v[1], (0, .52, 1, 1), (0, .45, 1, 1))], 'g4kmarb': lambda v: [v[0], v[1], wood(v[2], v[0], (0, .22, 1, 1), (0, .43, 1, 1), False)],
    'kcounter': lambda v: [v[0], scale(wood(v[1], v[0], (0, .39, 1, 1), (0, .44, 1, 1), False), 1.1), v[2]],
    'f4jtab': jtab, 'luxvanity': vanity, 'lconsole': lambda v: [v[0], cols(v[2], (0, 75), (v[2].width - 75, v[2].width)), v[2]], 'lsofa': lambda v: [v[0], scale(v[1], v[0].height / v[1].height), v[2]],
    'g4kcrt': lambda v: [v[0], cols(v[0], (24, 132), (188, v[0].width)), v[2]], 'g4qtab': lambda v: [v[0], v[1], flip(v[0])], 'xmirror': lambda v: [v[0], flip(v[1]), v[2]],
    **{k: turned for k in 'lrugrd lruggr lrugor f4urr f4urg f4uro'.split()}}
WIDE = set('lsofab lsofa lsofao f4sgre f4sbro f4scre f4sbur g4dlap g4dwrk g4qbth g4ffil'.split())   # seen from the back they came out wider than from the front

def piece(a):
    k, names, (w0, h0) = a; v = views(k); v = MEND[k](v) if k in MEND else v; v = [crop(p) for p in v]
    if k in WIDE and v[2].width > v[0].width: v[2] = scale(v[2], v[0].width / v[2].width, 1)
    f = v[0]; z = (w0 * h0 / (f.width * f.height)) ** .5
    if not .75 < (f.width / f.height) / (w0 / h0) < 1.33: z = h0 / f.height   # it used to show another side: as tall as it was
    size = {}
    for p, n in zip(v, names):
        w, h = max(1, round(p.width * z)), max(1, round(p.height * z)); q = np.asarray(p.convert('RGBa').resize((w * UP, h * UP), Image.LANCZOS).convert('RGBA')).copy(); q[..., 3] = np.where(q[..., 3] > 118, 255, 0); q[q[..., 3] == 0] = 0
        Image.fromarray(q).save(A + f'bld/{n}.webp', 'WEBP', quality=90, method=6, alpha_quality=100); size[n] = [w, h]
    return size

def main():
    F = json.loads(subprocess.check_output(['node', '-e', "const d=require('./server/data_furniture.js')().FURNITURE;console.log(JSON.stringify(Object.fromEntries(Object.entries(d).map(([k,f])=>[k,{spr:f.spr,rot:f.rot,r5:f.r5}]))))"], cwd=R)); J = json.load(open(A + 'atlas.json')); S = J['sprites']; T = []; new = []; al = Image.open(A + 'atlas.webp').convert('RGBA').getchannel('A')
    def seen(s): x, y, w, h = S[s]; b = al.crop((x, y, x + w, y + h)).point(lambda a: 255 * (a > 60)).getbbox(); return [b[2] - b[0], b[3] - b[1]] if b else [w, h]   # as big as it LOOKED: some old pictures stood in a much wider empty frame
    for n in D:
        if not os.path.exists(SH + n + '.png'): continue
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
if __name__ == '__main__': look(sys.argv[2], sys.argv[3:] or list(MEND)) if sys.argv[1:2] == ['look'] else main()
