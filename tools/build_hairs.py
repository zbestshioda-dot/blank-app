#!/usr/bin/env python3
"""💇 Hair styles players can pick (any outfit): every style in public/assets/newchar/hair.json drawn on the plain body,
16 frames like a sheet (126×120, rows down0 down1 down2 up0 up1 left0 left1 left2, then the same with arms raised), grey (tinted in game).
Out: public/assets/pchar/hairs.webp (one column per style) + hairs.json {styles, fp: per style, the plain body's face boxes in that build}
(the game moves a style by the sheet's face box minus these, and keeps it to the sheet's col 7 = where hair may show).
Run after build_newchar_hair*.py; takes ~5 s a style."""
import json, os, subprocess, tempfile, shutil
from PIL import Image
OUT = 'public/assets/pchar'; W, HH = 126, 120
styles = json.load(open('public/assets/newchar/hair.json'))['styles']
NR = 16; atlas = Image.new("RGBA", (W * len(styles), HH * NR)); fp = {}   # 8 walk frames + 8 arms raised (r…)
with tempfile.TemporaryDirectory() as t:
  shutil.copy(f'{OUT}/index.json', t)
  for i, st in enumerate(styles):
    subprocess.run(['python3', 'tools/build_newchar.py', '_base'], env={**os.environ, 'HAIR': st, 'PCHAR_OUT': t}, check=True, capture_output=True)
    im = Image.open(f'{t}/_base.webp'); atlas.paste(im.crop((3 * W, 0, 4 * W, HH * NR)), (i * W, 0))
    fp[st] = json.load(open(f'{t}/index.json'))['fp']['_base']; print(st, flush=True)   # (each build lines its frames up a little differently)
atlas.save(f'{OUT}/hairs.webp', 'WEBP', lossless=True, method=6)
json.dump({'styles': styles, 'fp': fp}, open(f'{OUT}/hairs.json', 'w'), separators=(',', ':'))
print('ok', len(styles))
