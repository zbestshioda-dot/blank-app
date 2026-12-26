#!/usr/bin/env python3
"""Cuts the 4x4 magenta sheets of origins/art/src/ into game sheets: every frame 200x200, feet on y=188.
Run: python3 origins/tools/cut.py [cat rat fx items swords field props build crops]  -> origins/public/art/<who>.webp (rows = animations) + <who>.json
A new character = one entry in WHO: sheet -> 4 rows of (name, order to play, ms a frame, options).
Options: air = frames off the ground (keep their height), base = foot line when a tail or bowl hangs lower,
lock = slide the frames so the head stays put (index of the frame to follow), once = plays once,
hand = where the weapon goes, per frame (x, y on the sheet seen 1932 wide, angle: 0 right, 90 down) or None = no weapon."""
import json, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy import ndimage as nd
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art'); IN = 500

def bowl(F):      # the empty bowl stays while the cat chews and licks
    b = F[1].copy(); m = np.zeros((IN, IN), bool); Y, X = np.mgrid[:IN, :IN]; m |= (Y > 414) & (X > 290) & (X < 462); m |= ((X-377)/74)**2+((Y-414)/15)**2 < 1; b[~m] = 0
    for i in (2, 3):
        s = b[..., 3] > 0; F[i][s] = b[s]
def face(F):      # row "tail": frame 2 had half-shut eyes, take the open ones of frame 1
    y, x = slice(170, 262), slice(200, 432); g = lambda f: f[..., :3].astype(int).sum(2)*(f[..., 3] > 0)
    best = min(((np.abs(g(F[1])[90:170, 200:420]-np.roll(g(F[0]), (dy, dx), (0, 1))[90:170, 200:420]).sum(), dy, dx) for dy in range(-6, 7) for dx in range(-14, 15)))
    r = np.roll(F[0], best[1:], (0, 1)); F[1][y, x] = r[y, x]
def lines(F):     # motion lines beside the paw
    F[1][220:300, 426:, 3] = 0
def scratch(F):   # white scribble on the sleeping belly
    f = F[3]; z = f[262:345, 60:174]; w = nd.binary_dilation(z[..., 2] > 105, iterations=6); z[w, :3] = np.median(z[~w][:, :3], 0)

WHO = {'cat': dict(src='cat_{}_ส้ม.jpg', sheets={
 '1_idle': [('blink', [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3], 110, dict(base=472)), ('tail', [2, 0, 3, 1, 3, 0], 170, dict(base=472, fix=face, lock=0)),
            ('stand', [0, 1, 3, 1], 260, dict(lock=0)), ('bored', [0, 1, 1, 0, 2, 2, 3, 3], 420, dict(once=1))],
 '2_move': [('walk', [1, 2, 0, 3], 130, dict(lock=1)), ('run', [0, 1, 2, 3], 85, dict(air=[2], lock=1)), ('jump', [0, 1, 2, 3], 140, dict(air=[1, 2], once=1)), ('sneak', [0, 1, 2, 3], 240, {})],
 '3_fight': [('angry', [0, 1, 1, 2, 3], 170, {}), ('pounce', [0, 0, 1, 2, 3, 3], 95, dict(air=[1, 2], once=1)), ('claw', [0, 1, 2, 3], 85, {}), ('hurt', [0, 1, 2, 2, 2, 3], 190, dict(once=1))],
 '4_life': [('eat', [0, 1, 2, 2, 3], 420, dict(base=468, fix=bowl)), ('wash', [0, 1, 0, 1, 2, 3], 330, dict(fix=lines)), ('sleep', [0, 1, 2, 1], 620, dict(fix=scratch)), ('love', [0, 1, 2, 1, 2, 3], 420, {})],
 '5_mood': [('carry', [1, 2, 3, 0], 130, dict(lock=1)), ('sulk', [0, 1, 2, 1, 2, 3], 420, {}), ('hungry', [0, 1, 2, 3], 520, dict(base=462)), ('ball', [0, 1, 2, 3], 330, {})]})}
