#!/usr/bin/env python3
"""Import a HUD kit (zip unpacked to a folder: buttons_128/, widgets/, panels/) into public/assets/royal/*.webp.

python3 -I tools/hud_kit.py <kit folder>     (skill `hud-kit`)

- buttons_128/btn_NN_<name>.png -> b_<name>.webp (96 px)  + b_blank.webp: an empty round button for any emoji
- widgets/ui_NN_<name>.png, panels/panel_NN_<name>.png -> <name>.webp, trimmed, capped to MAX px
Run it again after a new kit: same names = the game picks the new look (bump RV in public/css/ url()s).
"""
import sys, os, re, glob
from PIL import Image, ImageDraw

src, out = sys.argv[1], os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'royal')
os.makedirs(out, exist_ok=True)
MAX = {'minimap_frame': 256, 'big_action_car': 200, 'big_action_blank': 200, 'btn_close': 96, 'slot_normal': 128, 'slot_active': 140}

def save(im, name):
    im.save(os.path.join(out, name + '.webp'), quality=92, method=6)
    print(name, im.size)

for f in sorted(glob.glob(os.path.join(src, 'buttons_128', 'btn_*.png'))):
    nm = re.sub(r'^btn_\d+_', '', os.path.basename(f)[:-4])
    im = Image.open(f).convert('RGBA')
    save(im.resize((96, 96), Image.LANCZOS), 'b_' + nm)
    if nm == 'menu_hamburger':   # 🔘 blank round button: paint the navy glass over the icon
        b = im.copy(); d = ImageDraw.Draw(b); c, r = 64, 41
        for y in range(c - r, c + r + 1):
            k = (y - c + r) / (2 * r); col = (int(48 - 18 * k), int(58 - 18 * k), int(80 - 22 * k), 255)
            dx = int((r * r - (y - c) ** 2) ** .5); d.line([(c - dx, y), (c + dx, y)], fill=col)
        sh = Image.new('RGBA', b.size); ImageDraw.Draw(sh).ellipse([c - 30, c - 36, c + 18, c - 14], fill=(255, 255, 255, 22))
        b.alpha_composite(sh)   # soft glass shine, top left
        save(b.resize((96, 96), Image.LANCZOS), 'b_blank')

for sub, pre in (('widgets', r'^ui_\d+_'), ('panels', r'^panel_\d+_')):
    for f in sorted(glob.glob(os.path.join(src, sub, '*.png'))):
        nm = re.sub(pre, '', os.path.basename(f)[:-4])
        im = Image.open(f).convert('RGBA'); im = im.crop(im.getbbox())
        m = MAX.get(nm)
        if m and max(im.size) > m: s = m / max(im.size); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        save(im, nm)

# 🔴 round icon badges cut off the left end of the stat bars (our bars fill themselves in CSS): i_hp, i_energy, i_hunger, i_mood
from PIL import ImageChops
for n, o, cx, cy, r in (('bar_hp', 'i_hp', 39, 47, 36), ('bar_energy', 'i_energy', 39, 47, 36), ('bar_hunger', 'i_hunger', 39, 46, 36), ('bar_mood', 'i_mood', 57, 64, 52)):
    p = os.path.join(out, n + '.webp')
    if not os.path.exists(p): continue
    im = Image.open(p).convert('RGBA'); m = Image.new('L', im.size, 0); ImageDraw.Draw(m).ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    im.putalpha(ImageChops.multiply(im.split()[3], m))
    save(im.crop((cx - r, cy - r, cx + r + 1, cy + r + 1)).resize((64, 64), Image.LANCZOS), o)
