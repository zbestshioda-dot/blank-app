"""Cut the 4 pet sprite sheets (tools/sheets/pets_a..d.jpg) into public/assets/pets.webp + pets.json.
Each pet = 12 frames (down x4, up x4, side x4; side always facing RIGHT), 64x64 cells, feet anchored bottom-centre."""
import sys, json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SH = os.path.join(ROOT, 'tools', 'sheets')
C = 64
L, R = 'L', 'R'
# id, sheet, row, down, up, side, side facing (str or list), size scale for the game
PETS = [
 ('shiba','a',0,[0,1,2],[3,4,5,6],[7,8,9,10],L,1.0),
 ('golden','a',1,[0,1,2],[3,4,5,6],[7,8,9,10],L,1.0),
 ('corgi','a',2,[0,1,2],[3,4,5,6],[7,8,9,10],L,.95),
 ('pug','a',3,[0,1,2,3],[4,5,6],[7,8,9,10],L,.9),
 ('husky','a',4,[0,1,2,3],[4,5,6],[7,8,9,10],L,1.05),
 ('tabby','a',5,[0,1,2,3],[4,5,6],[7,8,9,10],L,.9),
 ('blackcat','a',6,[0,1,2,3],[4,5,6],None,L,.9),
 ('whitecat','a',7,[0,1,2,3],[4,5,6],None,L,.9),
 ('siamese','b',0,[0,1,2],[3,4,5,6],[7,8,9,10],R,.9),
 ('calico','b',1,[0,1,2],[3,4,5,6],[7,8,9,10],R,.9),
 ('britcat','b',2,[0,1,2,3],[4,5,6],[7,8,9,10],R,.9),
 ('oddeye','b',3,[0,1,2,3],[4,5,6],[7,8,9,10],R,.9),
 ('dalmatian','b',4,[0,1,2],[3,4,5,6],[7,8,9,10],R,1.0),
 ('poodle','b',5,[0,1,2,3],[4,5,6],[7,8,9,10],R,.95),
 ('pom','b',6,[0,1,2],[3,4,5,6],[7,8,9,10],R,.8),
 ('chihuahua','b',7,[0,1,2,3],[4,5,6],[7,8,9,10],R,.8),
 ('rabbit','c',0,[0,1,2],[3],[7,8,9,10],R,.85),
 ('lop','c',1,[0,1,2],[3,4,5,6],[7,8,9,10],L,.85),
 ('hamster','c',2,[0,1,2],[3,4,5,6],[7,8,9,10],L,.65),
 ('guinea','c',3,[0,1,2],[3,4,5,6],[7,8,9,10],L,.65),
 ('hedgehog','c',4,[0,1,2,3],None,None,L,.7),
 ('squirrel','c',4,None,[4,5,6],[7,8,9,10],L,.8),
 ('duck','c',5,[0,1,2,3],[4,5,6],[7,8,9,10],R,.75),
 ('chick','c',6,[0,1,2,3],[4,5,6],[7,8,9,10],R,.6),
 ('redpanda','d',0,[0,1],[3,4,5],[6,7,8],R,1.0),
 ('panda','d',1,[0,1,2],[3,4,5],[6,7,8],R,1.05),
 ('fox','d',2,[0,1,2],[3,4,5],[6,7,8],R,1.0),
 ('penguin','d',3,[0,1,2],[3,4,5],[6,7,8],R,.85),
 ('turtle','d',4,[0,1,2],[3,4,5],[6,7],L,.8),
 ('capybara','d',5,[0,1,2],[3,4,5],[6,7,8],L,1.05),
 ('dragon','d',6,[0,1,2],[3,4,5],[6,7],[L,R],1.0),
 ('unicorn','d',7,[0,1],[3,4,5],[6,7],L,1.1),   # its side frames are drawn facing left (was R: the unicorns walked backwards)
]
# 💎 aura pets: tools/sheets/pets_e.jpg / pets_f.jpg have the same layout as pets_d.jpg
for k, ids in (('e', ['starpanda', 'moonpanda', 'crystalfox', 'holopeng', 'runeturtle', 'goldcapy', 'skydragon', 'starunicorn']),
               ('f', ['nebulapanda', 'galaxypanda', 'featherfox', 'opalpeng', 'jadeturtle', 'gemcapy', 'icedragon', 'rainbowunicorn'])):
    for r, pid in enumerate(ids):
        b = PETS[24 + r]; PETS.append((pid, k) + b[2:])
