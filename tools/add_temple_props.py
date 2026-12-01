"""Cut the temple shop, bell pavilion and white chedi (tools/sheets/temple_*.jpg, one prop each on a plain beige bg)
into the temple sheet (public/assets/temple.webp/json) as shop2 / bell2 / chedi2; the old pictures stay. Run once, bump temple ?v= in game.js.

    python3 tools/add_temple_props.py
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(__file__), '..')
IMG = os.path.join(ROOT, 'public', 'assets', 'temple.webp')
JS = os.path.join(ROOT, 'public', 'assets', 'temple.json')
PX = 480   # stored width in px (the game scales by WAT_SPR)

def cut(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(int)
    bgc = np.median(np.concatenate([a[:20].reshape(-1, 3), a[-20:].reshape(-1, 3)]), axis=0)
    d = np.abs(a - bgc).sum(axis=2)
    fg = ndimage.binary_opening(d > 40, iterations=2)
    holes = ndimage.binary_fill_holes(fg) & ~fg; hl, hn = ndimage.label(holes)   # gaps inside (the bell pavilion opening) stay see-through; specks are filled
    md = ndimage.mean(d, hl, range(1, hn + 1)); sz = ndimage.sum(np.ones_like(hl), hl, range(1, hn + 1))
    fg |= np.isin(hl, [i + 1 for i in range(hn) if sz[i] < 3000 or md[i] > 14])   # only a big hole of the exact bg colour is a real gap (the chedi's white is not)
    lab, n = ndimage.label(ndimage.binary_dilation(fg, iterations=6))
    big = np.argmax(ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))) + 1
    keep = fg & (lab == big)
    alpha = (keep * 255).astype(np.uint8)
    im = Image.fromarray(np.dstack([a.astype(np.uint8), alpha]), 'RGBA')
    return im.crop(im.getbbox())

def main():
    data = json.load(open(JS)); S = data['s']
    pieces = []
    for name, f in (('shop2', 'temple_shop'), ('bell2', 'temple_bell'), ('chedi2', 'temple_chedi')):
        im = cut(os.path.join(ROOT, 'tools', 'sheets', f + '.jpg'))
        k = PX / im.width
        pieces.append((name, im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)))
    atlas = Image.open(IMG).convert('RGBA')
    old = [n for n, _ in pieces if n in S]
    if old: return print('already there', old)
    y = atlas.height + 2; x = 0
    out = Image.new('RGBA', (max(atlas.width, sum(im.width + 2 for _, im in pieces)), y + max(im.height for _, im in pieces))); out.paste(atlas, (0, 0))
    for name, im in pieces: out.paste(im, (x, y)); S[name] = [x, y, im.width, im.height]; x += im.width + 2
    out.save(IMG, 'WEBP', quality=92, method=6); data['w'], data['h'] = out.size; json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('added', [(n, S[n]) for n, _ in pieces], 'replaced' if old else '')

if __name__ == '__main__':
    main()
