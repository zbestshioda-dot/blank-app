#!/usr/bin/env python3
"""🎡 The plain wheel of the gacha window (public/gwheel.js), drawn by Codex (docs/design/wheel_prompts.md): tools/sheets/wheel_{disc,hub,pointer,scene}.png ->
public/assets/gacha/wheel.webp (turns, 300 px), hub.webp (the button, 88), pointer.webp (40 x 46): 1 art pixel = 1 css px (skill pixel-art), saved 3 x; scene.webp = behind it, a painting, only made smaller.
Then bump ?v= in public/gwheel.js and public/css/gacha.css. (Until 2 Jan this file drew the wheel by code: git log)"""
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pixel_set import load_pal, reduce
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = R + '/public/assets/gacha/'; pal = load_pal(R + '/tools/palette.png')
for sheet, name, size in [('disc', 'wheel', (300, 300)), ('hub', 'hub', (88, 88)), ('pointer', 'pointer', (40, 46))]:
    im = Image.open(f'{R}/tools/sheets/wheel_{sheet}.png').convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda a: 255 * (a > 60)).getbbox())
    reduce(im, size, pal).save(OUT + name + '.webp', lossless=True, method=6)
Image.open(f'{R}/tools/sheets/wheel_scene.png').convert('RGB').resize((1000, 1000), Image.LANCZOS).save(OUT + 'scene.webp', quality=82, method=6)
print({f: os.path.getsize(OUT + f + '.webp') // 1024 for f in ('wheel', 'hub', 'pointer', 'scene')}, 'KB')
