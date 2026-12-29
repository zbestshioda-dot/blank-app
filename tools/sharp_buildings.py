#!/usr/bin/env python3
"""Sharper pictures for what stands big on the maps (user 28 Dec: buildings looked broken up): the art keeps its size in the town and its look, only gets more pixels.
A building picture has 48 px a tile, a phone draws 75-82: 2x through a small super-resolution model, then down to 84 px a tile, the outline smoothed.
  mkdir <dir>; cd <dir>; npm i upscaler @upscalerjs/esrgan-medium @tensorflow/tfjs @tensorflow/tfjs-backend-wasm     (outside the repo)
  python3 tools/sharp_buildings.py prep <dir>          which pictures are too small for their place -> <dir>/jobs.json, <dir>/in/
  node tools/sharp_buildings.js <dir>                  ~20 s a building
  python3 tools/sharp_buildings.py finish <dir>        writes them back + atlas.json `hd`; then bump AV (game.js) and SEA_V (season.js)
A picture that is sharp already is left alone, so it can be run again after new art."""
import sys, os, json, subprocess
import numpy as np
from PIL import Image, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + '/'; A = R + 'public/assets/'; PAD, WANT = 16, 84
JS = "const D=require('./server/data');const m={},a=(s,k)=>{if(s)m[s]=Math.max(m[s]||0,k)};D.BUILDINGS.forEach(b=>a(b.sprite,b.sc||1));D.PROPS.forEach(p=>a(p.s,p.sc||1));D.HOME_LV.forEach(h=>a(h.spr,1));console.log(JSON.stringify(m))"
def prep(U):
    from scipy.ndimage import distance_transform_edt as edt
    S = json.load(open(A + 'atlas.json'))['sprites']; J = {}; os.makedirs(U + '/in', exist_ok=True); os.makedirs(U + '/out', exist_ok=True)
    for n, sc in json.loads(subprocess.check_output(['node', '-e', JS], cwd=R)).items():
        if n not in S or S[n][2] * S[n][3] < 1500: continue
        wide = S[n][2] / 48 * sc
        for k, f in ((n, f'bld/{n}.webp'), ('w@' + n, f'season/w/{n}.webp')):
            if not os.path.exists(A + f): continue
            im = Image.open(A + f).convert('RGBA'); w, h = im.size
            if w / wide >= 60: continue
            q = min(2, WANT * wide / w); J[k] = [f, w, h, round(w * q), round(h * q)]
            a = np.pad(np.array(im), ((PAD, PAD), (PAD, PAD), (0, 0))); i = edt(a[..., 3] < 200, return_indices=True)[1]   # the nearest solid colour spread outwards: no halo
            Image.fromarray(a[..., :3][i[0], i[1]]).save(f'{U}/in/{k}.png')
    json.dump(J, open(U + '/jobs.json', 'w')); print(len(J), 'pictures')
def one(a):
    U, k, (f, w, h, W, H) = a
    if not os.path.exists(f'{U}/out/{k}.png'): print('missing', k); return 0
    old = Image.open(R + f).convert('RGBA')
    if old.size != (w, h): return 0   # done before
    rgb = Image.open(f'{U}/out/{k}.png').convert('RGB').filter(ImageFilter.UnsharpMask(1.2, 60, 0)); al = old.getchannel('A'); soft = np.array(al)
    big = Image.new('L', (w + 2 * PAD, h + 2 * PAD)); big.paste(al, (PAD, PAD)); big = big.resize(rgb.size, 3)
    if ((soft > 25) & (soft < 230)).sum() < .06 * (soft > 0).sum():   # a cut-out: its stair-step edge becomes a smooth line (puddles, petals and shadows keep their soft one)
        big = Image.fromarray(((np.array(big.filter(ImageFilter.GaussianBlur(1.6))).astype(float) - 128) * 2.6 + 128).clip(0, 255).astype(np.uint8))
    rgb = rgb.convert('RGBA'); rgb.putalpha(big); im = rgb.crop((2 * PAD, 2 * PAD, 2 * PAD + 2 * w, 2 * PAD + 2 * h))
    if (W, H) != im.size: im = im.resize((W, H), 1)
    im.save(R + f + '.new', 'WEBP', quality=86, method=5); os.replace(R + f + '.new', R + f); return 1
def finish(U):   # it can be stopped and run again: what is done is skipped
    from multiprocessing import Pool
    J = json.load(open(U + '/jobs.json'))
    with Pool(4) as P: n = sum(P.map(one, [(U, k, v) for k, v in J.items()], 1))
    j = json.load(open(A + 'atlas.json')); j['hd'] = sorted({*j['hd'], *(k.split('@')[-1] for k in J)}); json.dump(j, open(A + 'atlas.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    print(n, 'pictures')
if __name__ == '__main__': {'prep': prep, 'finish': finish}[sys.argv[1]](sys.argv[2].rstrip('/'))
