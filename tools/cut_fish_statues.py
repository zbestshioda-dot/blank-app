"""The six หิมพานต์ fish as statues for the home (23 Dec): the fish itself on a turned wooden plinth with a gold plate.
    python3 tools/cut_fish_statues.py [look folder]
Writes public/assets/bld/st_<name>.webp (3x, like the ridden vehicles: used on every screen, OWN_PIC in public/atlaspics.js) and
puts their size in atlas.json. The rectangles there point at an empty corner of the sheet: the sheet itself never changes."""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
A = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets'); K = 3; EDGE = (43, 26, 18)
W, H, EMPTY = 64, 86, (3560, 4080)   # size on the sheet (48 px = one tile)
def plinth(w, h):   # drawn small, blown up 2x: the same chunky pixels as the pictures round it
    im = Image.new('RGBA', (w // 2, h // 2)); d = ImageDraw.Draw(im); w, h = im.size; c = w / 2
    def drum(y0, y1, r, col, e=3):   # a round step: side + top
        d.ellipse([c - r, y1 - 2 * e, c + r, y1], fill=col); d.rectangle([c - r, y0 + e, c + r, max(y0 + e, y1 - e)], fill=col)
        d.ellipse([c - r, y0, c + r, y0 + 2 * e], fill=tuple(min(255, int(v * 1.28)) for v in col))
    drum(h - 12, h - 1, w * .5 - 1, (138, 62, 30)); drum(h - 15, h - 9, w * .45, (222, 170, 66), 3)
    drum(h - 31, h - 12, w * .4, (156, 72, 34)); drum(h - 35, h - 28, w * .46, (222, 170, 66), 3); drum(h - 37, h - 32, w * .43, (170, 82, 40), 3)
    d.rounded_rectangle([c - w * .24, h - 26, c + w * .24, h - 16], 2, fill=(196, 140, 48)); d.rounded_rectangle([c - w * .24 + 1, h - 25, c + w * .24 - 1, h - 17], 1, fill=(248, 214, 120))
    for i, l in enumerate((.16, .11)): d.line([c - w * l, h - 23 + i * 3, c + w * l, h - 23 + i * 3], fill=(176, 118, 40))
    a = np.asarray(im).astype(float); x = np.linspace(-1, 1, w); shade = 1.14 - .55 * np.clip(np.abs(x + .28), 0, 1.3) ** 1.5   # light from the left
    a[..., :3] = np.clip(a[..., :3] * shade[None, :, None], 0, 255)
    return Image.fromarray(a.astype('uint8'), 'RGBA').resize((w * 2, h * 2), Image.NEAREST)
def statue(fish, lift=0):
    out = Image.new('RGBA', (W * K, H * K)); p = plinth(118, 78); f = Image.open(os.path.join(A, 'fish', fish + '.webp')).convert('RGBA')
    k = min((W * K - 14) / f.width, (H * K - 14 - 62) / f.height); f = f.resize((round(f.width * k), round(f.height * k)), Image.LANCZOS)
    px, py = (out.width - p.width) // 2, out.height - p.height - 6
    out.alpha_composite(p, (px, py)); fy = py + 12 - f.height + lift
    stem = ImageDraw.Draw(out); m = out.width // 2   # a gold stem holds it up
    a = np.asarray(f)[..., 3] > 128; col = np.where(a[:, a.shape[1] // 2])[0]; end = fy + (col.max() if len(col) else f.height)
    if end < py + 6: stem.rectangle([m - 5, end - 10, m + 4, py + 8], fill=(222, 170, 66)); stem.rectangle([m - 5, end - 10, m - 3, py + 8], fill=(255, 226, 140))
    out.alpha_composite(f, ((out.width - f.width) // 2, max(5, fy)))
    al = out.getchannel('A').point(lambda v: 255 if v > 100 else 0); ring = al.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(.8))
    bg = Image.new('RGBA', out.size, EDGE + (0,)); bg.putalpha(ring); bg.alpha_composite(out); return bg
J = json.load(open(os.path.join(A, 'atlas.json'))); L = []
for i, n in enumerate(['elephant', 'horse', 'lion', 'machanu', 'swan', 'anon']):
    im = statue('hm_' + n); im.save(os.path.join(A, 'bld', f'st_{n}.webp'), 'WEBP', quality=90, method=6); L.append(im)
    J['sprites']['st_' + n] = [EMPTY[0] + i * (W + 4), EMPTY[1], W, H]
json.dump(J, open(os.path.join(A, 'atlas.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
if len(sys.argv) > 1:
    s = Image.new('RGB', (sum(i.width + 16 for i in L) + 16, L[0].height + 32), (178, 146, 104)); x = 16
    for i in L: s.paste(i, (x, 16), i); x += i.width + 16
    s.save(os.path.join(sys.argv[1], 'statues.png'))
print({f'st_{n}': os.path.getsize(os.path.join(A, 'bld', f'st_{n}.webp')) for n in ['elephant', 'horse', 'lion', 'machanu', 'swan', 'anon']})
