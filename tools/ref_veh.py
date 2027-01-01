#!/usr/bin/env python3
"""Reference boards for Codex's redraw of every ride (docs/design/vehicles_prompts.md), made from the pictures of the game.
    python3 tools/ref_veh.py        -> tools/sheets/ref_veh/{veh_01..16,style}.png (not in git) + prints which ride stands where
A board = 3 x 3 cells of 512 x 384: one ride a row, seen from the side (nose to the left), from the front, from behind."""
import os
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); B = R + '/public/assets/bld/'; OUT = R + '/tools/sheets/ref_veh/'
KEYS = {'magenta': (255, 0, 255), 'cyan': (0, 255, 255), 'green': (0, 255, 0)}; W, H = 512, 384
SHEETS = [(c, t.split()) for c, t in [('magenta', 'sedan cafe tuktuk'), ('cyan', 'mini samlor suv'), ('cyan', 'van songthaew foodtruck'), ('cyan', 'taxi kei sports'), ('magenta', 'police golf pickup'), ('cyan', 'lambo mclaren spider'),
  ('magenta', 'porsche jag limo'), ('cyan', 'mlimo phantom saleng'), ('magenta', 'cub vespa bicycle'), ('cyan', 'delivery dirt sport'), ('magenta', 'escoot cruiser etaen'), ('cyan', 'atv sleigh mduck'),
  ('magenta', 'mbroom mstaff mhover'), ('cyan', 'mcarpet mlotus mcloud'), ('green', 'msaucer ufo msword'), ('magenta', 'heli heli2')]]   # a sheet: key colour, rides from the top; the key is a colour its rides do not have
def main():
    os.makedirs(OUT, exist_ok=True)
    for n, (c, ids) in enumerate(SHEETS, 1):
        o = Image.new('RGB', (W * 3, H * 3), KEYS[c])
        for r, k in enumerate(ids):
            L = [Image.open(f'{B}w_{k}_{v}.webp').convert('RGBA') for v in 'sfb']
            if k == 'ufo': L = [im.crop((0, 0, im.width, round(im.height * .56))) for im in L]   # without the light beam: the game draws it
            z = min(440 / max(i.width for i in L), 320 / max(i.height for i in L))
            for i, im in enumerate(L): im = im.resize((round(im.width * z), round(im.height * z)), Image.LANCZOS); o.paste(im, (i * W + (W - im.width) // 2, r * H + H - 26 - im.height), im)
        o.save(f'{OUT}veh_{n:02}.png'); print(f'| {n:02} | {c} |', ' | '.join(ids + ['-'] * (3 - len(ids))), '|')
    o = Image.new('RGB', (1500, 560), (150, 180, 120)); x = 20
    for k in ('b_garage_f', 'b_gas_f', 'b_market2_f'): im = Image.open(f'{B}{k}.webp').convert('RGBA'); z = min(460 / im.width, 520 / im.height); im = im.resize((round(im.width * z), round(im.height * z)), Image.LANCZOS); o.paste(im, (x, 540 - im.height), im); x += 490
    o.save(OUT + 'style.png')
if __name__ == '__main__': main()
