"""Cut the living-room set (tools/sheets/living_furn.jpg, items packed loosely on magenta) into the atlas.

    python3 tools/add_living_furn.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump atlas ?v= in game.js)

Boxes are hand-picked on the sheet (x0, y0, x1, y1 in a 2000-px-wide view, x1.2 for the real 2400-px sheet).
Items with several views (front / side / back) share ONE scale so they keep their size when turned (FURNITURE.rot).
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(__file__))
from add_furniture import IMG, JS, TILE
from add_sheet_furn import bg

SHEET = os.path.join(os.path.dirname(__file__), 'sheets', 'living_furn.jpg')
# sprite prefix, width in tiles of the first view, [boxes: front, side, back]
ITEMS = [
    ('xl_sofa', 2.4, [(10, 690, 350, 915), (380, 690, 582, 1035), (590, 725, 928, 915)]),
    ('xl_arm', 1.4, [(1168, 1262, 1392, 1493), (1395, 1262, 1618, 1493), (1628, 1298, 1855, 1493)]),
    ('xl_console', 2.2, [(10, 3, 362, 228), (385, 3, 562, 345)]),
    ('xl_dresser', 1.5, [(593, 948, 818, 1148), (820, 948, 928, 1262)]),
    ('xl_table', 3.0, [(1168, 372, 1742, 690), (1748, 372, 1978, 922)]),
    ('xl_chair', 0.8, [(12, 918, 132, 1148), (133, 918, 242, 1148), (243, 948, 357, 1148)]),
    ('xl_night', 0.8, [(1628, 1072, 1742, 1258), (1744, 1072, 1862, 1258)]),
    ('xl_bench', 1.5, [(12, 345, 242, 575), (243, 350, 357, 690)]),
    ('xl_shelf', 1.5, [(938, 578, 1168, 918)]),
    ('xl_rugg', 1.8, [(1192, 708, 1462, 908)]),
    ('xl_rugr', 1.3, [(1525, 730, 1722, 998)]),
    ('xl_rugo', 2.4, [(1203, 998, 1588, 1238)]),
    ('xl_lampb', 0.6, [(952, 1242, 1048, 1492)]),
    ('xl_lampy', 0.6, [(1072, 1242, 1162, 1492)]),
    ('xl_plant', 0.7, [(485, 572, 582, 682)]),
    ('xl_fern', 0.8, [(363, 578, 477, 678)]),
    ('xl_paint', 1.4, [(593, 268, 818, 412)]),
    ('xl_hutch', 2.0, [(22, 1148, 342, 1492)]),
    ('xl_sofab', 2.2, [(1512, 28, 1853, 232)]),
    ('xl_sofao', 2.2, [(942, 3, 1273, 228)]),
]
# 🔨 craft-only pieces (workshop recipes, server/data.js CRAFTS) cut later from the same sheet: python3 tools/add_living_furn.py craft
CRAFT = [
    ('xl_cushion', 1.0, [(130, 240, 243, 332)]),
    ('xl_stool', 0.7, [(710, 1372, 810, 1490)]),
    ('xl_roundtable', 0.9, [(818, 1342, 935, 1490)]),
    ('xl_cabinet', 1.6, [(935, 948, 1168, 1150)]),
    ('xl_curtain', 1.6, [(360, 1062, 585, 1225)]),
    ('xl_redarm', 1.2, [(1305, 3, 1505, 345)]),
    ('xl_sidetable', 1.4, [(940, 295, 1160, 575)]),
    ('xl_greenchair', 0.7, [(365, 1310, 465, 1490)]),
    ('xl_woodart', 0.7, [(825, 255, 930, 430)]),
]
VIEWS = ['', '_s', '_b']

def cut(sheet, box):
    x0, y0, x1, y1 = [round(v * 1.2) for v in box]; a = sheet[y0:y1, x0:x1]
    fg = ~bg(a, False); lab, n = ndimage.label(ndimage.binary_closing(fg, iterations=2))
    sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    keep = (lab == int(np.argmax(sizes)) + 1)                 # only the main piece: drops bits of the neighbours
    keep = ndimage.binary_fill_holes(keep) & fg | keep
    im = Image.fromarray(np.dstack([a, np.where(keep & fg, 255, 0)]).astype(np.uint8)); return im.crop(im.getbbox())

def main(items=ITEMS):
    sheet = np.asarray(Image.open(SHEET).convert('RGB')).astype(int)
    atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS))
    x, y, rowh, placed = 0, data['size'][1] + 2, 0, []
    for name, wt, boxes in items:
        ims = [cut(sheet, b) for b in boxes]; k = wt * TILE / ims[0].width
        for v, im in zip(VIEWS, ims):
            im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
            if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
            placed.append((name + v, x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
    for n, px, py, im in placed: out.paste(im, (px, py)); data['sprites'][n] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, y + rowh]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('added', len(placed), 'atlas', out.size)

if __name__ == '__main__':
    if '--preview' in sys.argv:          # only draw the cuts on green, atlas untouched
        sheet = np.asarray(Image.open(SHEET).convert('RGB')).astype(int); ims = []
        for name, wt, boxes in (CRAFT if 'craft' in sys.argv else ITEMS):
            c = [cut(sheet, b) for b in boxes]; k = wt * TILE * 2 / c[0].width
            ims += [i.resize((round(i.width * k), round(i.height * k))) for i in c]
        W = 1400; pv = Image.new('RGBA', (W, 1600), (90, 140, 90, 255)); x = y = rh = 0
        for i in ims:
            if x + i.width > W: x, y, rh = 0, y + rh + 8, 0
            pv.alpha_composite(i, (x, y)); x += i.width + 8; rh = max(rh, i.height)
        pv.crop((0, 0, W, y + rh)).save(sys.argv[-1])
    else: main(CRAFT if 'craft' in sys.argv else ITEMS)
