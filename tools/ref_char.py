#!/usr/bin/env python3
"""Codex's redraw of every character (docs/design/characters_prompts.md): reference boards, and the check of what comes back.
    python3 tools/ref_char.py [id ...]          -> tools/sheets/ref_char/<id>.png (not in git): today's drawing on the sheet's own key colour, without labels
    python3 tools/ref_char.py check [id ...]    -> is tools/sheets/new/char/<id>.png in the same places, sizes and colours as today's? (no ids: every file there)
    python3 tools/ref_char.py list              -> the table of the doc
A sheet = 1728 x 2304, 3 steps x 6 rows (down, up, left, and the same with the arms raised)."""
import os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); ART = R + '/tools/art_src/newchar/'; REF = R + '/tools/sheets/ref_char/'; NEW = R + '/tools/sheets/new/char/'; ISL = R + '/tools/art_src/island/'
BG = np.array([197, 22, 88]); KEYS = {'magenta': (255, 0, 255), 'cyan': (0, 255, 255), 'green': (0, 255, 0)}
G = [('A แบบอย่าง', 'plain doctor police bear'),
  ('B หน้าและผม', 'face faces0 faces1 faces2 hair hair2'),
  ('C อาชีพ', 'scrubs chef mchef office farmer fisher merchant rider beggar detective thief bus99 barista fireman captain pilot flightatt photog admin'),
  ('D ลำลอง', 'coat denim hiphop hoodie kstreet skater tanktop tracksuit student student_f swim surf raincoat winter pajama racer rockstar harajuku explorer scout bball idol fidol gala tuxedo wedding bride'),
  ('E ไทยและเทศกาล', 'thai fthai thairoyal fchakri fphasin lanna loykrathong lukthung muaythai songkran chinese qipao hanbok fhanbok autumnkim santa passdec passjan fpassjan kidstripe kinder mintkid sailor ssummer sautumn swinter redcoat'),
  ('F สัตว์และฮู้ด', 'bearkid capyhood cathood catsuit chicken dino duckhood fbunny foxhood froghood frograin panda penghood pigpj tigerpj sharkhood sharkhood_f unihood'),
  ('G แฟนตาซี', 'alien alien2 angel astronaut cowboy cyber317 darkknight devil dragonemp elf fortune kitsune knight magician maid martial pharaoh pirate reaper royalking sakurasam smilemask starmage vampire fvampire viking windgod witch'),
  ('H คนในเรื่อง', 'mnew ajdang jhong monk brahmin lotto hooded shamanb')]
IDS = [i for _, t in G for i in t.split()]
def art(i):   # -> rgb, what is drawn (labels at the side taken off)
    if i.startswith('island'): a = np.array(Image.open(f'{ISL}{i[6:]}.png').convert('RGBA')); return a[..., :3], a[..., 3] > 128
    a = np.array(Image.open(f'{ART}{i}.jpg').convert('RGB')); d = np.sqrt(((a.astype(int) - BG) ** 2).sum(-1)); fg = d > 70
    if sheet(i): c = nd.binary_opening(d < 36, iterations=2); fg = ~(nd.binary_dilation(c, iterations=5) & ~fg | c)   # red clothes are close to the red ground: only plain ground and its edge go (also between arm and body), never the clothes
    if sheet(i): fg[:, :290 if i == 'reaper' else 330] = False; fg[:, 1462:] = False
    lb, n = nd.label(fg); return a, np.isin(lb, 1 + np.where(nd.sum(fg, lb, range(1, n + 1)) >= 60)[0])
sheet = lambda i: i not in G[1][1].split()   # (faces and hair have a layout of their own)
def key(a, fg):   # the key colour farthest from what is drawn
    c = a[fg][::37].astype(int); return max(KEYS, key=lambda k: np.percentile(np.sqrt(((c - KEYS[k]) ** 2).sum(-1)), 1) + (k == 'magenta') * 8)
def one(i): a, fg = art(i); return i, key(a, fg)
def ref(i):
    a, fg = art(i); k = key(a, fg); o = np.where(nd.binary_erosion(fg, iterations=1)[..., None], a, np.array(KEYS[k], np.uint8)); Image.fromarray(o.astype(np.uint8)).save(f'{REF}{i}.png'); return f'{i}: {k}'
