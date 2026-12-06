"""Cut Piak's car-paint garage (tools/sheets/garage_paint.png, magenta #FF00FF background) into the atlas as b_garage
(existing coordinates unchanged).

    python3 tools/add_garage.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump atlas ?v= in game.js)
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage
from add_furniture import IMG, JS, ROOT, TILE
W_TILES = 6

def main():
    data = json.load(open(JS))
    if 'b_garage' in data['sprites']: return print('already there')
    a = np.asarray(Image.open(os.path.join(ROOT, 'tools', 'sheets', 'garage_paint.png')).convert('RGB')).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; fg = ~((r > 150) & (b > 150) & (g < 110) & (np.abs(r - b) < 90))
    lab, k = ndimage.label(ndimage.binary_dilation(fg, iterations=4)); sizes = ndimage.sum(fg, lab, range(1, k + 1))
    m = (lab == np.argmax(sizes) + 1) & fg; s = ndimage.find_objects(m.astype(int))[0]
    im = Image.fromarray(np.dstack([a[s], np.where(m[s], 255, 0)]).astype(np.uint8))
    w = W_TILES * TILE; im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    al = np.asarray(im)[..., 3]; im.putalpha(Image.fromarray(np.where(al > 110, 255, 0).astype(np.uint8)))
    atlas = Image.open(IMG).convert('RGBA'); y = data['size'][1] + 2
    out = Image.new('RGBA', (atlas.width, y + im.height)); out.paste(atlas, (0, 0)); out.paste(im, (0, y))
    data['sprites']['b_garage'] = [0, y, im.width, im.height]; data['size'] = [atlas.width, y + im.height]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('b_garage', im.size)

if __name__ == '__main__':
    main()
