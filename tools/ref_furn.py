#!/usr/bin/env python3
"""Boards + ready prompts for Codex's redraw of the whole furniture shop, every piece in 4 directions (docs/design/furniture_prompts.md).
    python3 tools/ref_furn.py           -> tools/sheets/ref_furn/{fu_NNN.png,fu_NNN.txt,style.png} (not in git)
    python3 tools/ref_furn.py --list    -> only prints the table of sheets (the one in the document)
A piece = 3 cells beside each other: front / side (its front to the RIGHT, as the pieces that turn already) / back; the 4th direction is the side picture turned over by the game.
All sheets are 1536 x 1152 and show the pieces 3 x as big as they stand in a room, so lines are as thick everywhere."""
import json, os, re, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = R + '/public/assets/'; OUT = R + '/tools/sheets/ref_furn/'; W, H = 1536, 1152
JS = r"""const fs=require('fs'),F=require('./server/data_furniture.js')().FURNITURE,src=fs.readFileSync('public/interiors.js','utf8'),M=eval('('+src.match(/const FURN_SPRITE = (\{[\s\S]*?\});/)[1]+')'),w={};
const E={};new Function('window',fs.readFileSync('public/lang_en.js','utf8'))({LT_EN:E});
console.log(JSON.stringify(Object.entries(F).filter(([,f])=>!f.gift&&!f.craft&&!f.nosale).map(([k,f])=>({k,cat:f.cat||'basic',th:f.name.replace(/ 🔄/,''),en:String(E[f.name]||E[f.name.replace(/ 🔄/,'')]||'').replace(/ ?🔄/,''),s:f.rot||[M[k]||f.spr],v:f.vwall||0}))))"""
ROOMS = [('live', 'นั่งเล่น'), ('bed', 'ห้องนอน'), ('kitchen', 'ครัว'), ('bath', 'ห้องน้ำ'), ('fun', 'บันเทิง'), ('deco', 'ของแต่ง'), ('basic', 'พื้นฐาน'), ('wall', 'กั้นห้อง'), ('garden', 'สวน')]
GRID = {'S': (2, 4), 'T': (2, 3), 'L': (1, 4), 'M': (1, 3), 'X': (1, 2)}   # pieces beside each other, rows
DEEP = re.compile(r'^(sbed|bed|bunk|kcrib|xcrib|xpool|xtreadmill|pcloud|tdaybed|xwbench|xmoto|xupiano|khorse)$')   # seen from the side it is much wider than from the front
KEYS = {'magenta': (255, 0, 255), 'cyan': (0, 255, 255), 'green': (0, 255, 0)}
def sheets():
    S = json.load(open(A + 'atlas.json'))['sprites']; L = json.loads(subprocess.check_output(['node', '-e', JS], cwd=R)); out = []; seen = set()
    for room, _ in ROOMS:
        pool = {g: [] for g in GRID}
        for p in L:
            s0 = p['s'][0]
            if p['cat'] != room or p['v'] or s0 in seen or s0 not in S: continue
            seen.add(s0)
            if s0.startswith('pw_') and 'pv_' + s0[3:] in S: p['s'] = [s0, 'pv_' + s0[3:]]   # the wall that runs away from you is already a piece of its own
            z = [S[n][2:] for n in p['s'] if n in S]; w = max(a for a, _ in z); h = max(b for _, b in z)
            if DEEP.match(p['k']): w = max(w, 110)
            p['g'] = 'X' if room == 'wall' and s0.startswith('pw_') else 'S' if w <= 74 and h <= 82 else 'T' if w <= 74 and h <= 112 else 'L' if w <= 150 and h <= 82 else 'M' if w <= 150 and h <= 112 else 'X'; pool[p['g']].append(p)
        for g, P in pool.items():
            n = GRID[g][0] * GRID[g][1]
            for i in range(0, len(P), n): out.append((room, g, P[i:i + n]))
    return out
def pic(n, S):   # the piece's own sharp file, else the atlas
    f = f'{A}bld/{n}.webp'; w, h = S[n][2:]
    im = Image.open(f).convert('RGBA') if os.path.exists(f) else Image.open(A + 'atlas.webp').convert('RGBA').crop((S[n][0], S[n][1], S[n][0] + w, S[n][1] + h)); return im.resize((w * 3, h * 3), Image.LANCZOS)
