"""Turn an AI/hand-made sprite sheet into a light game sheet: clear bg, crop each cell, scale all frames by ONE factor,
align to the bottom, save small webp. Prints file size + memory once decoded (w*h*4).
usage: python3 tools/pack_sheet.py <in> <out.webp> <cols> <rows> <frameW> <frameH> [--keep-bg] [--lossy]"""
import sys
from PIL import Image
a = [x for x in sys.argv[1:] if not x.startswith('--')]; flags = sys.argv[1:]
src, out, cols, rows, fw, fh = a[0], a[1], *map(int, a[2:6])
im = Image.open(src).convert('RGBA'); W, H = im.size; px = im.load()
if '--keep-bg' not in flags:  # bg = corner colour, or fake grey checkerboard
    br, bg_, bb = px[2, 2][:3]
    for y in range(H):
        for x in range(W):
            r, g, b, _ = px[x, y]
            near = abs(r - br) + abs(g - bg_) + abs(b - bb) < 60
            grey = max(r, g, b) - min(r, g, b) < 12 and r > 180
            if near or grey: px[x, y] = (0, 0, 0, 0)
cw, chh = W / cols, H / rows
cells = [im.crop((round(c * cw), round(r * chh), round((c + 1) * cw), round((r + 1) * chh))) for r in range(rows) for c in range(cols)]
boxes = [c.getbbox() or (0, 0, 1, 1) for c in cells]
k = min(min(fw / (b[2] - b[0]), fh / (b[3] - b[1])) for b in boxes)  # one factor for all frames
sheet = Image.new('RGBA', (fw * cols, fh * rows), (0, 0, 0, 0))
for i, (c, b) in enumerate(zip(cells, boxes)):
    f = c.crop(b); f = f.resize((max(1, round(f.width * k)), max(1, round(f.height * k))), Image.LANCZOS)
    sheet.paste(f, ((i % cols) * fw + (fw - f.width) // 2, (i // cols) * fh + fh - f.height), f)
sheet.save(out, 'WEBP', **({'quality': 88, 'method': 6} if '--lossy' in flags else {'lossless': True, 'method': 6}))
import os
print(f'{out}: {sheet.width}x{sheet.height}, {os.path.getsize(out) // 1024} KB file, {sheet.width * sheet.height * 4 / 1e6:.1f} MB in memory')