# 🎄 limited pets drawn one direction per row (row 0 down, row 1 side, row 3 up): the row is a (down, up, side) tuple
PETS.append(('reindeer', 'g', (0, 3, 1), [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3], [R, R, L, R], .95))
# 👽 space pets (admin-only for now): same one-direction-per-row layout; the jellyfish sheet has 6 columns (side 0 and 3 face left)
PETS += [('alienblob', 'h', (0, 3, 1), [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3], R, .7),
         ('spacecat', 'i', (0, 3, 1), [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3], R, .85),
         ('robodog', 'j', (0, 3, 1), [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3], R, .9),
         ('moonjelly', 'k', (0, 3, 1), [0, 1, 2, 3], [0, 1, 2, 3], [1, 2, 4, 5], R, .8)]
# 🐾 2026-12 sheets l..r (8 pets per sheet, 1 row each: 4 front, 4 back, 4 side). face 'A' = flip every side frame to match the first one,
# whose facing is the given L/R. Sheet columns differ on a few rows (extra front frame, merged side frames): given per pet.
D, U, S = [0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]
NEW = {'l': ['doberman', 'samoyed', 'frenchie', 'beagle', 'bangkaew', 'mainecoon', 'sphynx', 'scotfold'],
       'm': ['korat', 'khaomanee', 'babyele', 'buffalo', 'piglet', 'goat', 'lamb', 'rooster'],
       'n': ['koala', 'sloth', 'raccoon', 'otter', 'tigercub', 'lioncub', 'fawn', 'tanuki'],
       'o': ['parrot', 'snowowl', 'flamingo', 'seal', 'axolotl', 'frog', 'croc', 'chameleon'],
       'p': ['phoenix', 'griffin', 'kitsune', 'slime', 'cloudsheep', 'ghostcat', 'mushpup', 'kirin'],
       'q': ['pumpcat', 'snowpup', 'waterele', 'kratong', 'sakurabun', 'luckycat', 'candycorn', 'liondance'],
       'r': ['mechacat', 'cyberfox', 'ufo', 'golem', 'lavasala', 'thunderwolf', 'diamondham', 'shadowcat'],
       's': ['catbun', 'woolgi', 'bunturtle', 'capyduck'], 't': ['pengcat', 'pandafox', 'buffacorn', 'roodragon'],
       'u': ['hedgeshib', 'quackfrog', 'chickcroc', 'slothtle'], 'v': ['parrotpig', 'ottersquir', 'reddeer', 'owlcat'],
       'w': ['sealphant', 'paintdal', 'tigerkaew', 'cloudlion'], 'x': ['dragoncat', 'pomcorn', 'liger', 'tanukoala'], 'y': ['luckygoat']}   # 🥚 s..x = the mixes that only come from breeding (4 per sheet, magenta background)
ODD = {('m', 5): (D, [5, 6, 7, 8], [9, 10, 11, 12]), ('m', 6): (D, [5, 6, 7, 8], [9, 10, 11, 12]), ('m', 7): (D, [5, 6, 7, 8], [9, 10, 11, 12]),
       ('o', 6): (D, U, [8, 9]), ('q', 2): (D, U, [9, 10]), **{('q', r): (D, [4, 5, 6], [8, 9, 10, 11]) for r in (4, 5, 6, 7)}}
FACE_L = {'shadowcat', 'doberman', 'samoyed', 'frenchie', 'beagle', 'bangkaew', 'scotfold', 'buffalo', 'piglet', 'lamb', 'koala'}   # pets whose first side frame faces left
SZ = dict(doberman=1, samoyed=1, frenchie=.85, beagle=.9, bangkaew=1, mainecoon=.95, scotfold=.85, babyele=1.1, buffalo=1.1, piglet=.8, goat=.95, lamb=.95,
          rooster=.85, sloth=.95, otter=.85, tigercub=1, lioncub=1, fawn=1, parrot=.75, snowowl=.8, flamingo=1, seal=.85, axolotl=.8, frog=.7, croc=1,
          chameleon=.75, phoenix=1, griffin=1.05, kitsune=1, slime=.75, cloudsheep=.95, ghostcat=.85, mushpup=.85, kirin=1.05, waterele=1.1, sakurabun=.85,
          candycorn=1.05, catbun=.95, woolgi=.95, luckygoat=1, bunturtle=.85, capyduck=.95, pengcat=.85, pandafox=1, buffacorn=1.1, roodragon=.95, hedgeshib=.95, quackfrog=.8, chickcroc=.85, slothtle=.95, parrotpig=.85, ottersquir=.9, reddeer=1, owlcat=.95,
          sealphant=1.05, paintdal=1, tigerkaew=1, cloudlion=1.05, dragoncat=.95, pomcorn=.95, liger=1.05, tanukoala=.95, liondance=1.1, cyberfox=1, ufo=.95, golem=.95, lavasala=.95, thunderwolf=1.05, diamondham=.75, shadowcat=1)
