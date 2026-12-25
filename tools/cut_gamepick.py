#!/usr/bin/env python3
"""🎮 the two banners of the login page (which game?): Lifetown out of the link preview og.jpg, Origins out of origins/art/banner.png.
python3 tools/cut_gamepick.py   then bump the ?v= of both in public/index.html"""
from PIL import Image
W, H = 1100, 450
def cut(src, out, top, q):   # full width, a strip of W:H from `top` (share of the height)
    im = Image.open(src).convert('RGB'); h = round(im.width * H / W); y = round((im.height - h) * top) if im.height > h else 0
    im.crop((0, y, im.width, min(im.height, y + h))).resize((W, H), Image.LANCZOS).save(out, quality=q, method=6)
cut('public/og.jpg', 'public/assets/login/pick_town.webp', .44, 82)
cut('origins/art/banner.png', 'public/assets/login/pick_origins.webp', 0, 62)
