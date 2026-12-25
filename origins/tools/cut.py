#!/usr/bin/env python3
"""Cuts the 4x4 magenta sheets of origins/art/src/ into game sheets: every frame 200x200, feet on y=188.
Run: python3 origins/tools/cut.py [cat]  -> origins/art/sprites/<who>.webp (rows = animations) + <who>.json
A new character = one entry in WHO: sheet -> 4 rows of (name, order to play, ms a frame, options).
Options: air = frames off the ground (keep their height), base = foot line when a tail or bowl hangs lower,
lock = slide the frames so the head stays put (index of the frame to follow), once = plays once."""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art'); IN, OUT, FOOT = 500, 200, 188
K = OUT/IN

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

def cut(who):
    W = WHO[who]; rows = []; meta = {}
    for sh, R in W['sheets'].items():
        im = np.array(Image.open(f"{A}/src/{W['src'].format(sh)}").convert('RGB').resize((IN*4, IN*4), Image.LANCZOS)).astype(int)
        r, g, b = im[..., 0], im[..., 1], im[..., 2]
        bg = (np.minimum(r, b)-g > 95) & (abs(r-b) < 80); bg = nd.binary_dilation(bg, iterations=2)
        im4 = np.dstack([im, np.where(bg, 0, 255)]).astype('uint8')
        for i, (name, seq, ms, o) in enumerate(R):
            F = [im4[i*IN:(i+1)*IN, c*IN:(c+1)*IN].copy() for c in range(4)]
            for f in F:                                   # specks
                L, n = nd.label(f[..., 3] > 0, np.ones((3, 3))); s = nd.sum(f[..., 3] > 0, L, range(1, n+1)); f[np.isin(L, [k+1 for k, v in enumerate(s) if v < 260])] = 0
                e = f[..., 3] > 0; assert not (e[:, 0].any() or e[:, -1].any()), (sh, name, 'touches the next cell')
            if 'fix' in o: o['fix'](F)
            bot = [int(np.nonzero((f[..., 3] > 0).any(1))[0].max()) for f in F]
            ground = [v for c, v in enumerate(bot) if c not in o.get('air', [])]; line = o.get('base', max(ground)); out = []
            for c, f in enumerate(F):
                b0 = line if c in o.get('air', []) or 'base' in o else bot[c]; dx = 0
                if 'lock' in o and c != o['lock']:       # same head, same place: compare the top halves
                    t = lambda q, l: np.where(q[..., 3:] > 0, q[..., :3], 0).astype(int)[l-400:l-170:5, ::5]
                    a = t(F[o['lock']], bot[o['lock']] if 'base' not in o else line); z = t(f, b0)
                    dx = 5*min(range(-12, 13), key=lambda d: np.abs(np.roll(z, d, 1)-a).sum())
                p = Image.fromarray(f).convert('RGBa'); q = Image.new('RGBa', (IN, IN)); q.paste(p, (dx, round(FOOT/K)-b0))
                q = np.array(q.resize((OUT, OUT), Image.BOX).convert('RGBA')); q[..., 3] = np.where(q[..., 3] > 120, 255, 0); q[q[..., 3] == 0] = 0; out.append(q)
            meta[name] = dict(row=len(rows), seq=seq, ms=ms, **({'once': 1} if o.get('once') else {})); rows.append(np.hstack(out))
    os.makedirs(A+'/sprites', exist_ok=True); f = f'{A}/sprites/{who}.webp'
    S = np.vstack(rows); al = S[..., 3] > 0                 # 64 colours: crisp and light
    px = Image.fromarray(S[al][:, :3].reshape(1, -1, 3)); pal = px.quantize(64, Image.Quantize.MEDIANCUT, kmeans=2)
    S[al, :3] = np.array(pal.convert('RGB'))[0]
    Image.fromarray(S).save(f, lossless=True, quality=100, method=6)
    json.dump(dict(size=OUT, foot=FOOT, anim=meta), open(f'{A}/sprites/{who}.json', 'w'), separators=(',', ':'))
    print(who, len(rows), 'animations', len(rows)*4, 'frames', os.path.getsize(f)//1024, 'KB')
for w in sys.argv[1:] or WHO: cut(w)