def key(L):   # the ground colour the pieces have least of
    px = np.concatenate([np.asarray(i).reshape(-1, 4) for i in L]).astype(int); px = px[px[:, 3] > 200][:, :3]; r, g, b = px.T
    bad = {'magenta': ((np.minimum(r, b) - g) > 40).mean(), 'cyan': ((np.minimum(g, b) - r) > 40).mean(), 'green': ((g - np.maximum(r, b)) > 30).mean()}; return min(bad, key=bad.get)
def one(a):
    n, (room, g, P) = a; S = json.load(open(A + 'atlas.json'))['sprites']; c, r = GRID[g]; cw, ch = W // (c * 3), H // r; I = [[pic(s, S) if s in S else None for s in (p['s'] + [0, 0])[:3]] for p in P]; k = key([i for L in I for i in L if i])
    o = Image.new('RGB', (W, H), KEYS[k])
    for i, L in enumerate(I):
        for j, im in enumerate(L):
            if im is None: continue
            z = min(1, cw * .9 / im.width, ch * .92 / im.height); im = im.resize((round(im.width * z), round(im.height * z)), Image.LANCZOS); o.paste(im, ((i % c * 3 + j) * cw + (cw - im.width) // 2, i // c * ch + ch - round(ch * .04) - im.height), im)
    o.save(f'{OUT}fu_{n:03}.png')
    doc = open(R + '/docs/design/furniture_prompts.md').read(); T = re.search(r'```prompt\n(.*?)```', doc, re.S)[1]
    wh = lambda i: f'row {i // c + 1}' + ('' if c == 1 else ', left half' if i % 2 == 0 else ', right half'); miss = [wh(i) for i, L in enumerate(I) if L[1] is None or L[2] is None]
    lay = f'{c * 3} columns x {r} rows, equal cells. ' + ('One piece a row: its front, side and back.' if c == 1 else 'Two pieces a row: columns 1, 2, 3 = front, side, back of the first, columns 4, 5, 6 = front, side, back of the second.')
    t = T.replace('[LAYOUT]', lay).replace('[KEY]', k).replace('[PIECES]', '\n'.join(f"- {wh(i)}: {p['en'] or p['th']}" for i, p in enumerate(P)) + ('' if len(P) == c * r else '\n- all other cells: empty, only the ground colour')).replace('[MISSING]', 'Pieces whose side or back is missing on the board (invent them from the front): ' + '; '.join(miss) + '.' if miss else 'The board shows all three views.')
    open(f'{OUT}fu_{n:03}.txt', 'w').write(t); return n, k
def main():
    L = sheets(); N = dict(ROOMS); i = 1
    for room, th in ROOMS:
        q = [x for x in L if x[0] == room]; print(f"| {th} | fu_{i:03}–fu_{i + len(q) - 1:03} | {len(q)} | {sum(len(x[2]) for x in q)} |"); i += len(q)
    print(len(L), 'sheets', sum(len(x[2]) for x in L), 'pieces', sum(not p['en'] for x in L for p in x[2]), 'without an English name')
    json.dump({f'fu_{n:03}': [GRID[g][0] * 3, GRID[g][1], [p['k'] for p in P]] for n, (_, g, P) in enumerate(L, 1)}, open(R + '/tools/furn_sheets.json', 'w'), separators=(',', ':'), indent=None)   # fixed on the day of the order: what Codex's sheets are cut by
    if '--list' in sys.argv: return
    os.makedirs(OUT, exist_ok=True)
    with Pool(4) as p: R1 = p.map(one, list(enumerate(L, 1)))
    print({k: sum(c == k for _, c in R1) for k in KEYS})
    o = Image.new('RGB', (1660, 560), (150, 180, 120)); x = 20
    for f in ('b_garage_f', 'w_tuktuk_s', 'w_sedan_s', 'w_cub_s'): im = Image.open(f'{A}bld/{f}.webp').convert('RGBA'); z = min(460 / im.width, 520 / im.height, 1); im = im.resize((round(im.width * z), round(im.height * z)), Image.LANCZOS); o.paste(im, (x, 540 - im.height), im); x += im.width + 24
    o.save(OUT + 'style.png')
if __name__ == '__main__': main()
