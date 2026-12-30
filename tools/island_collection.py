#!/usr/bin/env python3
"""Pack the 120 island outfits (tools/art_src/island/NNN.png, 3 x 6 poses) into the game's outfit sheets.
Only the clothes and the body under the chin come from the new art: the head is the game's own bald head (sheet _base),
so face, hair and head size are the same as in every other outfit (user, 29 Dec: the new heads came out smaller).
Skin (column 6, follows the player's skin tone) = that head + the hands + the bare parts listed in BARE: cream and tan
cloth is too close to skin to tell by colour alone.
Usage: python3 tools/island_collection.py [number ...]   (no number: all, about 2 minutes) · then raise CH_V in public/game.js"""
import json, sys
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path('public/assets/pchar'); SOURCE = Path('tools/art_src/island')
W, H, N = 126, 120, 144   # cell of the game, cell of the art
POSES = (1, 0, 2, 4, 3, 7, 6, 8, 10, 9, 11, 13, 12, 16, 15, 17)   # LifeTown mirrors the other rear step and the right-facing direction
CHIN = 86   # row of the cell where the chin sits
# bare skin besides the hands: A arms, a arms only when raised, N neck and shoulders, T whole trunk, B belly, L legs, F only the ankles, x no hand to be seen from the side or behind, X none at all with the arms down
BARE = {5: 'L', 6: 'X', 8: 'L', 9: 'L', 11: 'LX', 12: 'LX', 13: 'x', 14: 'A', 15: 'a', 19: 'A', 21: 'aNX', 22: 'aNX', 23: 'ANL', 24: 'aNX', 25: 'aNX', 26: 'A',
        27: 'aX', 29: 'AN', 30: 'aX', 32: 'x', 36: 'X', 37: 'B', 40: 'x', 41: 'AN', 42: 'AF', 43: 'X', 44: 'FX', 45: 'F', 47: 'x', 48: 'ANF', 51: 'Lx', 53: 'x',
        55: 'LX', 57: 'L', 58: 'L', 60: 'X', 67: 'AL', 69: 'A', 70: 'X', 71: 'x', 72: 'x', 75: 'x', 76: 'X', 79: 'x', 80: 'x', 82: 'AL', 83: 'ANL', 84: 'X',
        85: 'ATL', 87: 'AL', 88: 'ATL', 89: 'ANL', 90: 'X', 91: 'ANL', 92: 'aL', 93: 'aX', 94: 'X', 95: 'X', 97: 'aLx', 99: 'a', 109: 'x', 111: 'X', 112: 'AN', 114: 'aNLX',
        115: 'AN', 117: 'aN', 118: 'AN', 120: 'F'}
FRONT = {36, 37}   # horns and antlers stand in front of the head
GOGGLES = {88}     # worn up on the hair: over the eyes they would hide the player's face
dil = nd.binary_dilation


def cell(sheet, row, col): return sheet[row*H:row*H+H, col*W:col*W+W].astype(float)
def biggest(m, at=None):
    lb, k = nd.label(m); v = lb[at] if at else 0
    return lb == (v or 1 + np.argmax(nd.sum(m, lb, range(1, k+1))))


