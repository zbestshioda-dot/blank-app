"""Re-cut the ซาเล้งพ่วงข้าง (saleng) sprites from tools/sheets/veh4_1.jpg row 4.
The sidecar in the front/back views reaches past add_veh_set4.py's column cuts, so the side sprite got a sliver
of it and the front lost its sidecar wheel. Here each view is its own blob, and the side view gets the sidecar
(the crate panel + a wheel, darker = far side) drawn behind the bike. New sprites are appended to the atlas.
    python3 tools/fix_saleng.py [debug.png]   (then: node tools/build_snow_atlas.js; python3 tools/build_half_atlas.py; bump atlas ?v=)
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageEnhance
from scipy import ndimage
from add_veh_set2 import ROOT, IMG, JS

Y0 = 1360   # the saleng row on the sheet

def blobs():
    a = np.asarray(Image.open(os.path.join(ROOT, 'tools', 'sheets', 'veh4_1.jpg')).convert('RGB')).astype(int)[Y0:]
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    pink = (g < np.minimum(r, b) * .45) & (np.minimum(r, b) > 100) & (np.abs(r - b) < 90)
    fg = ndimage.binary_opening(~pink, iterations=1)
    lab, k = ndimage.label(fg); out = []
    for i, sl in enumerate(ndimage.find_objects(lab)):
        m = lab[sl] == i + 1
        if m.sum() < 500: continue
        al = ndimage.binary_erosion(m, iterations=1)
        out.append((sl[1].start, Image.fromarray(np.dstack([a[sl], np.where(al, 255, 0)]).astype(np.uint8))))
    return [im for _, im in sorted(out, key=lambda t: t[0])]   # side, front, back

def side_with_car(bike, front):
    panel = front.crop((70, 135, 305, 290)); panel = panel.resize((int(panel.width * 1.9), panel.height), Image.NEAREST)
    wheel = bike.crop((40, 200, 230, bike.height))
    far = lambda im: ImageEnhance.Brightness(im).enhance(.8)
    up = 36; W, H = bike.width, bike.height
    out = Image.new('RGBA', (W, H))
    cx = W // 2 - 10
    w = far(wheel); out.alpha_composite(w, (cx - w.width // 2, H - w.height - up))
    p = far(panel); out.alpha_composite(p, (cx - p.width // 2, H - 95 - up - p.height))
    out.alpha_composite(bike)
    return out

def main():
    s, f, b = blobs()
    s = side_with_car(s, f).transpose(Image.FLIP_LEFT_RIGHT); k = 96 / s.width
    atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS)); S = data['sprites']
    x, y, rowh, placed = 0, data['size'][1] + 2, 0, []
    for suf, im in (('s', s), ('f', f), ('b', b)):
        im = im.resize((max(4, round(im.width * k)), max(4, round(im.height * k))), Image.LANCZOS)
        placed.append((f'w_saleng_{suf}', x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
    for name, px, py, im in placed: out.paste(im, (px, py), im); S[name] = [px, py, im.width, im.height]
    if len(sys.argv) > 1: out.crop((0, data['size'][1], 300, y + rowh)).resize((900, (y + rowh - data['size'][1]) * 3), Image.NEAREST).save(sys.argv[1]); return
    data['size'] = [atlas.width, y + rowh]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('placed', [(n, im.size) for n, _, _, im in placed], out.size)

if __name__ == '__main__':
    main()
