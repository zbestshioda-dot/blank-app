"""The Thai name under the Lifetown logo: Chonburi (OFL, Chonburi-OFL.txt), drawn in the logo's own way: pixels, brown outline, red side.
    python3 tools/logo/logo_thai.py      logo_base.webp -> public/assets/login/logo.webp   (then bump its ?v=: grep "logo.webp?v="), public/og.jpg (link preview, og.jpg?v=)
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); S = os.path.join(R, 'tools/logo'); sys.path.insert(0, os.path.join(R, 'tools')); from pixel_set import reduce, load_pal
BROWN, RED, DARK, TOP, MID, LOW = (74, 36, 21), (190, 40, 30), (140, 24, 26), (255, 224, 128), (255, 196, 66), (240, 150, 38)   # (light gold on top, no white: user-set; the app icon has no words, they can't be read that small)

def grow(m, r):   # a mask, fatter all round by r cells
    y, x = np.ogrid[-r:r + 1, -r:r + 1]; o = np.zeros_like(m)
    for dy, dx in np.argwhere(x * x + y * y <= r * r + r * .6) - r: o |= np.roll(np.roll(m, dy, 0), dx, 1)
    return o

def words(t, width, cell, rim=2, side=3):   # one line of Thai as a picture `width` px wide, made of squares of `cell` px
    f = ImageFont.truetype(f'{S}/Chonburi-Regular.ttf', 400, layout_engine=ImageFont.Layout.RAQM); b = f.getbbox(t, language='th'); im = Image.new('L', (b[2] - b[0], b[3] - b[1])); ImageDraw.Draw(im).text((-b[0], -b[1]), t, 255, font=f, language='th')
    p = rim * 2 + side + 1; w = width // cell - rim * 2; h = round(im.height * w / im.width); m = np.asarray(im.resize((w, h), Image.BOX)) > 128; m = np.pad(m, p)
    base = f.getbbox('ก')[1] - b[1]; y0 = p + round(base * w / im.width); y1 = p + h; o = np.zeros((*m.shape, 4), np.uint8)
    edge = grow(m, rim); sides = edge.copy()
    for i in range(1, side + 1): sides |= np.roll(edge, i, 0)
    o[grow(sides, 1)] = (*BROWN, 255); o[sides] = (*RED, 255); o[np.roll(edge, side, 0) & ~np.roll(edge, side - 1, 0)] = (*DARK, 255); o[edge] = (*BROWN, 255)
    Y = np.arange(m.shape[0])[:, None] * np.ones(m.shape[1]); k = y0 + (y1 - y0) * .42; k2 = y0 + (y1 - y0) * .74
    for c, q in ((TOP, Y < k), (MID, (Y >= k) & (Y < k2)), (LOW, Y >= k2)): o[m & q] = (*c, 255)
    im = Image.fromarray(o, 'RGBA'); im = im.crop(im.getbbox()); return im.resize((im.width * cell, im.height * cell), Image.NEAREST)

def logo():   # logo_base.webp = the owner's wordmark (30 Dec: gold "Lifetown", post box, bus 99, an empty ribbon) on the grid and the colours of the login page (tools/pixel_set.py); the Thai name goes on the ribbon
    pal = load_pal(f'{R}/tools/palette_login.png'); a = Image.open(f'{S}/logo_base.webp'); a = reduce(a, (228, round(a.height * 228 / a.width)), pal, 1)
    t = words('ชีวิตนี้ปั้นได้', 126, 1, 1, 2)
    o = Image.new('RGBA', (240, 147)); o.alpha_composite(a, (6, 0)); o.alpha_composite(t, ((240 - t.width) // 2, 125 - round(t.height * .6))); return o.resize((960, 588), Image.NEAREST)

if __name__ == '__main__':
    o = logo(); o.save(f'{R}/public/assets/login/logo.webp', lossless=True, method=6); print('logo', o.size, os.path.getsize(f'{R}/public/assets/login/logo.webp') // 1024, 'KB')
    b = Image.open(f'{R}/public/assets/login/street_l.webp').convert('RGBA'); k = max(1200 / b.width, 630 / b.height); b = b.resize((round(b.width * k), round(b.height * k)), Image.LANCZOS); x, y = (b.width - 1200) // 2, (b.height - 630) // 2; b = b.crop((x, y, x + 1200, y + 630))
    w = 640; l = o.resize((w, round(o.height * w / o.width)), Image.LANCZOS); at = ((1200 - w) // 2, (630 - l.height) // 2 - 6)   # Facebook comments and LINE show only the square in the middle (630 px): the whole logo stays in it
    sh = Image.new('RGBA', b.size); sh.paste((22, 11, 2, 190), (at[0], at[1] + 10), l.split()[3]); b.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10))); b.alpha_composite(l, at); b.convert('RGB').save(f'{R}/public/og.jpg', quality=88)