for k, ids in NEW.items():
    for r, pid in enumerate(ids):
        d, u, sd = ODD.get((k, r), (D, U, S))
        PETS.append((pid, k, r, d, u, sd, ('A', L if pid in FACE_L else R), SZ.get(pid, .9)))
def load(path, beige=False):
    im = Image.open(path).convert('RGB'); a = np.asarray(im).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    if beige:  # 2026-12 sheets l..r: plain beige background
        bgc = np.median(np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3)]), 0)
        bg = np.abs(a - bgc).sum(2) <= 45
        lab, _ = ndi.label(bg); bg = np.isin(lab, np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) & bg   # only beige reached from the edge (keeps cream fur)
    else:
        bg = (r > 90) & (b > 90) & (g < 0.62 * np.minimum(r, b)) & (abs(r - b) < 70)
    fg = ndi.binary_opening(~bg, structure=np.ones((5, 5)))
    return im, bg, fg
def bands(fg):
    prof = fg.sum(1) > 0; out = []; s = None
    for y, v in enumerate(prof):
        if v and s is None: s = y
        if not v and s is not None:
            if y - s > 20: out.append((s, y))
            s = None
    if s is not None: out.append((s, len(prof)))
    return out
def colboxes(sub):
    col = ndi.binary_dilation(sub.sum(0) > 0, structure=np.ones(7))
    lab, n = ndi.label(col); out = []
    for i in range(1, n + 1):
        xs = np.where(lab == i)[0]
        if xs.max() - xs.min() >= 25: out.append((xs.min(), xs.max() + 1))
    return out
sheets = {}
for k in 'abcdefghijklmnopqrstuvwxy':
    im, bg, fg = load(os.path.join(SH, f'pets_{k}.jpg'), 'l' <= k <= 'r')
    bs = bands(fg)
    sheets[k] = (im, bg, fg, bs)
def cutgrid(k, row, ci):   # sheets s.. : 12 even columns, frames so close that their gaps are no guide: every blob belongs to the column its middle is in
    im, bg, fg, bs = sheets[k]; y0, y1 = bs[row]; W = im.width
    if (k, row) not in blobs:
        m = fg[y0:y1] & ~ndi.binary_dilation(bg[y0:y1], iterations=1); lab, n = ndi.label(m)
        blobs[k, row] = lab, [(i, (o[1].start + o[1].stop) / 2, (lab[o] == i).sum()) for i, o in enumerate(ndi.find_objects(lab), 1)]
    lab, L = blobs[k, row]; col = [(i, a) for i, x, a in L if int((x / W - .0185) * 12.47) == ci]; big = max(a for _, a in col); assert big > 4000, (k, row, ci, big)
    m = np.isin(lab, [i for i, a in col if a > .004 * big]); ys, xs = np.where(m); bx = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); assert bx[2] - bx[0] < W / 11, (k, row, ci, 'two frames in one')
    rgb = np.asarray(im)[y0:y1].copy()
    if k == 'w' and row > 1 and 4 <= ci < 8:   # a small x drawn under the tail: painted over with the fur around it
        X0, X1 = bx[0] + (bx[2] - bx[0]) // 3, bx[0] + (bx[2] - bx[0]) * 2 // 3; Y0, Y1 = bx[1] + int((bx[3] - bx[1]) * .6), bx[1] + int((bx[3] - bx[1]) * .8); q = rgb[Y0:Y1, X0:X1]
        lb, n = ndi.label(q.sum(2) < 420, np.ones((3, 3)))
        for i, o in enumerate(ndi.find_objects(lb), 1):
            if o[0].start > 0 and o[1].start > 0 and o[0].stop < q.shape[0] and o[1].stop < q.shape[1] and max(o[0].stop - o[0].start, o[1].stop - o[1].start) < 16:
                a, b = max(0, o[0].start - 4), max(0, o[1].start - 4); w = q[a:o[0].stop + 4, b:o[1].stop + 4]; w[:] = np.median(w[(w.sum(2) > 560)], 0); print('x gone', k, row, ci, o)
    return Image.fromarray(np.dstack([rgb, (m * 255).astype(np.uint8)])).crop(bx)
