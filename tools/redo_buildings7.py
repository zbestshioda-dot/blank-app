"""Seventh set (21 Dec, user pictures, flat-roof look): casino, salon, furniture, restaurant, plant shop, fashion, warehouse, kitchen, rider, tools, car dealer, bakery, mayor home, fish shop, bar.
tools/sheets/bld7_<name>.png are already cut out; each becomes '<sprite>_f' at the old sprite's width with a 1 px dark outline.
    python3 tools/redo_buildings7.py && python3 tools/patch_bld7.py   (NOT a full snow/half rebuild: it brings back old ground)
"""
import json, os
from PIL import Image, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, 'public', 'assets', 'atlas.webp'); JS = os.path.join(ROOT, 'public', 'assets', 'atlas.json')
NAMES = ['b_casino', 'b_salon', 'b_furnshop', 'b_cafe2', 'b_flower2', 'b_boutique', 'b_factory', 'b_kitchen', 'b_rider2', 'b_toolshop', 'b_showroom', 'b_bakery', 'b_mayorhome', 'b_fishstall', 'b_bar']

def outline(im, c=(42, 29, 20, 255)):
    big = Image.new('RGBA', (im.width + 2, im.height + 2)); big.paste(im, (1, 1))
    a = big.split()[3].point(lambda v: 255 if v > 100 else 0).filter(ImageFilter.MaxFilter(3))
    o = Image.new('RGBA', big.size, c); o.putalpha(a); o.alpha_composite(big); return o

def main():
    data = json.load(open(JS)); atlas = Image.open(IMG).convert('RGBA'); S = data['sprites']; rest = []
    for name in NAMES:
        src = Image.open(os.path.join(ROOT, 'tools', 'sheets', 'bld7_' + name[2:] + '.png')).convert('RGBA')
        w = S[name][2] - 2; im = outline(src.resize((w, round(src.height * w / src.width)), Image.LANCZOS))
        f = S.get(name + '_f')
        if f: atlas.paste((0, 0, 0, 0), (f[0], f[1], f[0] + f[2], f[1] + f[3]))
        if f and f[3] >= im.height: atlas.paste(im, (f[0], f[1])); S[name + '_f'] = [f[0], f[1], im.width, im.height]
        else: rest.append((name, im))
    x, y, rowh, placed = 0, data['size'][1] + 2, 0, []
    for name, im in rest:
        if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
        placed.append((name, x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    out = Image.new('RGBA', (atlas.width, y + rowh if placed else atlas.height)); out.paste(atlas, (0, 0))
    for name, px, py, im in placed: out.paste(im, (px, py)); S[name + '_f'] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, out.height]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('appended', [p[0] for p in placed], 'atlas', out.size)

if __name__ == '__main__':
    main()
