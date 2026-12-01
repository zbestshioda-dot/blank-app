"""🏚️ haunted house art (บ้านผีสิง): cut props from the beige sheets in tools/sheets/haunt_*.jpg and append them to the atlas;
the ghosts (checkerboard sheets) and the scare face / banner go to public/assets as their own files.

    python3 tools/add_haunt_art.py [--dry]  &&  node tools/build_snow_atlas.js   (then bump the atlas ?v= in public/game.js)

Each prop: (sprite, sheet, [x0, y0, x1, y1] as fractions of the sheet, size) - 'w2.4' = 2.4 tiles wide, 'h2' = 2 tiles tall.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.join(os.path.dirname(__file__), '..')
SH = lambda n: os.path.join(ROOT, 'tools', 'sheets', f'haunt_{n}.jpg')
IMG, JS, TILE = (os.path.join(ROOT, 'public', 'assets', f) for f in ('atlas.webp', 'atlas.json')), None, 48
IMG, JS = os.path.join(ROOT, 'public', 'assets', 'atlas.webp'), os.path.join(ROOT, 'public', 'assets', 'atlas.json')
PROPS = [
    ('hh_house', 'house', [.03, .02, .97, .98], 'w6.2'),
    ('hb_tree1', 'banana', [0, 0, .26, .4], 'h3.0'), ('hb_tree2', 'banana', [.26, 0, .5, .4], 'h3.0'),
    ('hb_fruit', 'banana', [.5, 0, .75, .4], 'h3.0'), ('hb_dry', 'banana', [.75, 0, 1, .4], 'h3.0'),
    ('hb_sash', 'banana', [0, .48, .26, .93], 'h3.0'), ('hb_young', 'banana', [.3, .7, .45, .93], 'h1.3'),
    ('hb_clump', 'banana', [.5, .5, .73, .93], 'h2.6'), ('hb_leaves', 'banana', [.75, .82, 1, .94], 'w1.6'),
    ('hf_coffin', 'funeral', [.03, .02, .38, .42], 'w2.6'), ('hf_altar', 'funeral', [.4, .04, .62, .42], 'w2.0'),
    ('hf_portrait', 'funeral', [.68, .05, .83, .38], 'h1.5'), ('hf_lotus', 'funeral', [.84, .05, .97, .38], 'h1.2'),
    ('hf_incense', 'funeral', [.06, .39, .17, .62], 'h1.0'), ('hf_rice', 'funeral', [.21, .5, .32, .62], 'w0.7'),
    ('hf_candle', 'funeral', [.36, .43, .45, .62], 'h1.0'), ('hf_wreath', 'funeral', [.79, .4, .97, .72], 'h2.0'),
    ('hf_bench', 'funeral', [.03, .65, .38, .96], 'w2.8'), ('hf_mat', 'funeral', [.38, .69, .67, .94], 'w2.4'),
    ('hf_clock', 'funeral', [.67, .78, .77, .94], 'w0.7'), ('hf_photos', 'funeral', [.78, .78, .97, .94], 'w1.3'),
    ('hy_tent', 'yard', [.03, .03, .42, .5], 'w4.2'), ('hy_chairs', 'yard', [.46, .06, .74, .33], 'w2.2'),
    ('hy_cooler', 'yard', [.77, .06, .97, .3], 'w1.0'), ('hy_wreath', 'yard', [.42, .36, .59, .7], 'h1.9'),
    ('hy_spirit', 'yard', [.79, .33, .97, .67], 'h2.4'), ('hy_jar', 'yard', [.06, .68, .23, .94], 'w1.1'),
    ('hy_jar2', 'yard', [.28, .68, .45, .94], 'w1.1'), ('hy_puddle', 'yard', [.5, .73, .77, .92], 'w2.2'),
    ('hy_lantern', 'yard', [.82, .7, .96, .93], 'h1.6'),
]

def cut(a, box):
    H, W = a.shape[:2]; x0, y0, x1, y1 = int(box[0] * W), int(box[1] * H), int(box[2] * W), int(box[3] * H)
    c = a[y0:y1, x0:x1]
    bgc = np.median(np.r_[c[0], c[-1], c[:, 0], c[:, -1]], axis=0)
    near = np.abs(c - bgc).sum(2) < 36
    lab, n = nd.label(near); edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    fg = nd.binary_fill_holes(~np.isin(lab, list(edge)))
    fg = nd.binary_opening(fg, iterations=1)
    lab, n = nd.label(nd.binary_dilation(fg, iterations=6)); sizes = nd.sum(np.ones_like(lab), lab, range(1, n + 1))
    keep = np.isin(lab, [k + 1 for k, s in enumerate(sizes) if s > sizes.max() * .08]) & fg
    im = Image.fromarray(np.dstack([c, np.where(keep, 255, 0)]).astype(np.uint8)); return im.crop(im.getbbox())

def scaled(im, size):
    t = float(size[1:]) * TILE
    w, h = (round(t), round(im.height * t / im.width)) if size[0] == 'w' else (round(im.width * t / im.height), round(t))
    return im.resize((w, h), Image.LANCZOS)

def main(dry):
    sheets = {}; out = []
    for name, sh, box, size in PROPS:
        if sh not in sheets: sheets[sh] = np.asarray(Image.open(SH(sh)).convert('RGB')).astype(int)
        out.append((name, scaled(cut(sheets[sh], box), size)))
    if dry:
        W = sum(im.width + 8 for _, im in out); H = max(im.height for _, im in out)
        pv = Image.new('RGBA', (W, H + 8), (40, 44, 60, 255)); x = 4
        for _, im in out: pv.paste(im, (x, 4), im); x += im.width + 8
        pv.save(sys.argv[2] if len(sys.argv) > 2 else '/tmp/haunt_preview.png'); print('preview', pv.size); return
    atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS))
    for name, _ in out: assert name not in data['sprites'], name + ' already in the atlas'
    x, y, rowh, placed = 0, data['size'][1] + 2, 0, []
    for name, im in out:
        if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
        placed.append((name, x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    A = Image.new('RGBA', (atlas.width, y + rowh)); A.paste(atlas, (0, 0))
    for name, px, py, im in placed: A.paste(im, (px, py)); data['sprites'][name] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, y + rowh]
    A.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('added', len(placed), 'atlas', A.size)

if __name__ == '__main__':
    main('--dry' in sys.argv)
