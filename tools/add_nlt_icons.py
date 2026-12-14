#!/usr/bin/env python3
"""HUD icons (tools/art_src/nlt_kit/icons.png, 4x4 ChatGPT sheet, 14 Dec) -> public/assets/nlt/ic_<name>.webp
Each icon gets a thick dark outline behind it and a soft glow in the colour opposite its own (user ask).
python3 -I tools/add_nlt_icons.py   (then bump ?v= of ic_ in style.css)"""
import os, colorsys
from PIL import Image, ImageFilter, ImageDraw
S = os.path.join(os.path.dirname(__file__), 'art_src', 'nlt_kit', 'icons.png')
O = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'nlt')
NAMES = ['gift', 'map', 'bag', 'gear', 'gem', 'phone', 'menu', 'emoji', 'sleep', 'ride', 'eye', 'chat', 'book', 'quest', 'mail', 'crown']
SZ, ICON, LINE = 128, 82, 5          # output px, icon box inside it, outline px
sh = Image.open(S).convert('RGBA'); W, H = sh.size
for k, nm in enumerate(NAMES):
    r, c = divmod(k, 4)
    im = sh.crop((c * W // 4 + 6, r * H // 4 + 18, (c + 1) * W // 4 - 6, (r + 1) * H // 4 - 4))   # inset: skip the edge of the icon above
    a = im.getchannel('A').point(lambda v: 0 if v < 60 else v); im.putalpha(a); im = im.crop(a.getbbox())
    s = ICON / max(im.size); im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    # colour opposite the icon's own: mean hue of its coloured pixels, turned 180°
    hs = [colorsys.rgb_to_hsv(p[0] / 255, p[1] / 255, p[2] / 255) for p in im.get_flattened_data() if p[3] > 200]
    hs = [h for h in hs if h[1] > .35 and h[2] > .35] or [(0.1, .5, .8)]
    import math
    x = sum(math.cos(h[0] * 2 * math.pi) * h[1] for h in hs); y = sum(math.sin(h[0] * 2 * math.pi) * h[1] for h in hs)
    hue = (math.atan2(y, x) / (2 * math.pi) + .5) % 1
    gr, gg, gb = [int(v * 255) for v in colorsys.hsv_to_rgb(hue, .85, 1)]
    out = Image.new('RGBA', (SZ, SZ), (0, 0, 0, 0))
    glow = Image.new('RGBA', (SZ, SZ), (0, 0, 0, 0)); d = ImageDraw.Draw(glow)
    for i in range(SZ // 2, 0, -1):   # radial glow: strong in the middle, gone at the edge
        t = i / (SZ / 2); d.ellipse([SZ / 2 - i, SZ / 2 - i, SZ / 2 + i, SZ / 2 + i], fill=(gr, gg, gb, int(230 * min(1, (1 - t) / .45) ** 1.5)))
    out.alpha_composite(glow)
    ox, oy = (SZ - im.width) // 2, (SZ - im.height) // 2
    m = Image.new('L', (SZ, SZ)); m.paste(im.getchannel('A'), (ox, oy))
    m = m.filter(ImageFilter.MaxFilter(2 * LINE + 1)).filter(ImageFilter.GaussianBlur(.8))
    out.alpha_composite(Image.merge('RGBA', (*Image.new('RGB', (SZ, SZ), (20, 11, 5)).split(), m)))
    out.alpha_composite(im, (ox, oy))
    out.save(os.path.join(O, 'ic_' + nm + '.webp'), quality=90, method=6); print(nm, '#%02x%02x%02x' % (gr, gg, gb))