WHO['dog'] = dict(src='dog_{}.jpg', sheets={
 '1_idle': [('blink', [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3], 110, dict(lock=0)), ('tail', [0, 1, 2, 1], 130, dict(lock=0)), ('stand', [0, 1, 2, 1], 260, dict(lock=0)), ('bored', [0, 0, 1, 1, 2, 2, 3, 3], 380, dict(once=1))],
 '2_move': [('walk', [0, 3, 2, 1], 120, dict(lock=1)), ('run', [0, 1, 2, 3], 85, dict(air=[2], lock=1)), ('jump', [0, 1, 2, 3], 140, dict(air=[2], once=1)), ('sniff', [0, 1, 0, 1, 2, 3], 240, {})],
 '3_fight': [('angry', [0, 1], 260, {}), ('pounce', [0, 0, 1, 2, 3, 3], 95, dict(air=[1, 2], once=1)), ('hold', [0, 2, 0, 1], 130, {}), ('hurt', [0, 1, 2, 2, 2, 3], 190, dict(once=1))],
 '4_care': [('eat', [0, 1, 2, 2, 3], 420, dict(base=456)), ('wash', [0, 1, 2, 1, 2, 3], 200, dict(base=470)), ('sleep', [0, 1, 2, 1], 620, {}), ('love', [0, 1, 2, 1, 2, 3], 420, {})],
 '5_mood': [('carry', [1, 0, 3, 2], 120, dict(lock=1)), ('sulk', [0, 1, 2, 1, 2, 3], 420, {}), ('hungry', [0, 1, 2, 3], 520, {}), ('ball', [0, 1, 2, 3], 330, {})]},
    more=dict(bark=('angry', [2, 2, 3], 130, 1), free=('hold', [3], 260, 1)))
# the first days at home: both the same four rows
BABY = {'6_baby': [('stand', [0, 0, 0, 0, 0, 0, 0, 1, 2, 3], 130, dict(lock=0)), ('walk', [0, 1, 2, 1], 170, {}), ('eat', [0, 1, 2, 1, 2, 3], 420, dict(base=470)), ('sleep', [0, 1, 2, 1, 0, 1, 2, 3], 620, {})]}
MORE = dict(oops=('walk', [3], 900, 1))
WHO['kitten'] = dict(src='cat_{}_ส้ม.jpg', sheets=BABY, more=MORE); WHO['pup'] = dict(src='dog_{}.jpg', sheets=BABY, more=MORE)
H = lambda *a: dict(hand=a)
WHO['hero'] = dict(src='hero_{}_ชาย.jpg', out=250, sheets={
 '1_idle': [('stand', [1, 2, 3, 2], 260, dict(lock=1, **H((177, 345, 150), (665, 345, 150), (1128, 328, 150), (1624, 345, 150)))),
            ('blink', [0]*14+[1, 2, 3], 90, H((177, 828, 150), (660, 828, 150), (1143, 828, 150), (1624, 828, 150))),
            ('walk', [0, 1, 2, 3], 140, dict(lock=0, **H((142, 1293, 155), (633, 1302, 150), (1103, 1293, 155), (1597, 1302, 150)))),
            ('bored', [0, 0, 1, 1, 2, 2, 3], 420, dict(once=1, **H((175, 1793, 150), (658, 1793, 150), (1122, 1783, 150), (1625, 1790, 150))))],
 '2_run': [('run', [0, 1, 2, 3], 80, dict(lock=0, **H((125, 295, 165), (610, 310, 160), (1092, 295, 165), (1577, 277, 170)))),
           ('run2', [0, 1, 2, 3], 80, dict(lock=0, **H((125, 778, 165), (610, 793, 160), (1092, 778, 165), (1577, 760, 170)))),
           ('roll', [0, 1, 2, 3], 85, dict(once=1, **H((350, 1330, 10), None, None, (1585, 1310, 160)))),
           ('brake', [0, 1, 2, 3], 90, dict(once=1, **H((95, 1765, 165), (600, 1875, 175), (1085, 1785, 160), (1585, 1780, 150))))],
 '3_combo': [('hit1', [0, 1, 2, 3], 80, dict(once=1, **H((110, 150, -125), (855, 330, 15), (1350, 345, 42), (1640, 295, -12)))),
             ('hit2', [0, 1, 2, 3], 80, dict(once=1, **H((130, 780, 160), (865, 650, -30), (1360, 625, -75), (1640, 780, -12)))),
             ('hit3', [0, 1, 2, 3], 105, dict(once=1, air=[0, 1], **H((150, 1040, -130), (665, 1020, -110), (1245, 1350, 22), (1640, 1350, 15)))),
             ('guard', [0, 1], 280, H((200, 1735, -14), (680, 1755, -10), (1305, 1650, -95), (1860, 1680, -5)))],
 '4_skill': [('spin', [0, 1, 2, 1, 2, 3], 65, dict(once=1, **H((150, 295, 170), (895, 235, 0), (1345, 210, -4), (1860, 225, 0)))),
             ('lunge', [0, 1, 2, 2, 3], 80, dict(once=1, **H((150, 785, -8), (905, 755, 0), (1395, 755, 0), (1600, 795, 20)))),
             ('charge', [0, 1, 2, 1, 2, 3], 110, dict(once=1, **H((200, 1250, -118), (680, 1255, -116), (1150, 1255, -112), (1585, 1230, -104)))),
             ('win', [0, 1, 1, 2, 3, 3, 3], 170, dict(once=1, **H((360, 1675, -60), (845, 1540, -80), (1110, 1785, 150), (1640, 1750, 140))))],
 '5_hurt': [('hurt', [0, 1, 3], 90, dict(once=1, **H((215, 300, 130), (645, 345, 140), (1095, 340, 150), (1597, 330, 150)))),
            ('knock', [0, 1, 2, 3, 3], 130, dict(once=1, air=[1, 2], **H((240, 800, 120), (610, 800, 150), (1075, 855, 150), (1675, 915, 175)))),
            ('getup', [0, 1, 2, 3], 150, dict(once=1, **H((240, 1400, 175), (585, 1385, 175), (1190, 1410, 10), (1620, 1300, 150)))),
            ('down', [0, 1, 2, 2, 3, 2, 3], 260, dict(once=1, **H((228, 1870, 10), (770, 1880, 10), (1225, 1885, 8), (1700, 1885, 8))))],
 '6_eat': [('pick', [0, 1, 2, 3], 130, dict(once=1)), ('eat', [0, 1, 2, 1, 2, 3], 220, dict(once=1)), ('drink', [0, 1, 2, 2, 3], 170, dict(once=1)), ('cook', [0, 1, 0, 1, 2, 3], 230, {})],
 '7_work': [('dig', [0, 1, 2, 3], 130, {}), ('sow', [0, 1, 2, 3], 200, dict(once=1)), ('water', [0, 1, 2, 2, 3], 220, dict(once=1)), ('hammer', [0, 1, 2, 0, 1, 2, 3], 120, {})],
 '8_life': [('sit', [0, 0, 0, 0, 0, 1, 0, 0, 2, 2, 0, 3, 3], 300, {}), ('sleep', [0, 1, 2, 3], 700, {}), ('talk', [0, 1, 0, 1, 2, 2, 3], 230, {}), ('pet', [0, 1, 2, 3, 2, 3], 280, {})]})

