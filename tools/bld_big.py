"""Sharp single files for the grown flat-roof buildings (server/data.js BSC, user 21 Dec): assets/bld/<sprite>_f(_s).webp
re-drawn from the cut-out pictures at the grown size (the game draws these on phones / light mode; the atlas slot stays as it was).
    python3 tools/bld_big.py   (then bump AV in public/game.js)
"""
import json, os, re, subprocess
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(ROOT, 'public', 'assets')

def thin(src, w, h):   # same edge as tools/thin_bld5.py
    im = np.asarray(src.resize((w, h), Image.LANCZOS)).copy()
    solid = im[..., 3] > 100; edge = solid & ~ndimage.binary_erosion(solid)
    im[edge & (im[..., :3].astype(int).sum(-1) < 200), 3] = 0
    return Image.fromarray(im)

def main():
    S = json.load(open(os.path.join(A, 'atlas.json')))['sprites']
    sc = json.loads(subprocess.run(['node', '-e', "const D=require('./server/data.js');const o={};for(const b of D.BUILDINGS)if(b.sc)o[b.sprite]=b.sc;console.log(JSON.stringify(o))"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    sheets = {re.sub(r'^bld\d_', '', f[:-4]): f for f in os.listdir(os.path.join(ROOT, 'tools', 'sheets')) if re.match(r'bld[567]_.*\.png$', f)}
    for n, k in sc.items():
        src = Image.open(os.path.join(ROOT, 'tools', 'sheets', sheets[n[2:-2]])).convert('RGBA')
        w, h = S[n][2], S[n][3]; im = thin(src, round(w * k), round(h * k))
        for suf in ('', '_s'): im.save(os.path.join(A, 'bld', n + suf + '.webp'), 'WEBP', quality=90, method=6)
        print(n, k, im.size)

if __name__ == '__main__':
    main()
