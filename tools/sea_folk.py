#!/usr/bin/env python3
"""🐚 The four who live on the water, from Codex's sheets tools/sheets/new/sv_{walk,pose,face}_<name>.png (2 Jan), into the game:
public/assets/folk/sv_<name>.webp = 288x448: three rows of steps (front, side to the left, back; the middle one stands), then asleep (0,336,128,112) and sitting (128,336,128,112), feet on line 108;
public/assets/folk/sv_<name>_<n|h>.webp = the half-body pictures. Drawn by sfChar / sbtFace in public/seafolk.js."""
import numpy as np
from PIL import Image
IN, OUT = 'tools/sheets/new/sv_', 'public/assets/folk/sv_'
for n in ('samo', 'tun', 'phai', 'men'):
    s = Image.new('RGBA', (288, 448)); s.paste(Image.open(f'{IN}walk_{n}.png').convert('RGBA'), (0, 0)); s.paste(Image.open(f'{IN}pose_{n}.png').convert('RGBA'), (0, 336))
    a = np.array(s); a[..., 3] = np.where(a[..., 3] > 127, 255, 0); a[a[..., 3] == 0] = 0; Image.fromarray(a).save(f'{OUT}{n}.webp', lossless=True, method=6)
    for m in 'nh': Image.open(f'{IN}face_{n}_{m}.png').convert('RGBA').save(f'{OUT}{n}_{m}.webp', quality=92, method=6)