# the heroine: the same rows as the hero, her own fists (and her run skips the deep crouch)
GIRL = dict(stand=((177, 328, 150), (655, 325, 150), (1125, 312, 150), (1625, 328, 150)), blink=((177, 810, 150), (660, 810, 150), (1143, 810, 150), (1625, 810, 150)),
    walk=((153, 1285, 155), (657, 1295, 150), (1110, 1282, 155), (1622, 1295, 150)), bored=((183, 1782, 150), None, (1150, 1782, 150), (1625, 1778, 150)),
    run=((128, 293, 165), None, (1097, 300, 165), (1577, 275, 170)), run2=((128, 770, 165), None, (1097, 780, 165), (1577, 752, 170)),
    roll=((383, 1285, 10), None, None, (1668, 1395, 8)), brake=((88, 1762, 160), (577, 1740, 165), (1145, 1730, -12), (1650, 1710, -12)),
    hit1=((124, 130, -125), (830, 322, 15), (1333, 340, 30), (1645, 282, -12)), hit2=((152, 780, 160), (850, 648, -30), (1362, 625, -75), (1640, 770, -12)),
    hit3=((225, 1012, -125), (690, 1025, -110), (1230, 1362, 22), (1690, 1378, 10)), guard=((205, 1745, -14), (690, 1750, -10), (1275, 1615, -95), (1835, 1660, -5)),
    spin=((137, 298, 170), (860, 278, 10), (1342, 200, -4), (1862, 217, 0)), lunge=((138, 795, -8), (828, 748, 0), (1400, 735, 0), (1637, 775, 15)),
    charge=((270, 1250, -118), (700, 1247, -116), (1105, 1245, -112), (1640, 1245, -104)), win=((352, 1745, -40), (848, 1530, -80), (1102, 1778, 150), (1640, 1745, 140)),
    hurt=((210, 282, 130), (690, 300, 140), (1097, 305, 150), (1622, 325, 150)), knock=((250, 778, 120), (600, 800, 150), (1168, 855, 150), (1665, 912, 175)),
    getup=((235, 1400, 175), (605, 1392, 175), (1160, 1350, 150), (1622, 1292, 150)), down=((228, 1850, 10), (800, 1855, 10), (1222, 1885, 8), (1712, 1885, 8)))