def cells(fg, isl):   # 18 boxes: y0, x0, y1, x1 of each figure
    h, w = fg.shape; out = []
    for r in range(6):
        for c in range(3):
            y, x, H, W = (r * h // 6, c * w // 3, h // 6, w // 3) if isl else (round(r * 1918 / 5), 320 + c * 384, 386, 384)
            m = fg[y:y + H, x:x + W]; ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]; out.append((y + ys[0], x + xs[0], y + ys[-1] + 1, x + xs[-1] + 1) if len(ys) else None)
    return out
def check(i):
    bad = []; im = Image.open(f'{NEW}{i}.png'); a0, f0 = art(i)
    if im.mode != 'RGBA': return i, ['no transparent ground (RGBA)']
    if im.size != (a0.shape[1], a0.shape[0]): return i, [f'size {im.size}, must be {(a0.shape[1], a0.shape[0])}']
    a = np.array(im); al = a[..., 3]; f = al > 128; soft = ((al > 8) & (al < 247)).sum() / max(1, f.sum())
    if soft > .03: bad.append(f'{soft:.0%} half-clear pixels (soft edge or a hole in the clothes), at most 3%')
    for k, v in KEYS.items():
        n = int((np.sqrt(((a[..., :3].astype(int) - v) ** 2).sum(-1)) < 90)[f].sum()); n0 = int((np.sqrt(((a0.astype(int) - v) ** 2).sum(-1)) < 90)[f0].sum())
        if n > n0 + 150: bad.append(f'{n} pixels of the key colour {k} left')
    d = np.abs(np.median(a[..., :3][f], 0) - np.median(a0[f0], 0)).max(); q = np.abs(a[..., :3][f].mean(0) - a0[f0].mean(0)).max()
    if max(d * .5, q) > 14: bad.append(f'colours drifted (average off by {q:.0f}, at most 14)')
    if not sheet(i): iou = (f & f0).sum() / (f | f0).sum(); return i, bad + ([f'stands elsewhere than today (overlap {iou:.0%}, at least 80%)'] if iou < .8 else [])
    t = 4 if i.startswith('island') else 8
    gone = nd.binary_opening(nd.binary_erosion(f0, iterations=6) & ~f, iterations=3); lb, k = nd.label(gone); hole = [s for s, m in zip(nd.find_objects(lb), nd.sum(gone, lb, range(1, k + 1))) if m > 400]
    if hole: bad.append('a hole where clothes should be: ' + ', '.join(f'x {s[1].start} y {s[0].start}' for s in hole[:6]))
    lb, k = nd.label(f); tall = max((s[0].stop - s[0].start for s in nd.find_objects(lb)), default=0); lb, k = nd.label(f0); tall0 = max((s[0].stop - s[0].start for s in nd.find_objects(lb)), default=0)
    if tall > tall0 + t * 2: bad.append(f'a figure {tall} px tall, today at most {tall0}: too tall, or it touches the one above')
    for n, (p, o) in enumerate(zip(cells(f, i[:6] == 'island'), cells(f0, i[:6] == 'island'))):
        w = f'row {n // 3 + 1} step {n % 3 + 1}'
        if not p: bad.append(w + ': empty'); continue
        dy, dx, dh = p[2] - o[2], (p[1] + p[3] - o[1] - o[3]) / 2, (p[2] - p[0]) - (o[2] - o[0])
        if abs(dy) > t or abs(dx) > t or abs(dh) > t * 2: bad.append(f'{w}: feet {dy:+d}, sideways {dx:+.0f}, height {dh:+d} px (at most {t}, {t}, {t * 2})')
    return i, bad
def main(v):
    if v[:1] == ['list']:
        with Pool() as p: K = dict(p.map(one, IDS))
        for g, t in G: print(f'| {g} | {len(t.split())} |', ' · '.join(f'`{i}`' + {'magenta': '', 'cyan': ' c', 'green': ' g'}[K[i]] for i in t.split()), '|')
        return 0
    if v[:1] == ['check']:
        ids = v[1:] or sorted(f[:-4] for f in os.listdir(NEW) if f.endswith('.png')); no = 0
        with Pool() as p:
            for i, bad in p.imap(check, ids): no += bool(bad); print('ok  ' if not bad else 'FAIL', i, *(['\n       ' + b for b in bad]), sep=' ')
        print(f'{len(ids) - no} of {len(ids)} ok'); return int(no > 0)
    os.makedirs(REF, exist_ok=True)
    with Pool() as p: print('\n'.join(p.map(ref, v or IDS)))
    return 0
if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
