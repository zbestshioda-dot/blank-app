"""Cut the Thai street props / trees (tools/sheets/thai_town/*.png, magenta #FF00FF background) into the atlas as th_*
sprites (existing coordinates unchanged).

    python3 tools/add_thai_props.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump atlas ?v= in game.js)
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage
from add_furniture import IMG, JS, ROOT, TILE
S = os.path.join(ROOT, 'tools', 'sheets', 'thai_town')
# file, sprite, width in tiles, fill enclosed magenta with this colour (stall/cart insides) or None = see-through
ITEMS = [('bush_bougainvillea', 'th_bougain', 1.5, None), ('bush_hedge', 'th_hedge', 1.7, None), ('prop_bamboo_fence', 'th_bamboo', 1.9, None),
         ('prop_dragon_jar', 'th_jar', .9, None), ('prop_grill_cart', 'th_grillcart', 1.6, None), ('prop_lantern_lamp', 'th_lantern', 1.1, None),
         ('prop_lotus_cluster', 'th_lotus', 1.5, None), ('prop_market_fruit', 'th_fruitstall', 2.1, (92, 58, 40)), ('prop_market_snack', 'th_snackstall', 2.1, (92, 58, 40)),
         ('prop_monstera_pot', 'th_monstera', 1.0, None), ('prop_moss_rocks', 'th_rocks', 1.4, None), ('prop_noodle_cart', 'th_noodlecart', 1.6, (150, 160, 170)),
         ('prop_spirit_house', 'th_spirit', 1.0, None), ('prop_thai_mailbox', 'th_mailbox', .62, None), ('prop_veggie_bed', 'th_veggie', 1.8, None),
         ('tree_banana', 'th_banana', 2.4, None), ('tree_coconut', 'th_coconut', 2.6, None), ('tree_ratchaphruek', 'th_ratcha', 2.7, None), ('tree_shade', 'th_shade', 2.9, None)]
SPLIT = ('prop_trash_marigold', [('th_basket', .85), ('th_marigold', .7)])   # two things on one picture: left = wicker bin, right = marigold pot

def key(a):   # magenta (and its pinkish anti-aliased fringe) = background
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return (r > 150) & (b > 150) & (g < 110) & (np.abs(r - b) < 90)

def clean(path, fill=None, n=1):
    a = np.asarray(Image.open(path).convert('RGB')).astype(int); bg = key(a); fg = ~bg
    lab, k = ndimage.label(ndimage.binary_dilation(fg, iterations=4)); sizes = ndimage.sum(fg, lab, range(1, k + 1))   # pieces a few px apart (leaves, wheels) stay one object
    keep = [i + 1 for i in np.argsort(-sizes)[:n] if sizes[i] > fg.sum() * .04]   # the main object(s); bits of neighbours cut into the frame go
    out = []
    for i in sorted(keep, key=lambda i: ndimage.find_objects((lab == i).astype(int))[0][1].start):
        m = (lab == i) & fg; s = ndimage.find_objects(m.astype(int))[0]
        if fill is not None:   # enclosed magenta inside a stall = its dark back wall
            hole = ndimage.binary_fill_holes(m) & ~m; a2 = a.copy(); a2[hole] = fill; m = m | hole
        else: a2 = a
        # small foreground scraps touching the main object (e.g. leaves) stay; isolated specks outside it went with the label pick
        crop = np.dstack([a2[s], np.where(m[s], 255, 0)]).astype(np.uint8)
        out.append(Image.fromarray(crop))
    return out

def items():
    for f, nm, w, fill in ITEMS:
        yield nm, w, clean(os.path.join(S, f + '.png'), fill)[0]
    for (nm, w), im in zip(SPLIT[1], clean(os.path.join(S, SPLIT[0] + '.png'), None, 2)):
        yield nm, w, im

def main():
    atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS))
    x, y, rowh = 0, data['size'][1] + 2, 0; placed = []
    for name, wt, im in items():
        if name in data['sprites']: continue
        w = round(wt * TILE); h = round(im.height * w / im.width)
        im = im.resize((w, h), Image.LANCZOS)
        al = np.asarray(im)[..., 3]; im.putalpha(Image.fromarray(np.where(al > 110, 255, 0).astype(np.uint8)))   # crisp pixel edges
        if x + w > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
        placed.append((name, x, y, im)); x += w + 2; rowh = max(rowh, h)
    if not placed: return print('nothing new')
    out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
    for name, px, py, im in placed: out.paste(im, (px, py)); data['sprites'][name] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, y + rowh]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('added', len(placed), 'atlas', out.size)

if __name__ == '__main__':
    import sys
    if '--preview' in sys.argv:   # look at the cut result on a solid colour first
        ims = [(n, w, im) for n, w, im in items()]; W = 220
        sh = Image.new('RGB', (W * 7, W * ((len(ims) + 6) // 7)), (70, 130, 90))
        for i, (n, w, im) in enumerate(ims): im = im.copy(); im.thumbnail((W - 10, W - 10)); sh.paste(im, ((i % 7) * W + 5, (i // 7) * W + 5), im)
        sh.save(sys.argv[-1]); print(len(ims))
    else: main()