WHO['girl'] = dict(WHO['hero'], src='hero_{}_หญิง.jpg', sheets={k: [(n, [0, 3, 2, 3] if n in ('run', 'run2') else q, ms, dict(o, **H(*GIRL[n])) if n in GIRL else o) for n, q, ms, o in R] for k, R in WHO['hero']['sheets'].items()})
# monsters: one sheet each; `more` = extra animations that play frames of a row already cut
def mon(f, walk, air=()): return dict(src=f, out=250, white=1, sheets={'': [('idle', [0]*9+[1, 2]+[0]*5+[3, 3], 110, {}), ('walk', *walk), ('fight', [0, 1, 2, 3], 120, {}), ('fall', [0, 1, 2, 3], 120, dict(air=list(air)))]},
    more=dict(warn=('fight', [0, 0, 1], 110, 0), hit=('fight', [2, 2, 3], 90, 1), hurt=('fall', [0], 100, 1), dizzy=('fall', [2], 100, 0), dead=('fall', [1, 1, 3], 120, 1)))
WHO['rat'] = mon('mon_rat.jpg', ([0, 1, 2, 3], 130, {}), [1])
WHO['crab'] = mon('mon_crab.jpg', ([0, 1, 2, 3], 120, {}), [1])
WHO['crow'] = mon('mon_scarecrow.jpg', ([0, 1, 2, 3], 120, dict(air=[2])))
WHO['king'] = dict(src='boss_{}.jpg', out=400, white=1, sheets={
 '1': [('idle', [0]*8+[1, 0, 0, 0, 3, 3], 130, {}), ('snack', [0, 1, 2, 3, 3], 260, {}), ('walk', [0, 1, 2, 3], 170, {}), ('joke', [0, 1, 2, 3], 170, {})],
 '2': [('slam', [0, 1, 2, 3], 200, dict(air=[1, 2])), ('swing', [0, 1, 2, 3], 200, {}), ('charge', [0, 1, 2, 3], 200, {}), ('call', [0, 1, 1, 2, 2, 3], 210, dict(once=1))],
 '3_end': [('hurt', [1, 2], 110, dict(once=1)), ('rage', [0, 0, 1, 0, 1, 3, 3], 190, dict(once=1)), ('dizzy', [0, 1, 2, 1], 170, {}), ('sorry', [0, 1], 200, {})]},
    more=dict(rise=('dizzy', [3], 200, 0), cry=('sorry', [1, 0], 260, 0), beg=('sorry', [3], 200, 0), laugh=('joke', [0, 1, 2, 1, 2, 1], 150, 0), puzzled=('joke', [3], 200, 0), crouch=('slam', [0], 200, 0), leap=('slam', [1, 1, 2, 2], 135, 1), flat=('slam', [3], 200, 0),
              wind=('swing', [0, 0, 1], 260, 1), hit=('swing', [2, 2, 3], 130, 1), ready=('charge', [0], 200, 0), dash=('charge', [1, 2], 110, 0), tired=('charge', [3], 200, 0)))
# things without feet: 16 pictures of one size, in the middle of their cells
ICONS = {'fx': (['fx_1.jpg', 'fx_2.jpg'], 200, 0), 'items': (['item_1_food.jpg', 'item_2_drop.jpg', 'item_3_gear.jpg'], 96, 260)}


