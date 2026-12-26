#!/usr/bin/env python3
"""💞 small pictures for the townsfolk + story windows (public/folks.js, public/route99.js), cut from the big ones:
  assets/folk/<key>_n.webp  a stranger's face (calm)      assets/folk/<key>_h.webp  the same person smiling: shown once you are friends
  assets/ms/s/<pic>.webp    a chapter's picture in a bus window      assets/ms/s/<pic>_f.webp  the same behind fogged glass (chapters still ahead)
  assets/end/s/<ending>.webp an ending on its ticket      assets/end/s/<ending>_f.webp  an ending nobody told you about yet
Run it after adding a townsperson, a chapter or an ending: python3 tools/cut_folks.py   (tools/folks.test.js tells when one is missing)"""
import json, os, re, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = os.path.join(R, 'public/assets')
src = open(os.path.join(R, 'public/dialogbox.js'), encoding='utf8').read()
FIT = {k: float(v) for k, v in re.findall(r'(\w+):([\d.]+)', re.search(r'const TC_FIT = \{(.*?)\}', src, re.S).group(1))}   # the head size of every portrait (bigger = its head is drawn smaller)
OW, OH = 240, 270
# where the head is when something else stands higher (a broom, balloons): picture -> x, top (shares of the picture)
HX = {'tui_n': (.56, .017), 'tui_h': (.472, .017), 'pong_n': (.554, .05)}
FAR = {'joe': 1.22, 'james': 1.2, 'oh_n': 1.2, 'boon': 1.12, 'mprang': 1.12, 'somjai': 1.08, 'may': 1.08, 'yen': 1.08, 'choei': 1.04}   # heads drawn bigger than the rest: a wider cut
M = np.array([[.79, .02, 0], [.01, .78, .01], [0, .02, .72]]); ADD = np.array([.184, .129, .098]) * 255   # the warm ink of the talk window (warmFilter in dialogbox.js), baked in

def head_x(a):
    h, w = a.shape; ys = np.where(a.any(1))[0]; t = ys[0]; x0 = int(np.median(np.where(a[t + 2])[0])); c = []
    for y in range(t + 2, t + int(h * .2), 4):   # follow the run of picture under the highest point
        xs = np.where(a[y])[0]
        runs = np.split(xs, np.where(np.diff(xs) > 6)[0] + 1); r = min(runs, key=lambda r: abs((r[0] + r[-1]) / 2 - x0) if not r[0] <= x0 <= r[-1] else -1); c.append((r[0] + r[-1]) / 2)
    return float(np.median(c)) / w, t

def face(job):
    key, mood = job; im = Image.open(os.path.join(A, f'tachie/{key}_{mood}.webp')).convert('RGBA'); al = np.asarray(im.getchannel('A')) > 60; h, w = al.shape
    n = f'{key}_{mood}'; hx, t = (HX[n][0], HX[n][1] * h) if n in HX else head_x(al); s = h * .73 / FIT.get(key, 1.2) * FAR.get(n, FAR.get(key, 1)); sh = s * OH / OW; x = hx * w - s / 2; y = t - s * .07
    p = np.asarray(im.transform((round(s), round(sh)), Image.AFFINE, (1, 0, x, 0, 1, y), Image.BILINEAR)).astype('float32')
    p[..., :3] = np.clip(p[..., :3] @ M.T + ADD, 0, 255) * p[..., 3:] / 255   # warm ink; the see-through part counts as nothing, so no light edge appears when it gets smaller
    p = np.asarray(Image.fromarray(p.astype('uint8'), 'RGBA').resize((OW, OH), Image.LANCZOS)).astype('float32')
    p[..., :3] = np.clip(p[..., :3] / (np.maximum(p[..., 3:], 1) / 255), 0, 255)
    Image.fromarray(p.astype('uint8'), 'RGBA').save(os.path.join(A, f'folk/{key}_{mood}.webp'), quality=80, method=4)

def scene(job):
    sub, k = job; im = Image.open(os.path.join(A, f'{sub}/{k}.webp')).convert('RGB').resize((320, 178), Image.LANCZOS); im.save(os.path.join(A, f'{sub}/s/{k}.webp'), quality=72, method=4)
    im.resize((96, 54), Image.LANCZOS).filter(ImageFilter.GaussianBlur(5)).save(os.path.join(A, f'{sub}/s/{k}_f.webp'), quality=60, method=4)

def keys():
    """the portrait of every townsperson + the pictures of every chapter and ending, from the game's own lists"""
    # (khaohom, thung, deansomsri: not in the album, they hand out quests: public/questbook.js; everybody else with a portrait: the faces on the big map)
    js = r"""const fs=require('fs'),s=fs.readFileSync('public/dialogbox.js','utf8'),P=eval('('+s.match(/const PICS = (\{[\s\S]*?\});/)[1]+')'),pic=n=>P[n.trim()]||P[n.replace(/\s*\(.*$/,'').trim()];
const D=require('./server/data'),M=require('./server/mainstory'),S=require('./server/season3');
const F=[...D.FOLK.town,...D.FOLK.housing,...require('./server/deskfolk')];
console.log(JSON.stringify({folk:[...new Set([...F.map(f=>pic(f.name)).filter(Boolean),'khaohom','thung','deansomsri',...Object.values(P).filter(k=>['n','h'].every(m=>fs.existsSync(`public/assets/tachie/${k}_${m}.webp`)))])],ms:[...new Set([...M.CH.map((c,i)=>'ch'+(i+1)),'epilogue',...M.S2.map(c=>c.bg),...S.CH.map(c=>c.bg),...Object.values(S.ENDS).map(e=>e.bg)].filter(Boolean))],end:M.END_ORDER}))"""
    return json.loads(subprocess.run(['node', '-e', js], cwd=R, capture_output=True, text=True, check=True).stdout.strip().split('\n')[-1])

def main():
    K = keys(); only = set(sys.argv[1:]); ok = lambda k: not only or k in only
    for d in ('folk', 'ms/s', 'end/s'): os.makedirs(os.path.join(A, d), exist_ok=True)
    F = [(k, m) for k in K['folk'] if ok(k) for m in 'nh']; C = [(sub, k) for sub in ('ms', 'end') for k in K[sub] if ok(k)]
    with Pool(4) as p: p.map(face, F, 4); p.map(scene, C, 4)
    print(len(F), 'faces', len(C), 'scenes')
if __name__ == '__main__': main()