def tile(n, i):
    im = Image.open(SOURCE/f'{n:03}.png').convert('RGBA'); s = im.width//3
    t = im.crop((i % 3*s, i//3*s, i % 3*s+s, i//3*s+s))
    return np.asarray(t if s == N else t.resize((N, N), Image.LANCZOS)).astype(float)


def head_of(t):   # the bald head inside its outline
    r, g, b = t[..., 0], t[..., 1], t[..., 2]; lum = t[..., :3] @ [.3, .59, .11]; op = t[..., 3] > 120
    sk = op & (r > 205) & (r-g > 18) & (r-g < 95) & (g > b-2) & (g-b < 50) & (lum > 150)
    y0 = np.where(op.any(1))[0][0]; x = int(np.where(op[y0+8])[0].mean()); s = nd.binary_opening(sk)
    return dil(biggest(s, (y0+14, x))) & sk, op, lum, y0


def old_heads():   # row -> (picture with only the head, its skin mask, centre x)
    B = np.asarray(Image.open(ROOT/'_base.webp').convert('RGBA')); fp = json.load(open(ROOT/'index.json'))['fp']['ssummer']; out = []
    for row in range(16):
        r = row % 8; c, m = cell(B, r, 0), cell(B, r, 6)[..., 3] > 100; lum = c[..., :3] @ [.3, .59, .11]
        fill = (c[..., 3] > 100) & (lum > 125); fill[CHIN+2:] = False; core = biggest(nd.binary_opening(fill & m, iterations=2))
        h = dil(core, iterations=2) & fill & m; h = nd.binary_fill_holes(h)
        ears = dil(h, np.ones((3, 3)), iterations=5) & (c[..., 3] > 100); ears[78:] = False; h |= ears   # the ears stand outside the head's outline
        h = dil(h, np.ones((3, 3)), iterations=2) & (c[..., 3] > 0) & (h | (lum < 125)); h[CHIN+2:] = False
        im = c.copy(); im[~h] = 0; sk = cell(B, r, 6)[..., 3]*h
        d = round(fp[row][1]-fp[r][1]) if fp[row] and fp[r] else 0
        x = np.where(h[60])[0]; out.append((np.roll(im, d, 0), np.roll(sk, d, 0), (x[0]+x[-1])/2))
    return out


def loose(t, ref, lum):   # skin or something close to it (only asked where skin is expected)
    r, g, b = t[..., 0], t[..., 1], t[..., 2]; a, c = ref[0]-ref[1], ref[1]-ref[2]
    return (t[..., 3] > 120) & (r > 185) & (lum > 108) & (r-g > a-14) & (r-g < 108) & (g-b < c+11) & (g-b > -4)


def skin_of(n, t, i, rest, ref, lum, cx, chin, y0, up):
    yy, xx = np.mgrid[:N, :N]; dx = xx-cx; ls = loose(t, ref, lum) & rest; out = np.zeros((N, N), bool); side = i//3 in (2, 5); flags = BARE.get(n, '')
    warm = rest & (lum > 118) & (t[..., 0] > 185) & (t[..., 0]-t[..., 1] > 11) & (t[..., 1]-t[..., 2] > -3) & (t[..., 1]-t[..., 2] < ref[1]-ref[2]+18)   # with the shine on it
    def disc(x, y, r, y1=0):
        q = ((xx-x)**2+(yy-y)**2 < r*r) & (yy >= y1); z = warm & q
        if z.sum() > 7: out[biggest(z)] = True
    if up and side:
        c = rest & (yy < chin-6) & (yy > y0+26) & (np.abs(dx) < 20); top = np.where(warm & c)[0]
        if len(top): y = top.min(); x = xx[warm & c & (yy < y+5)].mean(); disc(x, y+5.5, 7.5)
    elif up:
        for s in (-1, 1):
            c = rest & (dx*s > 20) & (yy < chin) & (yy > y0+20); top = np.where(c & (lum > 90))[0]
            if len(top): y = top.min(); x = xx[c & (yy < y+6)].mean(); disc(x, y+6, 8)
    elif 'X' in flags or (side or i//3 == 1) and 'x' in flags: pass
    elif side:
        disc(cx+13, chin+22, 9, chin+16)
        if not out.any():   # the hand of the other arm, or one held further forward
            lb, k = nd.label(ls & (yy > chin+13) & (yy < chin+31) & (np.abs(dx) < 23)); z = nd.sum(lb > 0, lb, range(1, k+1)) if k else []
            for v in range(k):
                if 9 < z[v] < 70: out |= lb == v+1
    else:
        for s in (-1, 1): disc(cx+s*23, y0+69, 9, y0+63)
    z = np.zeros((N, N), bool)
    if 'A' in flags or 'a' in flags and up:
        z |= (yy < chin+(16 if side else 12)) & (np.abs(dx) > (0 if side else 14)) if up else (np.abs(dx) > (3 if side else 12)) & (yy > chin+4) & (yy < chin+27)
    if 'N' in flags: z |= (yy < chin+13) & (np.abs(dx) < 24)
    if 'T' in flags: z |= yy < chin+36
    if 'B' in flags: z |= (yy > chin+19) & (yy < chin+36) & (np.abs(dx) < 13)
    if 'L' in flags: z |= yy > y0+(87 if n == 91 else 83)
    if 'F' in flags: z |= yy > y0+90
    m = ls & z; lb, k = nd.label(m)
    if k: m = np.isin(lb, 1+np.where(nd.sum(m, lb, range(1, k+1)) >= 8)[0])
    m |= nd.binary_propagation(m, mask=dil(m, iterations=4) & warm & z & (t[..., 0]-t[..., 1] > 24))
    m |= nd.binary_fill_holes(nd.binary_closing(np.pad(out, 3), iterations=2))[3:-3, 3:-3] & rest & (lum > 100)
    return (dil(m) & rest & (lum > 100) & (t[..., 0]-t[..., 1] > ref[0]-ref[1]-20) & (t[..., 1]-t[..., 2] < ref[1]-ref[2]+16)) | m


def fit(arr, sx, cx, x1, y0, chin, y2):   # art cell -> game cell: the head's centre on x1, the chin on CHIN, the feet on row 118
    im = Image.fromarray(arr.clip(0, 255).astype(np.uint8)); L = Image.Resampling.LANCZOS if arr.ndim == 3 else Image.Resampling.BILINEAR
    w = round(N*sx); up = im.crop((0, y0, N, chin)).resize((w, CHIN-41), L); low = im.crop((0, chin, N, y2)).resize((w, 119-CHIN), L)
    o = Image.new(im.mode, (W, H)); x = round(x1-(cx+.5)*sx); o.paste(up, (x, 41)); o.paste(low, (x, CHIN)); return np.asarray(o).astype(float)


def over(a, b):   # b on top of a
    k = b[..., 3:]/255; q = a[..., 3:]/255; al = k+q*(1-k); return np.concatenate([(b[..., :3]*k+a[..., :3]*q*(1-k))/np.maximum(al, 1e-6), al*255], -1)


def pack(n):
    base, skin, dye, hide = (np.zeros((16*H, W)+s) for s in ((4,), (), (), ())); allow = np.zeros((16*H, W), bool); worn = {}
    for row, i in enumerate(POSES):
        up, side, back = row > 7, row % 8 > 4, row % 8 in (3, 4); t = tile(n, i); h, op, lum, y0 = head_of(t)
        if n in GOGGLES:
            t9 = tile(89, i); h9, _, _, y9 = head_of(t9); full = np.roll(h9, y0-y9, 0); full = np.roll(full, round(np.where(op[y0+20])[0].mean()-np.where(full[y0+20])[0].mean()), 1)
            blue = dil(full) & op & (t[..., 2] > t[..., 0]+45) & (np.mgrid[:N, :N][0] < y0+52); gog = np.zeros((N, N), bool)
            if blue.sum() > 25:
                q = np.where(blue.any(1))[0]; gog[q.min()-2:q.max()+3] = True; gog &= dil(full) & op & ((lum < 100) | (t[..., 2] > t[..., 0])); gog = biggest(gog)
        else:
            full = h; gog = None
            if side and not up: full = dil(full, np.ones((3, 3)), iterations=9); full = nd.binary_erosion(full, np.ones((3, 3)), iterations=9) | h   # with the ear
        ref = np.median(t[h][:, :3], 0); ys, xs = np.where(full); chin = ys.max()+1; cx = (xs.min()+xs.max())/2; yy, xx = np.mgrid[:N, :N]
        shell = dil(nd.binary_fill_holes(full), np.ones((3, 3)), iterations=2)
        ear = loose(t, ref, lum) & ~shell & (yy > y0+20) & (yy < chin-5) & (np.abs(xx-cx) < 32)
        if up: ear &= yy < chin-24   # (raised arms cover them)
        lb, k = nd.label(ear); ear = np.isin(lb, [v for v in range(1, k+1) if (lb == v).sum() < 75 and (dil(lb == v, iterations=3) & shell).any()])
        gone = full | nd.binary_fill_holes(full) | ear; rest = op & ~gone if gog is None else op & ~gone & ~dil(gog)
        fill = rest & (lum > 70); edge = (dil(gone, np.ones((3, 3)), iterations=4)) & (yy < chin) & ~dil(fill & ~dil(gone, iterations=1), np.ones((3, 3)), iterations=2); rest &= ~edge
        if side: rest &= ~((yy < chin-3) & (xx < cx-13))   # nothing stands before the face
        lb, k = nd.label(rest, np.ones((3, 3))); rest &= np.isin(lb, 1+np.where(nd.sum(rest, lb, range(1, k+1)) >= 30)[0])   # crumbs of the old outline
        sk = skin_of(n, t, i, rest, ref, lum, cx, chin, y0, up)
        old, oskin, ox = HEADS[row]; y2 = np.where(op.any(1))[0][-1]+1; sx = 79/(y2-y0); b = t.copy(); b[~rest] = 0
        b[sk, :3] *= OLD_SKIN/ref   # the same peach as the head
        x1 = ox + (SIDE if side else 0); put = lambda a: fit(a, sx, cx, x1, y0, chin, y2)
        rgba = b.copy(); rgba[..., :3] *= rgba[..., 3:]/255; rgba = put(rgba); rgba[..., :3] /= np.maximum(rgba[..., 3:]/255, .02); rgba = rgba.clip(0, 255)
        front = np.zeros((H, W), bool)
        if up or n in FRONT:
            f = rest & (yy < chin+(8 if side and up else 0)) & (up | (yy > chin-8) & ~sk)
            if up and n not in FRONT:   # only the arms: wings, packs and hoods stay behind the head
                a = rest & (yy < chin-2) & (np.abs(xx-cx) > 18) if not side else rest & (np.abs(xx-cx) < 14)
                lb, k = nd.label(a); f &= np.isin(lb, [v for v in range(1, k+1) if (sk & (lb == v)).any()] or [-1])
            front = put(f*255.) > 110
        fr = rgba.copy(); fr[~front] = 0; o = over(over(rgba, old), fr); gap = nd.binary_fill_holes(o[..., 3] > 100) & (o[..., 3] < 200) & (np.abs(np.mgrid[:H, :W][0]-CHIN) < 5); o[gap] = (42, 28, 30, 255)
        s = put(sk*255.); s = np.where(front, s, np.maximum(oskin, np.where(old[..., 3] > 100, 0, s)))
        lit = (o[..., 0]-o[..., 1] > 15) & (o[..., 0] > 185) & (o[..., 3] > 100) & dil(front) & dil(~front) & dil(s > 200, np.ones((3, 3))); s[lit] = 255   # the seam between a raised arm and the head
        if gog is not None and not back:   # (arms up: the same ones as with the arms down)
            if up: gog, t = worn[row-8]
            else: worn[row] = gog, t
            if side: gog = gog & (xx < np.where(gog.any(0))[0][0]+15)   # the lens; the strap is drawn below
            q = t.copy(); q[~gog] = 0; g = Image.fromarray(q.astype(np.uint8)); g = g.crop(g.getbbox()); wide = 13 if side else 50; y0g = 49-(row % 8 == 1)
            g = g.resize((wide, 9), Image.Resampling.LANCZOS); G = Image.new('RGBA', (W, H)); xg = round(ox-22) if side else round(ox-wide/2)
            if side:
                for dy, c in ((3, (26, 22, 34, 255)), (4, (44, 116, 178, 255)), (5, (26, 22, 34, 255))): G.paste(c, (xg+wide-2, y0g+dy, round(ox+23), y0g+dy+1))
            G.alpha_composite(g, (xg, y0g)); G = np.asarray(G).astype(float)
            if up: G[front] = 0
            o = over(o, G); gm = G[..., 3] > 100; front = front | gm; s[gm] = 0
        y = slice(row*H, row*H+H); base[y] = o; skin[y] = np.minimum(s, o[..., 3]); hide[y] = front*255; allow[y] = ~front
        cloth = (o[..., 3] > 40) & (s < 90) & (front | (old[..., 3] < 40)); dye[y] = cloth*255
    for pf in ('', 'f'):
        a = np.zeros((16*H, W*8, 4), np.uint8); a[:, :W] = base.round().clip(0, 255); a[a[..., 3] < 8] = 0
        for col, m in ((4, dye), (5, hide), (6, skin), (7, allow*255)): a[:, col*W:col*W+W] = np.dstack([np.where(m > 0, 255, 0)]*3+[m]).astype(np.uint8)
        a[:, 3*W:4*W] = HAIR[pf]*allow[..., None]
        im = Image.fromarray(a); name = f'{pf}island{n:03}.webp'
        im.save(ROOT/name, lossless=True, method=4); im.crop((0, 0, W*8, H)).save(ROOT/'s'/name, lossless=True, method=6)
    return n


def own_hair(pf):   # the sheet's own hair (column 3) = the plain style, placed by the face box as public/pchar.js does
    j, h = json.load(open(ROOT/'index.json')), json.load(open(ROOT/'hairs.json')); st = j['hs'][pf+'ssummer']; A = np.asarray(Image.open(ROOT/'hairs.webp').convert('RGBA')); out = []
    for row in range(16):
        r = row-3 if row % 8 in (3, 4) else row; a, b = j['fp'][pf+'ssummer'][r], h['fp'][st][r]; out.append(np.roll(cell(A, row, h['styles'].index(st)), (round(a[1]-b[1]), round(a[0]-b[0])), (0, 1)))
    return np.concatenate(out).astype(np.uint8)


HEADS = old_heads(); HAIR = {p: own_hair(p) for p in ('', 'f')}; OLD_SKIN = np.median(HEADS[0][0][HEADS[0][1] > 200][:, :3], 0); SIDE = 0

if __name__ == '__main__':
    with Pool(4) as p:
        for n in p.imap_unordered(pack, [int(v) for v in sys.argv[1:]] or range(1, 121)): print(n, end=' ', flush=True)
    print('ok')