def one(a):
    who, sh = a; W = WHO[who]; R = W['sheets'][sh]; rows = []; OUT = W.get('out', 200); FOOT = round(OUT*.94); K = OUT/IN
    if 1:
        im = np.array(Image.open(f"{A}/src/{W['src'].format(sh)}").convert('RGB').resize((IN*4, IN*4), Image.LANCZOS)).astype(int)
        r, g, b = im[..., 0], im[..., 1], im[..., 2]
        bg = (np.minimum(r, b)-g > 95) & (abs(r-b) < 80); bg = nd.binary_dilation(bg, iterations=2)
        im4 = np.dstack([im, np.where(bg, 0, 255)]).astype('uint8')
        for i, (name, seq, ms, o) in enumerate(R):
            F = [im4[i*IN:(i+1)*IN, c*IN:(c+1)*IN].copy() for c in range(4)]
            for f in F:                                   # specks
                L, n = nd.label(f[..., 3] > 0, np.ones((3, 3))); s = nd.sum(f[..., 3] > 0, L, range(1, n+1)); f[np.isin(L, [k+1 for k, v in enumerate(s) if v < 60*W.get('white', 0)+200])] = 0
                e = f[..., 3] > 0; assert not (e[:, 0].any() or e[:, -1].any()), (sh, name, 'touches the next cell')
            if 'fix' in o: o['fix'](F)
            bot = [int(np.nonzero((f[..., 3] > 0).any(1))[0].max()) for f in F]
            ground = [v for c, v in enumerate(bot) if c not in o.get('air', [])]; line = o.get('base', max(ground)); out = []; hands = []
            for c, f in enumerate(F):
                b0 = line if c in o.get('air', []) or 'base' in o else bot[c]; dx = 0
                if 'lock' in o and c != o['lock']:       # same head, same place: compare the top halves
                    t = lambda q, l: np.where(q[..., 3:] > 0, q[..., :3], 0).astype(int)[l-400:l-170:5, ::5]
                    a = t(F[o['lock']], bot[o['lock']] if 'base' not in o else line); z = t(f, b0)
                    dx = 5*min(range(-12, 13), key=lambda d: np.abs(np.roll(z, d, 1)-a).sum())
                h = o.get('hand', [None]*4)[c]
                if h:                                    # the fist = the skin nearest to where I pointed
                    x, y = h[0]*2000/1932-c*IN, h[1]*2000/1932-i*IN; Y, X = np.mgrid[:IN, :IN]; q = f.astype(int)
                    m = (f[..., 3] > 0) & (q[..., 0] > 190) & (q[..., 1] > 110) & (q[..., 0]-q[..., 2] > 55) & (q[..., 1]-q[..., 2] > 20) & ((X-x)**2+(Y-y)**2 < 26**2)
                    if m.sum() > 200: x, y = X[m].mean(), Y[m].mean()
                    h = [round((x+dx)*K, 1), round((y+round(FOOT/K)-b0)*K, 1), h[2]]
                hands.append(h)
                p = Image.fromarray(f).convert('RGBa'); q = Image.new('RGBa', (IN, IN)); q.paste(p, (dx, round(FOOT/K)-b0))
                q = np.array(q.resize((OUT, OUT), Image.BOX).convert('RGBA')); q[..., 3] = np.where(q[..., 3] > 120, 255, 0); q[q[..., 3] == 0] = 0; out.append(q)
            m = dict(seq=seq, ms=ms, **({'once': 1} if o.get('once') else {}), **({'hand': hands} if 'hand' in o else {})); rows.append((name, m, np.hstack(out)))
    return rows

