#!/usr/bin/env python3
"""📖 pictures of the Life Book (public/lbook.js) and the phone's contact list (public/contacts.js)
usage: python3 tools/cut_book.py [photo of the library without buttons, 960x600]      (half a minute)
1. assets/ui/book/page1.webp   the one-page leather book of phones: both ends of open.webp joined (used as a 9-slice frame: 64 px sides, 34 top, 50 bottom) + ribbon.webp
2. assets/fish/s/<fish>.webp   every fish small (150 px, 4 KB), from assets/fish/
3. assets/pchar/s/<sheet>.webp only the standing front picture of each outfit, all its layers: windows draw people from it (11 KB instead of 150, 1/16 of the memory)
Run again after a new fish (cut_fishbig.py) or a new outfit sheet (build_newchar.py, add_fashion.py): server/lbook.test.js says when one is missing."""
import sys, os, glob
from multiprocessing import Pool
import numpy as np
from PIL import Image
A = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public', 'assets'); B = os.path.join(A, 'ui', 'book')

def page():
    o = np.asarray(Image.open(os.path.join(B, 'open.webp')).convert('RGBA')).astype(float); y0, y1, mix = 76, 722, 70
    l, r = o[y0:y1, 102:350], o[y0:y1, 850:1098]; t = np.linspace(0, 1, mix)[None, :, None]   # the paper of both ends, faded into each other
    im = np.concatenate([l[:, :-mix], l[:, -mix:] * (1 - t) + r[:, :mix] * t, r[:, mix:]], 1)
    Image.fromarray(im.round().astype(np.uint8)).save(os.path.join(B, 'page1.webp'), quality=88, method=6); print('page1', im.shape[1], 'x', im.shape[0])
    q = Image.fromarray(o.astype(np.uint8)).crop((478, 676, 556, 790)); a = np.asarray(q).copy(); red = (a[..., 0].astype(int) - a[..., 1] > 60) & (a[..., 0] > 150)   # the ribbon alone: without the leather behind its upper end
    a[:46, :, 3] = np.where(red[:46], a[:46, :, 3], 0); a[:46, :20] = 0; Image.fromarray(a).save(os.path.join(B, 'ribbon.webp'), quality=88, method=6)

def fish(f):
    i = Image.open(f).convert('RGBA'); k = 150 / max(i.size); i.resize((max(1, round(i.width * k)), max(1, round(i.height * k))), Image.LANCZOS).save(os.path.join(A, 'fish', 's', os.path.basename(f)), quality=80, method=6)

def still(f):
    i = Image.open(f).convert('RGBA'); i.crop((0, 0, 1008, 120)).save(os.path.join(A, 'pchar', 's', os.path.basename(f)), lossless=True, method=6)

if __name__ == '__main__':
    page()
    if len(sys.argv) > 1: Image.open(sys.argv[1]).convert('RGB').crop((235, 222, 735, 503)).resize((480, 270), Image.LANCZOS).save(os.path.join(B, 'ph_lib.webp'), quality=78, method=6)
    F = glob.glob(os.path.join(A, 'fish', '*.webp')); P = [f for f in glob.glob(os.path.join(A, 'pchar', '*.webp')) if Image.open(f).size == (1008, 1920)]
    for d in ('fish', 'pchar'): os.makedirs(os.path.join(A, d, 's'), exist_ok=True)
    with Pool(4) as p: p.map(fish, F, 8); p.map(still, P, 4)
    print(len(F), 'fish,', len(P), 'outfits')