blobs = {}
def cut(k, row, ci):
    if k >= 's': return cutgrid(k, row, ci)
    im, bg, fg, bs = sheets[k]
    y0, y1 = bs[row]; sub = fg[y0:y1]
    bx = colboxes(sub); x0, x1 = bx[ci]
    m = fg[y0:y1, x0:x1] & ~ndi.binary_dilation(bg[y0:y1, x0:x1], iterations=1)
    lab, n = ndi.label(m)
    if n > 1:  # keep big blobs only (drop grid-line crumbs)
        sz = ndi.sum(m, lab, range(1, n + 1)); keep = [i + 1 for i, s in enumerate(sz) if s > 0.04 * sz.max()]
        if k >= 'l':  # drop painted ground shadows: flat blobs under the body
            for i in list(keep):
                ys, xs = np.where(lab == i)
                if ys.max() - ys.min() < .3 * (xs.max() - xs.min()) and ys.min() > .7 * m.shape[0]: keep.remove(i)
        m = np.isin(lab, keep)
    rgb = np.asarray(im.crop((x0, y0, x1, y1)))
    rgba = np.dstack([rgb, (m * 255).astype(np.uint8)])
    ys, xs = np.where(m)
    return Image.fromarray(rgba).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
def mism(a, b):
    a, b = (np.asarray(x.resize((48, 48)).convert('RGBA')).astype(int) for x in (a, b))
    return np.abs(a - b).sum()
atlas = Image.new('RGBA', (12 * C, len(PETS) * C), (0, 0, 0, 0)); meta = {}
for pi, (pid, k, row, down, up, side, face, sz) in enumerate(PETS):
    rd, ru, row = row if isinstance(row, tuple) else (row, row, row)
    d = [(cut(k, rd, c), None) for c in down] if down else None
    u = [cut(k, ru, c) for c in up] if up else None
    s = None
    if side:
        s = []
        if isinstance(face, tuple):   # auto: match every frame to the first one's facing
            for c in side:
                t = cut(k, row, c)
                if s: t = min((t, t.transpose(Image.FLIP_LEFT_RIGHT)), key=lambda x: mism(s[0], x))
                s.append(t)
            if face[1] == L: s = [t.transpose(Image.FLIP_LEFT_RIGHT) for t in s]
        else:
            fl = face if isinstance(face, list) else [face] * len(side)
            for c, f in zip(side, fl):
                t = cut(k, row, c)
                if f == L: t = t.transpose(Image.FLIP_LEFT_RIGHT)
                s.append(t)
    dd = [x[0] for x in d] if d else None
    # fallbacks: missing views reuse another one
    if dd is None: dd = s
    if u is None: u = dd
    if s is None: s = dd
    sets = [dd, u, s]
    allf = [f for g in sets for f in g]
    scale = min((C - 4) / max(f.height for f in allf), (C - 4) / max(f.width for f in allf))
    for gi, g in enumerate(sets):
        for fi in range(4):
            f = g[fi % len(g)]
            w, h = max(1, round(f.width * scale)), max(1, round(f.height * scale))
            f = f.resize((w, h), Image.LANCZOS)
            ox = (gi * 4 + fi) * C + (C - w) // 2; oy = pi * C + (C - 2 - h)
            atlas.alpha_composite(f, (ox, oy))
    meta[pid] = {'row': pi, 'sz': sz, 'n': [len(dd), len(u), len(s)]}
atlas.save(os.path.join(ROOT, 'public/assets/pets.webp'), 'WEBP', quality=80, alpha_quality=100, method=6)   # lossy (q80: alpha below 100 smears the clear parts): 109 pets lossless was 5.5 MB
json.dump({'cell': C, 'pets': meta}, open(os.path.join(ROOT, 'public/assets/pets.json'), 'w'), separators=(',', ':'))
print(len(PETS), 'pets', atlas.size, os.path.getsize(os.path.join(ROOT, 'public/assets/pets.webp')))
# contact sheet for checking
cs = Image.new('RGBA', atlas.size, (90, 150, 90, 255)); cs.alpha_composite(atlas)
cs.save(os.environ.get('PETS_CONTACT', '/tmp/pets_contact.png'))