def cut(who):
    OUT = WHO[who].get('out', 200); FOOT = round(OUT*.94); meta = {}; line = []
    with Pool() as P: rows = sum(P.map(one, [(who, sh) for sh in WHO[who]['sheets']]), [])
    for i, (name, m, px) in enumerate(rows): meta[name] = dict(row=i//2, col=i % 2*4, **m); line.append(px)     # two animations side by side: no side over 4096
    if len(line) % 2: line.append(line[0]*0)
    rows = [np.hstack(line[i:i+2]) for i in range(0, len(line), 2)]
    for name, (of, seq, ms, once) in WHO[who].get('more', {}).items(): meta[name] = dict(meta[of], seq=seq, ms=ms, **({'once': 1} if once else {}))
    kb = save(who, np.vstack(rows))
    json.dump(dict(size=OUT, foot=FOOT, anim=meta), open(f'{G}/{who}.json', 'w'), separators=(',', ':'))
    print(who, len(meta), 'animations', len(rows)*8, 'frames', f'{OUT*8}x{OUT*len(rows)}', kb, 'KB')
G = A+'/../public/art'
def save(who, S, n=64):
    f = f'{G}/{who}.webp'; al = S[..., 3] > 0                 # few colours: crisp and light
    px = Image.fromarray(S[al][:, :3].reshape(1, -1, 3)); pal = px.quantize(n, Image.Quantize.MEDIANCUT, kmeans=2)
    S[al, :3] = np.array(pal.convert('RGB'))[0]
    Image.fromarray(S).save(f, lossless=True, quality=80, method=4)
    return os.path.getsize(f)//1024
def clean(f):     # a whole sheet, 500 px a cell, magenta gone
    im = np.array(Image.open(f'{A}/src/{f}').convert('RGB').resize((IN*4, IN*4), Image.LANCZOS)).astype(int); r, g, b = im[..., 0], im[..., 1], im[..., 2]
    bg = nd.binary_dilation((np.minimum(r, b)-g > 60) & (abs(r-b) < 90), iterations=2); return np.dstack([im, np.where(bg, 0, 255)]).astype('uint8')
def small(c, w, h):
    q = np.array(Image.fromarray(c).convert('RGBa').resize((w, h), Image.BOX).convert('RGBA')); q[..., 3] = np.where(q[..., 3] > 120, 255, 0); q[q[..., 3] == 0] = 0; return q
def icons(name):
    files, Z, speck = ICONS[name]; big = []
    for f in files:
        im = clean(f); L, n = nd.label(im[..., 3] > 0, np.ones((3, 3))); s = nd.sum(im[..., 3] > 0, L, range(1, n+1)); im[np.isin(L, [k+1 for k, v in enumerate(s) if v < max(40, speck)])] = 0
        out = np.zeros((Z*4, Z*4, 4), 'uint8')
        for i in range(16):
            y, x = i//4*IN, i % 4*IN; c = im[y:y+IN, x:x+IN]
            if name == 'items':                       # as big as the cell allows, centred
                Y, X = np.nonzero(c[..., 3]); c = c[Y.min():Y.max()+1, X.min():X.max()+1]; k = min((Z-4)/c.shape[0], (Z-4)/c.shape[1]); w, h = round(c.shape[1]*k), round(c.shape[0]*k); q = small(c, w, h)
                out[i//4*Z+(Z-h)//2:, i % 4*Z+(Z-w)//2:][:h, :w] = q
            else: out[i//4*Z:i//4*Z+Z, i % 4*Z:i % 4*Z+Z] = small(c, Z, Z)
        big.append(out)
    print(name, len(files)*16, 'pictures', save(name, np.vstack(big), 128), 'KB')
def swords():     # row 1 of the gear sheet, lying down: 140x44 each, the middle of the handle on (18, 22)
    im = clean('item_3_gear.jpg'); out = np.zeros((44*4, 140, 4), 'uint8')
    for i, grip in enumerate((86, 575, 1060, 1548)):
        c = im[:IN, i*IN:(i+1)*IN]; Y, X = np.nonzero(c[..., 3]); k = 118/(X.max()-X.min()); gx = grip*2000/1932-i*IN; col = c[:, round(gx)-8:round(gx)+8, 3].any(1); gy = np.nonzero(col)[0].mean(); w = Image.fromarray(c).convert('RGBa')
        z = Image.new('RGBa', (round(140/k), round(44/k))); z.paste(w, (round(18/k-gx), round(22/k-gy))); out[i*44:i*44+44] = small(np.array(z.convert('RGBA')), 140, 44)
    print('swords', save('swords', out), 'KB')
def field():      # three strips that repeat sideways; paler than the drawing, so the fighters stand out (ART.md)
    for n, src, mix, tone in (('far', 'bg_1_far', .1, (236, 242, 240)), ('mid', 'bg_2_mid', .24, (226, 236, 214)), ('road', 'bg_3_road', .1, (244, 226, 196))):
        im = np.array(Image.open(f'{A}/src/{src}.jpg').convert('RGB')).astype(float); r, g, b = im[..., 0], im[..., 1], im[..., 2]; bg = np.zeros(r.shape, bool)
        if n != 'far': bg = nd.binary_dilation((np.minimum(r, b)-g > 60) & (abs(r-b) < 90), iterations=1)
        if n != 'far': f = (np.minimum(r, b)-g > 8) & (abs(r-b) < 90) & ~bg & (nd.binary_dilation(bg, iterations=9) if n == 'road' else np.arange(len(r))[:, None] < 560); bg |= f & (np.minimum(r, b)-g > 34); im[f] = im[f][:, 1:2]*np.array([.93, 1, .95])      # pink light on the leaves
        W = 40; k = np.linspace(.5, 0, W)[None, :, None]; ok = ~(bg[:, :W] | bg[:, -W:][:, ::-1])[..., None]; L, R = im[:, :W].copy(), im[:, -W:].copy()       # the two ends melt into each other
        k = k*ok; im[:, :W] = L*(1-k)+R[:, ::-1]*k; im[:, -W:] = R*(1-k[:, ::-1])+L[:, ::-1]*k[:, ::-1]
        im = im*(1-mix)+np.array(tone)*mix; im[bg] = im[~bg].mean(0) if bg.any() else 0
        o = Image.fromarray(np.dstack([im, np.where(bg, 0, 255)]).astype('uint8')); f = f'{G}/{n}.webp'; o.save(f, quality=84, method=6); print(n, o.size, os.path.getsize(f)//1024, 'KB')
def props():      # 16 things of the field, 250 px a cell, their feet on the bottom line
    im = clean('bg_4_props.jpg'); out = np.zeros((1000, 1000, 4), 'uint8')
    for i in range(16):
        c = im[i//4*IN:(i//4+1)*IN, i % 4*IN:(i % 4+1)*IN].copy(); y = np.nonzero(c[..., 3].any(1))[0].max()
        if i in (5, 6, 7, 10, 11, 12, 13, 15): c[y-9:] = 0; y -= 10            # the drawn ground line
        z = np.zeros_like(c); z[IN-1-y:] = c[:y+1]; out[i//4*250:i//4*250+250, i % 4*250:i % 4*250+250] = small(z, 250, 250)
    print('props', save('props', out, 128), 'KB')
def build():      # home_1: 4 buildings x 4 steps, 300 px a cell. One shift for the whole row, so the steps stay exactly on top of each other
    im = clean('home_1_build.jpg'); out = np.zeros((1200, 1200, 4), 'uint8')
    for r in range(4):
        row = im[r*IN:(r+1)*IN]; y = np.nonzero((row[..., 3] > 128).sum(1) > 6)[0].max(); z = np.zeros_like(row); z[IN-1-y:] = row[:y+1]
        for c in range(4): out[r*300:r*300+300, c*300:c*300+300] = small(z[:, c*IN:(c+1)*IN], 300, 300)
    print('build', save('build', out, 128), 'KB')
def crops():      # crop_1: 4 vegetables x 4 ages, 128 px a cell, roots on the bottom line
    im = clean('crop_1.jpg'); out = np.zeros((512, 512, 4), 'uint8')
    for i in range(16):
        c = im[i//4*IN:(i//4+1)*IN, i % 4*IN:(i % 4+1)*IN]; y = np.nonzero((c[..., 3] > 128).sum(1) > 2)[0].max(); z = np.zeros_like(c); z[IN-1-y:] = c[:y+1]
        out[i//4*128:i//4*128+128, i % 4*128:i % 4*128+128] = small(z, 128, 128)
    print('crops', save('crops', out, 128), 'KB')
def pick():       # the page where you choose: standing and winning, hero then heroine, 250 px a cell (after hero + girl)
    import json; out = []
    for w in ('hero', 'girl'):
        im, m = np.array(Image.open(f'{G}/{w}.webp').convert('RGBA')), json.load(open(f'{G}/{w}.json'))['anim']
        for a in ('stand', 'win'): r, c = m[a]['row']*250, m[a]['col']*250; out.append(im[r:r+250, c:c+1000])
    pets = []
    for w in ('cat', 'dog'): im, m = np.array(Image.open(f'{G}/{w}.webp').convert('RGBA')), json.load(open(f'{G}/{w}.json'))['anim']['tail']; pets.append(np.hstack([im[m['row']*200:][:200, (m['col']+f)*200:][:, :200] for f in m['seq'][:4]]))
    print('pets', save('pets', np.vstack(pets)), 'KB')
    print('pick', save('pick', np.vstack(out), 128), 'KB')
if __name__ == '__main__':
    for w in sys.argv[1:] or [*WHO, *ICONS, 'swords', 'field', 'props', 'build', 'crops', 'pick']: cut(w) if w in WHO else icons(w) if w in ICONS else globals()[w]()
